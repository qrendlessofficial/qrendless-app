// Premium font registry for the PDF Add Text tool.
//
// All custom TTF files are bundled in /public/fonts/ and are SIL Open Font
// License (Google Fonts) — free to bundle and redistribute.
//
// Standard fonts (Helvetica, Times, Courier) are pdf-lib built-ins — no TTF
// fetch needed. They support Bold/Italic via pdf-lib StandardFonts variants.
//
// Custom fonts (Montserrat, Playfair, Dancing Script, Great Vibes, Pacifico,
// Sacramento, Bebas Neue, Anton) are fetched as ArrayBuffer from /fonts/<file>
// on demand when the user picks them, and embedded via pdf-lib's embedFont().
// They do NOT support Bold/Italic variants (only one weight is bundled).

export type FontCategory = 'sans' | 'serif' | 'script' | 'display';

export interface FontDef {
  id: string;
  name: string;
  category: FontCategory;
  categoryLabel: string;
  cssFamily: string;            // CSS font-family for the live HTML preview
  source: 'standard' | 'custom';
  standardFont?: 'Helvetica' | 'TimesRoman' | 'Courier'; // when source='standard'
  ttfFile?: string;             // when source='custom', e.g. 'DancingScript.ttf'
  supportsBold: boolean;
  supportsItalic: boolean;
  // Optional sample/preview string shown in the font picker button
  preview: string;
}

