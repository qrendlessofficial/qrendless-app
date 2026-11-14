import type { ToolMeta } from "./core";
import {
  IcBraces,
  IcCal,
  IcCase,
  IcCoin,
  IcDiff,
  IcDrop,
  IcFind,
  IcFunnel,
  IcHalf,
  IcHashBox,
  IcId,
  IcImg,
  IcKey,
  IcLayers,
  IcLink,
  IcList,
  IcPct,
  IcPulse,
  IcQr,
  IcRuler,
  IcSqueeze,
  IcToken,
} from "./core";
import { CaseConverter, FindReplace, TextCleaner, TextDiff, WordCounter } from "../tools/text";
import { Base64Tool, HashGenerator, JsonFormatter, JwtDecoder, UrlEncoder, UuidGenerator } from "../tools/dev";
import { ImageCompressor, ImageConverter } from "../tools/image";
import { ColorConverter, ContrastChecker } from "../tools/color";
import { PasswordGenerator, QrGenerator } from "../tools/gen";
import { BmiCalculator, DateCalculator, LoanCalculator, Percentage, UnitConverter } from "../tools/math";

export const CATS: { id: string; name: string; blurb: string }[] = [
  { id: "Text", name: "Text", blurb: "Count, convert, compare and clean — the everyday text bench." },
  { id: "Developer", name: "Developer", blurb: "Format, encode, decode and generate — no round-trip to a server." },
  { id: "Image", name: "Image", blurb: "Convert and compress right on your canvas. Files never upload." },
  { id: "Color", name: "Color", blurb: "Pick, convert and check contrast against WCAG." },
  { id: "Generators", name: "Generators", blurb: "Passwords, QR codes and IDs — minted locally with Web Crypto." },
  { id: "Convert & Calculate", name: "Convert & Calculate", blurb: "Units, dates, percentages, BMI and loans. Instant, private math." },
];