export const PDF_FONTS: FontDef[] = [
  // ─── Standard (pdf-lib built-in) — supports B/I ───
  {
    id: 'helvetica',
    name: 'Helvetica',
    category: 'sans',
    categoryLabel: 'Sans',
    cssFamily: 'Helvetica, Arial, sans-serif',
    source: 'standard',
    standardFont: 'Helvetica',
    supportsBold: true,
    supportsItalic: true,
    preview: 'Aa Bb 123',
  },
  {
    id: 'roboto',
    name: 'Roboto',
    category: 'sans',
    categoryLabel: 'Sans',
    cssFamily: '"Roboto", sans-serif',
    source: 'custom',
    ttfFile: 'Roboto.ttf',
    supportsBold: false,
    supportsItalic: false,
    preview: 'Aa Bb 123',
  },
  {
    id: 'inter',
    name: 'Inter',
    category: 'sans',
    categoryLabel: 'Sans',
    cssFamily: '"Inter", sans-serif',
    source: 'custom',
    ttfFile: 'Inter.ttf',
    supportsBold: false,
    supportsItalic: false,
    preview: 'Aa Bb 123',
  },
  {
    id: 'poppins',
    name: 'Poppins',
    category: 'sans',
    categoryLabel: 'Sans',
    cssFamily: '"Poppins", sans-serif',
    source: 'custom',
    ttfFile: 'Poppins.ttf',
    supportsBold: false,
    supportsItalic: false,
    preview: 'Aa Bb 123',
  },
  {
    id: 'montserrat',
    name: 'Montserrat',
    category: 'sans',
    categoryLabel: 'Sans',
    cssFamily: '"Montserrat", sans-serif',
    source: 'custom',
    ttfFile: 'Montserrat.ttf',
    supportsBold: false,
    supportsItalic: false,
    preview: 'Aa Bb 123',
  },
  {
    id: 'times',
    name: 'Times',
    category: 'serif',
    categoryLabel: 'Serif',
    cssFamily: '"Times New Roman", Times, serif',
    source: 'standard',
    standardFont: 'TimesRoman',
    supportsBold: true,
    supportsItalic: true,
    preview: 'Aa Bb 123',
  },
  {
    id: 'playfair',
    name: 'Playfair',
    category: 'serif',
    categoryLabel: 'Serif',
    cssFamily: '"Playfair Display", serif',
    source: 'custom',
    ttfFile: 'PlayfairDisplay.ttf',
    supportsBold: false,
    supportsItalic: false,
    preview: 'Aa Bb 123',
  },
  {
    id: 'dancing',
    name: 'Dancing Script',
    category: 'script',
    categoryLabel: 'Signature',
    cssFamily: '"Dancing Script", cursive',
    source: 'custom',
    ttfFile: 'DancingScript.ttf',
    supportsBold: false,
    supportsItalic: false,
    preview: 'Aa Bb 123',
  },
  {
    id: 'greatvibes',
    name: 'Great Vibes',
    category: 'script',
    categoryLabel: 'Signature',
    cssFamily: '"Great Vibes", cursive',
    source: 'custom',
    ttfFile: 'GreatVibes.ttf',
    supportsBold: false,
    supportsItalic: false,
    preview: 'Aa Bb 123',
  },
  {
    id: 'pacifico',
    name: 'Pacifico',
    category: 'script',
    categoryLabel: 'Signature',
    cssFamily: '"Pacifico", cursive',
    source: 'custom',
    ttfFile: 'Pacifico.ttf',
    supportsBold: false,
    supportsItalic: false,
    preview: 'Aa Bb 123',
  },
  {
    id: 'sacramento',
    name: 'Sacramento',
    category: 'script',
    categoryLabel: 'Signature',
    cssFamily: '"Sacramento", cursive',
    source: 'custom',
    ttfFile: 'Sacramento.ttf',
    supportsBold: false,
    supportsItalic: false,
    preview: 'Aa Bb 123',
  },
  {
    id: 'satisfy',
    name: 'Satisfy',
    category: 'script',
    categoryLabel: 'Signature',
    cssFamily: '"Satisfy", cursive',
    source: 'custom',
    ttfFile: 'Satisfy.ttf',
    supportsBold: false,
    supportsItalic: false,
    preview: 'Aa Bb 123',
  },
  {
    id: 'lobster',
    name: 'Lobster',
    category: 'script',
    categoryLabel: 'Signature',
    cssFamily: '"Lobster", cursive',
    source: 'custom',
    ttfFile: 'Lobster.ttf',
    supportsBold: false,
    supportsItalic: false,
    preview: 'Aa Bb 123',
  },
  {
    id: 'bebas',
    name: 'Bebas Neue',
    category: 'display',
    categoryLabel: 'Display',
    cssFamily: '"Bebas Neue", sans-serif',
    source: 'custom',
    ttfFile: 'BebasNeue.ttf',
    supportsBold: false,
    supportsItalic: false,
    preview: 'AA BB 123',
  },
  {
    id: 'anton',
    name: 'Anton',
    category: 'display',
    categoryLabel: 'Display',
    cssFamily: '"Anton", sans-serif',
    source: 'custom',
    ttfFile: 'Anton.ttf',
    supportsBold: false,
    supportsItalic: false,
    preview: 'Aa Bb 123',
  },
  {
    id: 'oswald',
    name: 'Oswald',
    category: 'display',
    categoryLabel: 'Display',
    cssFamily: '"Oswald", sans-serif',
    source: 'custom',
    ttfFile: 'Oswald.ttf',
    supportsBold: false,
    supportsItalic: false,
    preview: 'Aa Bb 123',
  },
  {
    id: 'courier',
    name: 'Courier',
    category: 'sans',
    categoryLabel: 'Mono',
    cssFamily: '"Courier New", Courier, monospace',
    source: 'standard',
    standardFont: 'Courier',
    supportsBold: true,
    supportsItalic: true,
    preview: 'Aa Bb 123',
  },
];

// Group fonts by category label for the font picker UI
export function getFontsByCategory(): { label: string; fonts: FontDef[] }[] {
  const groups: Record<string, FontDef[]> = {};
  for (const f of PDF_FONTS) {
    if (!groups[f.categoryLabel]) groups[f.categoryLabel] = [];
    groups[f.categoryLabel].push(f);
  }
  // Order groups: Sans → Serif → Signature → Display → Mono
  const order = ['Sans', 'Serif', 'Signature', 'Display', 'Mono'];
  return order
    .filter((label) => groups[label])
    .map((label) => ({ label, fonts: groups[label] }));
}

export function getFontById(id: string): FontDef {
  return PDF_FONTS.find((f) => f.id === id) ?? PDF_FONTS[0];
}

// Map standard font + bold/italic state → pdf-lib StandardFonts enum value.
// Returns null if the font is custom (caller should use embedded custom font).
export function getStandardFontEnum(
  fontDef: FontDef,
  bold: boolean,
  italic: boolean
): 'Helvetica' | 'HelveticaBold' | 'HelveticaOblique' | 'HelveticaBoldOblique'
  | 'TimesRoman' | 'TimesRomanBold' | 'TimesRomanItalic' | 'TimesRomanBoldItalic'
  | 'Courier' | 'CourierBold' | 'CourierOblique' | 'CourierBoldOblique' | null {
  if (fontDef.source !== 'standard' || !fontDef.standardFont) return null;
  const base = fontDef.standardFont;
  if (base === 'Helvetica') {
    if (bold && italic) return 'HelveticaBoldOblique' as const;
    if (bold) return 'HelveticaBold' as const;
    if (italic) return 'HelveticaOblique' as const;
    return 'Helvetica' as const;
  }
  if (base === 'TimesRoman') {
    if (bold && italic) return 'TimesRomanBoldItalic' as const;
    if (bold) return 'TimesRomanBold' as const;
    if (italic) return 'TimesRomanItalic' as const;
    return 'TimesRoman' as const;
  }
  if (base === 'Courier') {
    if (bold && italic) return 'CourierBoldOblique' as const;
    if (bold) return 'CourierBold' as const;
    if (italic) return 'CourierOblique' as const;
    return 'Courier' as const;
  }
  return null;
}

// Build a CSS font-family + weight + style string for the live HTML preview.
export function getPreviewFontCss(fontDef: FontDef, bold: boolean, italic: boolean): {
  fontFamily: string;
  fontWeight: number;
  fontStyle: string;
} {
  return {
    fontFamily: fontDef.cssFamily,
    fontWeight: fontDef.supportsBold && bold ? 700 : 400,
    fontStyle: fontDef.supportsItalic && italic ? 'italic' : 'normal',
  };
}

// CSS @font-face declarations for all custom fonts (so the live preview can
// render them without an external request). Injected into the page via a
// <style> tag.
export const FONT_FACE_CSS = `
@font-face { font-family: 'Roboto'; src: url('/fonts/Roboto.ttf') format('truetype'); font-display: swap; }
@font-face { font-family: 'Inter'; src: url('/fonts/Inter.ttf') format('truetype'); font-display: swap; }
@font-face { font-family: 'Poppins'; src: url('/fonts/Poppins.ttf') format('truetype'); font-display: swap; }
@font-face { font-family: 'Montserrat'; src: url('/fonts/Montserrat.ttf') format('truetype'); font-display: swap; }
@font-face { font-family: 'Playfair Display'; src: url('/fonts/PlayfairDisplay.ttf') format('truetype'); font-display: swap; }
@font-face { font-family: 'Dancing Script'; src: url('/fonts/DancingScript.ttf') format('truetype'); font-display: swap; }
@font-face { font-family: 'Great Vibes'; src: url('/fonts/GreatVibes.ttf') format('truetype'); font-display: swap; }
@font-face { font-family: 'Pacifico'; src: url('/fonts/Pacifico.ttf') format('truetype'); font-display: swap; }
@font-face { font-family: 'Sacramento'; src: url('/fonts/Sacramento.ttf') format('truetype'); font-display: swap; }
@font-face { font-family: 'Satisfy'; src: url('/fonts/Satisfy.ttf') format('truetype'); font-display: swap; }
@font-face { font-family: 'Lobster'; src: url('/fonts/Lobster.ttf') format('truetype'); font-display: swap; }
@font-face { font-family: 'Bebas Neue'; src: url('/fonts/BebasNeue.ttf') format('truetype'); font-display: swap; }
@font-face { font-family: 'Anton'; src: url('/fonts/Anton.ttf') format('truetype'); font-display: swap; }
@font-face { font-family: 'Oswald'; src: url('/fonts/Oswald.ttf') format('truetype'); font-display: swap; }
`;