export const TOOLS: ToolMeta[] = [
  /* Text */
  {
    id: "word-counter",
    name: "Word Counter",
    tag: "Words, characters, sentences, reading time & keyword density — live.",
    cat: "Text",
    kw: "count characters letters reading time speaking frequency",
    icon: IcList,
    el: WordCounter,
    daily: true,
  },
  {
    id: "case-converter",
    name: "Case Converter",
    tag: "sentence, Title, camelCase, snake_case, kebab-case and 7 more.",
    cat: "Text",
    kw: "uppercase lowercase title camel pascal snake kebab constant",
    icon: IcCase,
    el: CaseConverter,
    daily: true,
  },
  {
    id: "text-diff",
    name: "Text Diff Checker",
    tag: "Line-by-line comparison with added / removed highlighting.",
    cat: "Text",
    kw: "compare difference changed lines lcs",
    icon: IcDiff,
    el: TextDiff,
  },
  {
    id: "text-cleaner",
    name: "Text Cleaner",
    tag: "Trim lines, drop empties & duplicates, sort, number — in one pass.",
    cat: "Text",
    kw: "remove duplicate lines sort trim whitespace cleanup",
    icon: IcFunnel,
    el: TextCleaner,
  },
  {
    id: "find-replace",
    name: "Find & Replace",
    tag: "Regex-aware search & replace with live match count.",
    cat: "Text",
    kw: "search substitute regex pattern replace all",
    icon: IcFind,
    el: FindReplace,
  },

  /* Developer */
  {
    id: "json-formatter",
    name: "JSON Formatter",
    tag: "Validate, pretty-print, minify — errors pinned to line & column.",
    cat: "Developer",
    kw: "prettify beautify validate parse minify api",
    icon: IcBraces,
    el: JsonFormatter,
    daily: true,
  },
  {
    id: "base64",
    name: "Base64 Encode / Decode",
    tag: "Unicode-safe encoding and decoding, instant both ways.",
    cat: "Developer",
    kw: "btoa atob encode decode binary string",
    icon: IcLayers,
    el: Base64Tool,
    daily: true,
  },
  {
    id: "url-encoder",
    name: "URL Encoder",
    tag: "Percent-encode components or normalize a full URL.",
    cat: "Developer",
    kw: "percent encoding decode uri query string escape",
    icon: IcLink,
    el: UrlEncoder,
  },
  {
    id: "jwt-decoder",
    name: "JWT Decoder",
    tag: "Inspect header & claims, see expiry status ticking live.",
    cat: "Developer",
    kw: "token claims exp bearer auth decode inspect",
    icon: IcToken,
    el: JwtDecoder,
  },
  {
    id: "hash-generator",
    name: "Hash Generator",
    tag: "MD5, SHA-1, SHA-256, SHA-384 & SHA-512 of any text.",
    cat: "Developer",
    kw: "checksum digest sha256 md5 crypto fingerprint",
    icon: IcHashBox,
    el: HashGenerator,
  },
  {
    id: "uuid-generator",
    name: "UUID Generator",
    tag: "Batch v4 UUIDs from crypto.randomUUID — hyphens & case options.",
    cat: "Developer",
    kw: "guid id unique identifier v4 random",
    icon: IcId,
    el: UuidGenerator,
  },

  /* Image */
  {
    id: "image-converter",
    name: "Image Converter",
    tag: "PNG ↔ JPEG ↔ WebP with quality control. Drop, convert, download.",
    cat: "Image",
    kw: "png jpg jpeg webp convert format picture photo",
    icon: IcImg,
    el: ImageConverter,
    daily: true,
  },
  {
    id: "image-compressor",
    name: "Image Compressor",
    tag: "Resize & squeeze photos — before/after size, right in the tab.",
    cat: "Image",
    kw: "compress resize reduce size optimize quality photo",
    icon: IcSqueeze,
    el: ImageCompressor,
  },

  /* Color */
  {
    id: "color-converter",
    name: "Color Converter",
    tag: "HEX ↔ RGB ↔ HSL ↔ HSV, plus tints & shades you can copy.",
    cat: "Color",
    kw: "hex rgb hsl hsv palette picker shades tints css",
    icon: IcDrop,
    el: ColorConverter,
    daily: true,
  },
  {
    id: "contrast-checker",
    name: "Contrast Checker",
    tag: "WCAG 2.1 AA/AAA ratios with a live type & button preview.",
    cat: "Color",
    kw: "wcag accessibility a11y ratio aa aaa readability",
    icon: IcHalf,
    el: ContrastChecker,
  },

  /* Generators */
  {
    id: "password-generator",
    name: "Password Generator",
    tag: "Web-Crypto random with entropy meter & character-set control.",
    cat: "Generators",
    kw: "secure random strong passphrase credentials entropy",
    icon: IcKey,
    el: PasswordGenerator,
    daily: true,
  },
  {
    id: "qr-generator",
    name: "QR Code Generator",
    tag: "Custom colors, size & error correction — PNG export, no watermark.",
    cat: "Generators",
    kw: "qrcode scan barcode link wifi vcard download",
    icon: IcQr,
    el: QrGenerator,
    daily: true,
  },

  /* Convert & Calculate */
  {
    id: "unit-converter",
    name: "Unit Converter",
    tag: "Length, weight, temperature, area, volume, speed, data & time.",
    cat: "Convert & Calculate",
    kw: "length weight kg lb miles km celsius fahrenheit gallons bytes",
    icon: IcRuler,
    el: UnitConverter,
    daily: true,
  },
  {
    id: "date-calculator",
    name: "Date Calculator",
    tag: "Difference between dates, or add/subtract days, months, years.",
    cat: "Convert & Calculate",
    kw: "days between add subtract deadline duration age",
    icon: IcCal,
    el: DateCalculator,
  },
  {
    id: "percentage",
    name: "Percentage Calculator",
    tag: "P% of X · Y is what % of X · increase/decrease — three ways.",
    cat: "Convert & Calculate",
    kw: "percent discount increase decrease change ratio",
    icon: IcPct,
    el: Percentage,
  },
  {
    id: "bmi",
    name: "BMI Calculator",
    tag: "Metric & imperial, with category gauge and healthy range.",
    cat: "Convert & Calculate",
    kw: "body mass index health weight height fitness",
    icon: IcPulse,
    el: BmiCalculator,
  },
  {
    id: "loan-calculator",
    name: "Loan / EMI Calculator",
    tag: "Monthly payment, total interest and the true cost of borrowing.",
    cat: "Convert & Calculate",
    kw: "emi mortgage payment interest amortization finance",
    icon: IcCoin,
    el: LoanCalculator,
  },
];

export const byId = (id: string) => TOOLS.find((t) => t.id === id);

export const searchTools = (q: string): ToolMeta[] => {
  const s = q.trim().toLowerCase();
  if (!s) return TOOLS;
  const terms = s.split(/\s+/);
  const score = (t: ToolMeta) => {
    const name = t.name.toLowerCase();
    const hay = `${name} ${t.tag.toLowerCase()} ${t.kw} ${t.cat.toLowerCase()}`;
    let sc = 0;
    for (const term of terms) {
      if (name.startsWith(term)) sc += 10;
      else if (name.includes(term)) sc += 6;
      else if (hay.includes(term)) sc += 3;
      else return 0;
    }
    return sc + (t.daily ? 1 : 0);
  };
  return TOOLS.map((t) => ({ t, sc: score(t) }))
    .filter((x) => x.sc > 0)
    .sort((a, b) => b.sc - a.sc)
    .map((x) => x.t);
};
