/**
 * QRForge PRO - SVG Frame Template System
 * Enterprise-grade SVG template injection for QR code frames.
 *
 * Architecture:
 * - Each template is a raw SVG string with CSS classes (.frame-color, .background-color, .text-color)
 * - Placeholder comments: <!-- QR_PLACEHOLDER --> and <!-- TEXT_PLACEHOLDER -->
 * - Dynamic colors injected at render time by replacing CSS class defaults
 * - QR code (canvas-generated) injected as base64 <image> element
 * - CTA text injected as SVG <text> element
 *
 * Adding a new frame = adding one object to QR_FRAME_TEMPLATES. Zero code changes needed.
 */

export interface QRFrameTemplate {
  id: string;
  name: string;
  svgTemplate: string;
  qrViewBox: { x: number; y: number; width: number; height: number };
  textViewBox: { x: number; y: number; width: number; height: number };
  // ── NEW: optional curved-text support ──
  // When provided, text renders along this SVG path (d attribute) using <textPath>.
  // Overrides textViewBox centering. Used by circular/arc frames (e.g. stamp-circle).
  textPath?: string;
  // ── NEW: category for grouping in the UI ──
  category?: 'modern' | 'themed' | 'professional' | 'premium' | 'showcase' | 'showcase2' | 'showcase3' | 'wifi' | 'social' | 'payment';
  // ── NEW: baked-in calligraphy text flag ──
  // When true, the SVG template contains a hand-crafted vector "CallToAction"
  // path that renders the CTA text (e.g. "SCAN ME") as part of the design.
  // The renderer must NOT inject an additional <text> element on top of it
  // (that would produce duplicate/dual text). Used by all Premium Script frames.
  hasBakedText?: boolean;
}

// ─── Frame Font Catalog (25 latest fonts + 1 signature font) ──────────────────
// Each entry: key (display name) → CSS font-family stack.
// Google Fonts are loaded dynamically by CustomizeQRApp via a <link> tag.
//
// Offline fallback (Item 2.2): every stack ends in an explicit system font so
// that if the Google Font can't be fetched (user offline, CDN slow), the
// browser falls back gracefully:
//   - serif fonts  → Georgia, serif
//   - sans fonts   → Arial, sans-serif
//   - script fonts → cursive (browser's default script face)
// The renderer also calls document.fonts.load() and logs a console.info when
// a font is unavailable — see ensureFrameFontLoaded in qr-custom-renderer.ts.
export const FRAME_FONTS: { key: string; family: string; category: 'sans' | 'serif' | 'display' | 'script' | 'signature' }[] = [
  // ── Modern Sans-Serif (10) ──
  { key: 'Inter', family: "'Inter', Arial, sans-serif", category: 'sans' },
  { key: 'Poppins', family: "'Poppins', Arial, sans-serif", category: 'sans' },
  { key: 'Montserrat', family: "'Montserrat', Arial, sans-serif", category: 'sans' },
  { key: 'Roboto', family: "'Roboto', Arial, sans-serif", category: 'sans' },
  { key: 'Open Sans', family: "'Open Sans', Arial, sans-serif", category: 'sans' },
  { key: 'Lato', family: "'Lato', Arial, sans-serif", category: 'sans' },
  { key: 'Raleway', family: "'Raleway', Arial, sans-serif", category: 'sans' },
  { key: 'Nunito', family: "'Nunito', Arial, sans-serif", category: 'sans' },
  { key: 'Quicksand', family: "'Quicksand', Arial, sans-serif", category: 'sans' },
  { key: 'Archivo', family: "'Archivo', Arial, sans-serif", category: 'sans' },
  // ── Elegant Serif (5) ──
  { key: 'Playfair Display', family: "'Playfair Display', Georgia, serif", category: 'serif' },
  { key: 'Merriweather', family: "'Merriweather', Georgia, serif", category: 'serif' },
  { key: 'Lora', family: "'Lora', Georgia, serif", category: 'serif' },
  { key: 'Cormorant', family: "'Cormorant', Georgia, serif", category: 'serif' },
  { key: 'Source Serif', family: "'Source Serif 4', Georgia, serif", category: 'serif' },
  // ── Condensed / Display (4) ──
  { key: 'Oswald', family: "'Oswald', Arial, sans-serif", category: 'display' },
  { key: 'Bebas Neue', family: "'Bebas Neue', Arial, sans-serif", category: 'display' },
  { key: 'Barlow Condensed', family: "'Barlow Condensed', Arial, sans-serif", category: 'display' },
  { key: 'Righteous', family: "'Righteous', Arial, sans-serif", category: 'display' },
  // ── Script / Handwriting (5) ──
  { key: 'Lobster', family: "'Lobster', cursive", category: 'script' },
  { key: 'Pacifico', family: "'Pacifico', cursive", category: 'script' },
  { key: 'Dancing Script', family: "'Dancing Script', cursive", category: 'script' },
  { key: 'Caveat', family: "'Caveat', cursive", category: 'script' },
  { key: 'Satisfy', family: "'Satisfy', cursive", category: 'script' },
  // ── Signature Font (1) ──
  { key: 'Great Vibes', family: "'Great Vibes', cursive", category: 'signature' },
];

// Google Fonts URL for loading all 26 fonts (used by CustomizeQRApp)
export const FRAME_FONTS_GOOGLE_URL = 'https://fonts.googleapis.com/css2?family=Inter:wght@400;700&family=Poppins:wght@400;700&family=Montserrat:wght@400;700&family=Roboto:wght@400;700&family=Open+Sans:wght@400;700&family=Lato:wght@400;700&family=Raleway:wght@400;700&family=Nunito:wght@400;700&family=Quicksand:wght@400;700&family=Archivo:wght@400;700&family=Playfair+Display:ital,wght@0,400;0,700;1,400;1,700&family=Merriweather:ital,wght@0,400;0,700;1,400&family=Lora:ital,wght@0,400;0,700;1,400&family=Cormorant:ital,wght@0,400;0,700;1,400&family=Source+Serif+4:ital,wght@0,400;0,700;1,400&family=Oswald:wght@400;700&family=Bebas+Neue&family=Barlow+Condensed:wght@400;700&family=Righteous&family=Lobster&family=Pacifico&family=Dancing+Script:wght@400;700&family=Caveat:wght@400;700&family=Satisfy&family=Great+Vibes&display=swap';

// Helper: resolve a font key to its CSS font-family stack
// Uses SINGLE quotes for font names so the value is safe inside SVG
// double-quoted attributes (e.g. font-family="'Playfair Display', serif").
export function resolveFontFamily(fontKey: string | undefined): string {
  if (!fontKey) return "'Inter', system-ui, sans-serif";
  const found = FRAME_FONTS.find(f => f.key === fontKey);
  return found ? found.family : `'${fontKey}', sans-serif`;
}

export const QR_FRAME_TEMPLATES: QRFrameTemplate[] = [
  // ─── 1. Rounded Pill Frame ─────────────────────────────────────────────────
  {
    id: 'rounded-pill-frame',
    name: 'Rounded Pill',
    qrViewBox: { x: 10, y: 10, width: 259, height: 259 },
    textViewBox: { x: 0, y: 282, width: 279, height: 50 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="rounded-pill-frame" xmlns="http://www.w3.org/2000/svg" x="0px"
     y="0px" viewBox="0 0 279 342" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
</style>
<!-- Pill outer shape -->
<rect class="frame-color" x="0" y="0" width="279" height="342" rx="20" ry="20"/>
<!-- QR white area -->
<rect class="background-color" x="10" y="10" width="259" height="259" rx="12" ry="12"/>
<!-- CTA bottom area inside pill -->
<rect class="frame-color" x="8" y="278" width="263" height="52" rx="10" ry="10"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 2. Top Banner Frame ───────────────────────────────────────────────────
  {
    id: 'top-banner-frame',
    name: 'Top Banner',
    qrViewBox: { x: 10.6, y: 65, width: 258, height: 258 },
    textViewBox: { x: 0, y: 8, width: 279.1, height: 50 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="top-banner-frame" xmlns="http://www.w3.org/2000/svg" x="0px"
     y="0px" viewBox="0 0 279.1 335" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
</style>
<!-- Bold top banner for CTA -->
<rect class="frame-color" x="0" y="0" width="279.1" height="56" rx="6" ry="6"/>
<!-- QR frame body -->
<path class="frame-color" d="M10.6,65h257.9c4.1,0,7.4,3.3,7.4,7.4v255.2c0,4.1-3.3,7.4-7.4,7.4H10.6 c-4.1,0-7.4-3.3-7.4-7.4V72.4C3.2,68.3,6.5,65,10.6,65z"/>
<!-- QR white area -->
<rect class="background-color" x="10.6" y="65" width="258" height="258" rx="0" ry="0"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 3. Pointed Tooltip Frame ──────────────────────────────────────────────
  {
    id: 'pointed-tooltip-frame',
    name: 'Top Tooltip',
    qrViewBox: { x: 10.6, y: 35, width: 258, height: 258 },
    textViewBox: { x: 0, y: 303, width: 279.1, height: 50 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="pointed-tooltip-frame" xmlns="http://www.w3.org/2000/svg" x="0px"
     y="0px" viewBox="0 0 279.1 360" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
</style>
<!-- Speech bubble body -->
<path class="frame-color" d="M13.7,25h251.7c7.6,0,13.7,6.2,13.7,13.7v243.3c0,7.6-6.2,13.7-13.7,13.7H13.8 C6.2,295.7,0.1,289.5,0,281.9V38.7C0,31.2,6.2,25,13.7,25z"/>
<!-- Pointer at top pointing up -->
<polygon class="frame-color" points="125,25 139.5,0 154,25"/>
<!-- QR white area -->
<rect class="background-color" x="10.6" y="35" width="258" height="258" rx="4" ry="4"/>
<!-- Bottom CTA bar -->
<path class="frame-color" d="M0,303h279.1v43.3c0,7.6-6.2,13.7-13.7,13.7H13.8c-7.6,0-13.7-6.2-13.7-13.7V303z"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 4. Badge Circle Frame ─────────────────────────────────────────────────
  {
    id: 'badge-circle-frame',
    name: 'Circle Badge',
    qrViewBox: { x: 25, y: 25, width: 229, height: 229 },
    textViewBox: { x: 0, y: 290, width: 279, height: 50 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="badge-circle-frame" xmlns="http://www.w3.org/2000/svg" x="0px"
     y="0px" viewBox="0 0 279 350" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
</style>
<!-- Thick circular border -->
<circle class="frame-color" cx="139.5" cy="139.5" r="132"/>
<!-- Inner white circle -->
<circle class="background-color" cx="139.5" cy="139.5" r="118"/>
<!-- Inner border ring accent -->
<circle cx="139.5" cy="139.5" r="118" fill="none" stroke="#000" stroke-width="3" opacity="0.15"/>
<!-- Bottom CTA rectangle -->
<rect class="frame-color" x="20" y="285" width="239" height="55" rx="8" ry="8"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 5. Neon Glow Frame ───────────────────────────────────────────────────
  {
    id: 'neon-glow-frame',
    name: 'Neon Glow',
    qrViewBox: { x: 18, y: 18, width: 243, height: 243 },
    textViewBox: { x: 0, y: 282, width: 279, height: 50 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="neon-glow-frame" xmlns="http://www.w3.org/2000/svg" x="0px"
     y="0px" viewBox="0 0 279 340" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
</style>
<!-- Outer border (double-border effect) -->
<rect class="frame-color" x="0" y="0" width="279" height="278" rx="6" ry="6"/>
<!-- Gap between borders -->
<rect class="background-color" x="6" y="6" width="267" height="266" rx="4" ry="4"/>
<!-- Inner border -->
<rect class="frame-color" x="10" y="10" width="259" height="258" rx="3" ry="3"/>
<!-- QR white area -->
<rect class="background-color" x="18" y="18" width="243" height="243" rx="2" ry="2"/>
<!-- Neon dashed accent lines (top) -->
<line x1="30" y1="14" x2="249" y2="14" stroke-width="1.5" stroke-dasharray="8,4" class="frame-color" opacity="0.5"/>
<!-- Neon dashed accent lines (bottom) -->
<line x1="30" y1="264" x2="249" y2="264" stroke-width="1.5" stroke-dasharray="8,4" class="frame-color" opacity="0.5"/>
<!-- Neon dashed accent lines (left) -->
<line x1="14" y1="30" x2="14" y2="248" stroke-width="1.5" stroke-dasharray="8,4" class="frame-color" opacity="0.5"/>
<!-- Neon dashed accent lines (right) -->
<line x1="265" y1="30" x2="265" y2="248" stroke-width="1.5" stroke-dasharray="8,4" class="frame-color" opacity="0.5"/>
<!-- Bottom CTA bar -->
<rect class="frame-color" x="0" y="282" width="279" height="58" rx="6" ry="6"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 6. Smartphone Frame ──────────────────────────────────────────────────
  {
    id: 'smartphone-frame',
    name: 'Smartphone',
    qrViewBox: { x: 18, y: 42, width: 243, height: 238 },
    textViewBox: { x: 0, y: 300, width: 279, height: 50 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="smartphone-frame" xmlns="http://www.w3.org/2000/svg" x="0px"
     y="0px" viewBox="0 0 279 360" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
</style>
<!-- Phone body -->
<rect class="frame-color" x="5" y="0" width="269" height="295" rx="30" ry="30"/>
<!-- Screen area -->
<rect class="background-color" x="18" y="42" width="243" height="238" rx="4" ry="4"/>
<!-- Dynamic Island (pill-shaped notch) -->
<rect class="frame-color" x="100" y="10" width="79" height="24" rx="12" ry="12"/>
<!-- Front camera dot -->
<circle class="background-color" cx="157" cy="22" r="4"/>
<!-- Status bar left -->
<rect class="background-color" x="18" y="10" width="75" height="26" rx="0" ry="0"/>
<!-- Status bar right -->
<rect class="background-color" x="186" y="10" width="75" height="26" rx="0" ry="0"/>
<!-- Home indicator bar -->
<rect class="background-color" x="110" y="280" width="59" height="5" rx="2.5" ry="2.5"/>
<!-- Bottom CTA bar -->
<rect class="frame-color" x="0" y="300" width="279" height="60" rx="10" ry="10"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 7. Ticket Stub Frame ─────────────────────────────────────────────────
  {
    id: 'ticket-stub-frame',
    name: 'Ticket Stub',
    qrViewBox: { x: 12, y: 12, width: 182, height: 230 },
    textViewBox: { x: 208, y: 90, width: 60, height: 80 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="ticket-stub-frame" xmlns="http://www.w3.org/2000/svg" x="0px"
     y="0px" viewBox="0 0 279 254" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
</style>
<!-- Main ticket body -->
<rect class="frame-color" x="0" y="0" width="279" height="254" rx="8" ry="8"/>
<!-- QR white area (main section) -->
<rect class="background-color" x="12" y="12" width="182" height="230" rx="4" ry="4"/>
<!-- Stub section background (right side) -->
<rect class="background-color" x="208" y="12" width="60" height="230" rx="4" ry="4"/>
<!-- Dashed vertical perforation line -->
<line x1="200" y1="8" x2="200" y2="246" stroke="#FFFFFF" stroke-width="2" stroke-dasharray="6,4"/>
<!-- Notches at perforation -->
<circle cx="200" cy="0" r="8" class="background-color"/>
<circle cx="200" cy="254" r="8" class="background-color"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 8. Gift Tag Frame ─────────────────────────────────────────────────────
  {
    id: 'gift-tag-frame',
    name: 'Gift Tag',
    qrViewBox: { x: 20, y: 55, width: 239, height: 239 },
    textViewBox: { x: 0, y: 305, width: 279, height: 50 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="gift-tag-frame" xmlns="http://www.w3.org/2000/svg" x="0px"
     y="0px" viewBox="0 0 279 370" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
</style>
<!-- Tag body -->
<rect class="frame-color" x="0" y="35" width="279" height="335" rx="6" ry="6"/>
<!-- QR white area -->
<rect class="background-color" x="20" y="55" width="239" height="239" rx="4" ry="4"/>
<!-- Hole -->
<circle class="background-color" cx="139.5" cy="18" r="12"/>
<circle class="frame-color" cx="139.5" cy="18" r="7"/>
<!-- String loop -->
<path d="M139.5,11 C139.5,0 160,0 160,11 C160,22 139.5,22 139.5,11" fill="none" stroke-width="3" class="frame-color"/>
<!-- CTA bottom bar -->
<rect class="frame-color" x="0" y="305" width="279" height="55" rx="0" ry="6"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 9. Price Tag Frame ────────────────────────────────────────────────────
  {
    id: 'price-tag-frame',
    name: 'Price Tag',
    qrViewBox: { x: 15, y: 50, width: 249, height: 249 },
    textViewBox: { x: 0, y: 310, width: 279, height: 50 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="price-tag-frame" xmlns="http://www.w3.org/2000/svg" x="0px"
     y="0px" viewBox="0 0 279 370" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
</style>
<!-- Tag body -->
<rect class="frame-color" x="0" y="35" width="279" height="335" rx="6" ry="6"/>
<!-- QR white area -->
<rect class="background-color" x="15" y="50" width="249" height="249" rx="4" ry="4"/>
<!-- Reinforced hole (top right) -->
<circle class="background-color" cx="245" cy="22" r="14"/>
<circle class="frame-color" cx="245" cy="22" r="9"/>
<!-- Reinforcement ring -->
<circle cx="245" cy="22" r="16" fill="none" stroke-width="3" class="frame-color"/>
<!-- Small string -->
<path d="M245,14 Q265,2 272,18 Q279,34 268,45" fill="none" stroke-width="3" stroke-linecap="round" class="frame-color"/>
<!-- CTA bottom bar -->
<rect class="frame-color" x="0" y="310" width="279" height="55" rx="0" ry="6"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 10. Certificate Frame ─────────────────────────────────────────────────
  {
    id: 'certificate-frame',
    name: 'Certificate',
    qrViewBox: { x: 20, y: 20, width: 239, height: 239 },
    textViewBox: { x: 0, y: 290, width: 279, height: 55 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="certificate-frame" xmlns="http://www.w3.org/2000/svg" x="0px"
     y="0px" viewBox="0 0 279 360" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
</style>
<!-- Outer border -->
<rect class="frame-color" x="0" y="0" width="279" height="292" rx="4" ry="4"/>
<!-- Inner gap -->
<rect class="background-color" x="6" y="6" width="267" height="280" rx="2" ry="2"/>
<!-- Inner border -->
<rect class="frame-color" x="12" y="12" width="255" height="268" rx="2" ry="2"/>
<!-- QR white area -->
<rect class="background-color" x="20" y="20" width="239" height="239" rx="0" ry="0"/>
<!-- Decorative corner squares (top-left) -->
<rect class="frame-color" x="14" y="14" width="14" height="14" rx="0" ry="0"/>
<!-- Decorative corner squares (top-right) -->
<rect class="frame-color" x="251" y="14" width="14" height="14" rx="0" ry="0"/>
<!-- Decorative corner squares (bottom-left of inner border) -->
<rect class="frame-color" x="14" y="264" width="14" height="14" rx="0" ry="0"/>
<!-- Decorative corner squares (bottom-right of inner border) -->
<rect class="frame-color" x="251" y="264" width="14" height="14" rx="0" ry="0"/>
<!-- Inner corner white squares -->
<rect class="background-color" x="16" y="16" width="10" height="10" rx="0" ry="0"/>
<rect class="background-color" x="253" y="16" width="10" height="10" rx="0" ry="0"/>
<rect class="background-color" x="16" y="266" width="10" height="10" rx="0" ry="0"/>
<rect class="background-color" x="253" y="266" width="10" height="10" rx="0" ry="0"/>
<!-- Bottom CTA bar -->
<rect class="frame-color" x="0" y="296" width="279" height="64" rx="4" ry="4"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 11. Eco Leaf Frame ────────────────────────────────────────────────────
  {
    id: 'eco-leaf-frame',
    name: 'Eco Leaf',
    qrViewBox: { x: 12, y: 12, width: 255, height: 255 },
    textViewBox: { x: 0, y: 282, width: 279, height: 55 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="eco-leaf-frame" xmlns="http://www.w3.org/2000/svg" x="0px"
     y="0px" viewBox="0 0 279 350" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
</style>
<!-- Main frame body -->
<rect class="frame-color" x="0" y="0" width="279" height="279" rx="4" ry="4"/>
<!-- QR white area -->
<rect class="background-color" x="12" y="12" width="255" height="255" rx="2" ry="2"/>
<!-- Leaf decoration (top-right corner) -->
<path class="frame-color" d="M250,12 C260,2 275,5 277,18 C279,31 268,38 258,34 C248,30 245,20 250,12 Z"/>
<path class="frame-color" d="M256,14 C262,8 270,10 271,18 C272,26 266,28 261,25 C256,22 254,18 256,14 Z"/>
<!-- Small vine tendril top-right -->
<path d="M260,20 C265,15 270,18 268,24" fill="none" stroke-width="1.5" class="frame-color"/>
<!-- Leaf decoration (bottom-left corner) -->
<path class="frame-color" d="M12,255 C2,265 5,278 18,277 C31,276 38,265 34,255 C30,245 20,248 12,255 Z"/>
<path class="frame-color" d="M14,258 C8,264 10,272 18,272 C26,272 28,266 25,261 C22,256 18,254 14,258 Z"/>
<!-- Small vine tendril bottom-left -->
<path d="M20,260 C15,265 18,270 24,268" fill="none" stroke-width="1.5" class="frame-color"/>
<!-- Bottom CTA bar -->
<rect class="frame-color" x="0" y="285" width="279" height="65" rx="4" ry="4"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 12. Medical Cross Frame ───────────────────────────────────────────────
  {
    id: 'medical-cross-frame',
    name: 'Medical Cross',
    qrViewBox: { x: 12, y: 45, width: 255, height: 240 },
    textViewBox: { x: 0, y: 300, width: 279, height: 50 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="medical-cross-frame" xmlns="http://www.w3.org/2000/svg" x="0px"
     y="0px" viewBox="0 0 279 360" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
</style>
<!-- Main frame body -->
<rect class="frame-color" x="0" y="0" width="279" height="290" rx="4" ry="4"/>
<!-- Medical cross integrated into top border -->
<!-- Cross horizontal bar -->
<rect class="background-color" x="99" y="0" width="81" height="40" rx="0" ry="0"/>
<!-- Cross vertical bar -->
<rect class="background-color" x="114" y="0" width="51" height="55" rx="0" ry="0"/>
<!-- Cross shape (frame-color over white to form +) -->
<rect class="frame-color" x="104" y="5" width="71" height="15" rx="0" ry="0"/>
<rect class="frame-color" x="126" y="0" width="27" height="35" rx="0" ry="0"/>
<!-- QR white area -->
<rect class="background-color" x="12" y="45" width="255" height="240" rx="2" ry="2"/>
<!-- Bottom CTA bar -->
<rect class="frame-color" x="0" y="296" width="279" height="64" rx="4" ry="4"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 13. Shield Trust Frame ────────────────────────────────────────────────
  {
    id: 'shield-trust-frame',
    name: 'Shield Trust',
    qrViewBox: { x: 30, y: 25, width: 219, height: 219 },
    textViewBox: { x: 0, y: 310, width: 279, height: 55 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="shield-trust-frame" xmlns="http://www.w3.org/2000/svg" x="0px"
     y="0px" viewBox="0 0 279 420" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
</style>
<!-- Shield shape -->
<path class="frame-color" d="M139.5,0 L25,25 L25,180 C25,290 139.5,350 139.5,350 C139.5,350 254,290 254,180 L254,25 Z"/>
<!-- Inner shield border -->
<path class="background-color" d="M139.5,10 L35,32 L35,178 C35,278 139.5,335 139.5,335 C139.5,335 244,278 244,178 L244,32 Z"/>
<!-- Inner shield frame -->
<path class="frame-color" d="M139.5,18 L42,37 L42,175 C42,268 139.5,322 139.5,322 C139.5,322 237,268 237,175 L237,37 Z"/>
<!-- QR white area -->
<rect class="background-color" x="30" y="25" width="219" height="219" rx="4" ry="4"/>
<!-- Bottom CTA bar -->
<rect class="frame-color" x="15" y="310" width="249" height="55" rx="8" ry="8"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 14. Wave Liquid Frame ─────────────────────────────────────────────────
  {
    id: 'wave-liquid-frame',
    name: 'Wave Liquid',
    qrViewBox: { x: 12, y: 35, width: 255, height: 240 },
    textViewBox: { x: 0, y: 298, width: 279, height: 50 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="wave-liquid-frame" xmlns="http://www.w3.org/2000/svg" x="0px"
     y="0px" viewBox="0 0 279 360" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
</style>
<!-- Wave top border -->
<path class="frame-color" d="M0,35 C40,20 70,45 100,30 C130,15 160,40 190,28 C220,16 250,38 279,25 L279,0 L0,0 Z"/>
<!-- Wave bottom fill + bottom body -->
<path class="frame-color" d="M0,35 C40,20 70,45 100,30 C130,15 160,40 190,28 C220,16 250,38 279,25 L279,280 C250,295 220,270 190,285 C160,300 130,275 100,290 C70,305 40,280 0,295 Z"/>
<!-- QR white area -->
<rect class="background-color" x="12" y="35" width="255" height="240" rx="0" ry="0"/>
<!-- Wave bottom border -->
<path class="frame-color" d="M0,295 C40,280 70,305 100,290 C130,275 160,300 190,285 C220,270 250,295 279,280 L279,360 L0,360 Z"/>
<!-- CTA bar area (inside wave bottom) -->
<rect class="frame-color" x="0" y="300" width="279" height="60" rx="0" ry="0"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 15. Minimal Dashed Frame ──────────────────────────────────────────────
  {
    id: 'minimal-dashed-frame',
    name: 'Minimal Dashed',
    qrViewBox: { x: 15, y: 15, width: 249, height: 249 },
    textViewBox: { x: 0, y: 280, width: 279, height: 50 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="minimal-dashed-frame" xmlns="http://www.w3.org/2000/svg" x="0px"
     y="0px" viewBox="0 0 279 340" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
</style>
<!-- QR white area -->
<rect class="background-color" x="15" y="15" width="249" height="249" rx="0" ry="0"/>
<!-- Dashed border rectangle -->
<rect x="5" y="5" width="269" height="269" rx="2" ry="2" fill="none" stroke-width="1.5" stroke-dasharray="6,4" class="frame-color"/>
<!-- L-shape corner accent (top-left) -->
<path class="frame-color" d="M0,0 L20,0 L20,5 L5,5 L5,20 L0,20 Z"/>
<!-- L-shape corner accent (top-right) -->
<path class="frame-color" d="M279,0 L259,0 L259,5 L274,5 L274,20 L279,20 Z"/>
<!-- L-shape corner accent (bottom-left of QR area) -->
<path class="frame-color" d="M0,279 L20,279 L20,274 L5,274 L5,259 L0,259 Z"/>
<!-- L-shape corner accent (bottom-right of QR area) -->
<path class="frame-color" d="M279,279 L259,279 L259,274 L274,274 L274,259 L279,259 Z"/>
<!-- Bottom CTA bar -->
<rect class="frame-color" x="0" y="284" width="279" height="56" rx="4" ry="4"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 16. Bottom Frame ──────────────────────────────────────────────────────
  {
    id: 'bottom-frame',
    name: 'Bottom CTA',
    qrViewBox: { x: 10.6, y: 17.9, width: 258, height: 243.3 },
    textViewBox: { x: 40, y: 278, width: 199, height: 50 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="bottom-frame" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" x="0px"
     y="0px" viewBox="0 0 279.1 346.6" style="enable-background:new 0 0 279.1 346.6;" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
</style>
<path id="FrameBody" class="frame-color" d="M13.7,346.6h251.7c7.6,0,13.7-6.2,13.7-13.7V13.7c0-7.6-6.2-13.7-13.7-13.7H13.8C6.2,0,0.1,6.2,0,13.7
    v319.2C0,340.5,6.2,346.6,13.7,346.6z M10.6,17.9c0-4.1,3.3-7.4,7.4-7.4h243.2c4.1,0,7.4,3.3,7.4,7.4v243.3c0,4.1-3.3,7.4-7.4,7.4
    H18c-4.1,0-7.4-3.3-7.4-7.4V17.9z"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 17. Bubble Frame ──────────────────────────────────────────────────────
  {
    id: 'bubble-frame',
    name: 'Speech Bubble',
    qrViewBox: { x: 10.5, y: 132.6, width: 258, height: 243.3 },
    textViewBox: { x: 20, y: 15, width: 239, height: 60 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="bubble-frame" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" x="0px"
     y="0px" viewBox="0 0 279 401.2" style="enable-background:new 0 0 279 401.2;" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
</style>
<path id="FrameBody" class="frame-color" d="M265.4,122.1H13.7c-7.6,0-13.7,6.2-13.7,13.7v251.7c0,7.6,6.2,13.7,13.7,13.7h251.6
    c7.6,0,13.7-6.2,13.8-13.7V135.8C279.1,128.2,272.9,122.1,265.4,122.1z M12.5,0h253.7c6.8,0,12.4,5.5,12.4,12.4v55.7
    c0,6.8-5.5,12.4-12.4,12.4h-37.9l-18.8,28.8c-1.2,1.2-3.2,1.2-4.4,0l-18.8-28.8H12.5c-6.8,0-12.4-5.5-12.4-12.4V12.4
    C0.1,5.5,5.6,0,12.5,0z M268.5,383.3c0,4.1-3.3,7.4-7.4,7.4H17.9c-4.1,0-7.4-3.3-7.4-7.4V140c0-4.1,3.3-7.4,7.4-7.4h243.2
    c4.1,0,7.4,3.3,7.4,7.4V383.3z"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 18. Bottom Tooltip Frame ──────────────────────────────────────────────
  {
    id: 'bottom-tooltip-frame',
    name: 'Bottom Tooltip',
    qrViewBox: { x: 10.6, y: 17.9, width: 258, height: 243.3 },
    textViewBox: { x: 15, y: 343, width: 249, height: 42 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="bottom-tooltip-frame" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"
     x="0px" y="0px" viewBox="0 0 279 401.3" style="enable-background:new 0 0 279 401.3;" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
</style>
<path id="FrameBody" class="frame-color" d="M13.7,279.1h251.7c7.6,0,13.7-6.2,13.7-13.7V13.7c0-7.6-6.2-13.7-13.7-13.7H13.8C6.2,0,0.1,6.2,0,13.7v251.7
    C0,273,6.2,279.1,13.7,279.1z M10.6,17.9c0-4.1,3.3-7.4,7.4-7.4h243.2c4.1,0,7.4,3.3,7.4,7.4v243.3c0,4.1-3.3,7.4-7.4,7.4H18
    c-4.1,0-7.4-3.3-7.4-7.4V17.9z M266.2,401.3H12.5c-6.8,0-12.4-5.5-12.4-12.4v-55.7c0-6.8,5.5-12.4,12.4-12.4h94.6
    c0.8,0,1.6-0.3,2.2-0.9l27.8-27.8c1.2-1.2,3.2-1.2,4.4,0l27.8,27.8c0.6,0.6,1.4,0.9,2.2,0.9h94.6c6.8,0,12.4,5.5,12.4,12.4v55.7
    C278.6,395.7,273,401.3,266.2,401.3z"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 19. Video Frame ────────────────────────────────────────────────────────
  {
    id: 'video-frame',
    name: 'Video Play',
    qrViewBox: { x: 10.5, y: 10.5, width: 258, height: 243.3 },
    textViewBox: { x: 70, y: 304, width: 200, height: 40 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="video-frame" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" x="0px"
     y="0px" viewBox="0 0 279 361.7" style="enable-background:new 0 0 279 361.7;" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
    .icon-color{fill:#000000;opacity:1;}
    .icon-black{fill:#000000;opacity:0}
    .circle-color{fill:#FFFFFF;}
    .circle-color-black{fill:#FFFFFF;}
    .circle-outline{fill:#000000;opacity:0}
    .show_on_light{opacity:0;}
    .hide_on_light{opacity:1;}
</style>
<path id="FrameBody" class="frame-color" d="M243.1,289.8H35.9c-19.8,0-35.9,16.1-35.9,36l0,0c0,19.8,16.1,35.9,35.9,35.9H243
    c19.8,0,35.9-16.1,35.9-35.9l0,0C279,305.9,262.9,289.8,243.1,289.8L243.1,289.8z M265.3,0H13.7C6.1,0,0,6.1,0,13.7v251.7
    c0,7.5,6.1,13.7,13.7,13.7h251.7c7.5,0,13.7-6.1,13.7-13.7V13.7C279,6.1,272.9,0,265.3,0z M268.5,261.1c0,4.1-3.3,7.4-7.4,7.4H17.9
    c-4.1,0-7.4-3.3-7.4-7.4V17.9c0-4.1,3.3-7.4,7.4-7.4h243.2c4.1,0,7.4,3.3,7.4,7.4V261.1z"/>
<path id="IconCircle" class="circle-color show_on_light" d="M35.9,297.2c-15.8,0-28.5,12.7-28.5,28.5s12.7,28.5,28.5,28.5s28.5-12.7,28.5-28.5
    C64.4,310,51.7,297.2,35.9,297.2z"/>
<path id="IconCircle" class="circle-color-black hide_on_light" d="M35.9,297.2c-15.8,0-28.5,12.7-28.5,28.5s12.7,28.5,28.5,28.5s28.5-12.7,28.5-28.5
    C64.4,310,51.7,297.2,35.9,297.2z"/>
<path id="IconCircleOutline" class="circle-outline show_on_light" d="M35.9,299.2c14.6,0,26.5,11.9,26.5,26.5s-11.9,26.5-26.5,26.5S9.4,340.3,9.4,325.7
    S21.3,299.2,35.9,299.2 M35.9,297.2c-15.8,0-28.5,12.7-28.5,28.5s12.7,28.5,28.5,28.5s28.5-12.7,28.5-28.5
    C64.4,310,51.7,297.2,35.9,297.2L35.9,297.2z"/>
<path id="PlayIcon" class="icon-color hide_on_light" d="M23.6,325.7V311c0-1.2,1.3-1.9,2.3-1.3l12.8,7.4l12.8,7.3c1,0.6,1,2.1,0,2.6l-12.8,7.4l-12.8,7.4
    c-1,0.6-2.3-0.1-2.3-1.3C23.6,340.4,23.6,325.7,23.6,325.7z"/>
<path id="PlayIconBlack" class="icon-black show_on_light" d="M23.6,325.7V311c0-1.2,1.3-1.9,2.3-1.3l12.8,7.4l12.8,7.3c1,0.6,1,2.1,0,2.6l-12.8,7.4l-12.8,7.4
    c-1,0.6-2.3-0.1-2.3-1.3C23.6,340.4,23.6,325.7,23.6,325.7z"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 20. Letter Frame ────────────────────────────────────────────────────────
  {
    id: 'letter-frame',
    name: 'Envelope',
    qrViewBox: { x: 42, y: 18.7, width: 253, height: 238 },
    textViewBox: { x: 40, y: 378, width: 257, height: 45 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="letter-frame" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" x="0px"
     y="0px" viewBox="0 0 337.1 437.9" style="enable-background:new 0 0 337.1 437.9;" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
    .outline{fill:#E6E6E6;}
    .shadow-35{opacity:0.35;fill:#000000;}
    .shadow-15{opacity:0.15;fill:#000000;}
</style>
    <path id="FrameBody" class="frame-color" d="M328.9,239.8L308,221.2v51.7l-104.8,51.5l-25.9-14.6c-5.5-3.1-12.1-3.1-17.6,0l-25.9,14.6L29.1,272.9v-51.7
    L8.2,239.8C3,244.7,0,251.5,0,258.6v166.7c0,6.9,5.6,12.6,12.6,12.6h311.9c6.9,0,12.6-5.6,12.6-12.6V258.6
    C337.1,251.5,334.1,244.7,328.9,239.8z"/>
    <path id="WhiteBackground" class="background-color" d="M294.3,2H168.6H42.8c-7.5,0-13.7,7.5-13.7,16.7v254.2l104.8,51.5l25.9-14.6
    c5.5-3.1,12.1-3.1,17.6,0l25.9,14.6L308,272.9V18.7C308,9.5,301.8,2,294.3,2z"/>
    <path id="Outline" class="outline" d="M29.1,221.2V18.7C29.1,9.5,35.3,2,42.8,2h125.8h125.8c7.5,0,13.7,7.5,13.7,16.7v202.5l2,1.8V18.7
    C310,8.4,303,0,294.3,0H168.6H42.8c-8.7,0-15.7,8.4-15.7,18.7V223L29.1,221.2z"/>
    <path id="ShadowDarker" class="shadow-35" d="M29.1,267.8v5.1l-0.2-0.1L0,258.6h29.1V267.8z M308,267.8v5.1l0.2-0.1l28.9-14.2H308V267.8z"/>
    <path id="ShadowDark" class="shadow-15" d="M308,258.6v-37.4l20.9,18.6c5.2,4.9,8.2,11.7,8.2,18.8l0,0H308z M29,258.6v-37.4L8.2,239.8
    C3,244.7,0,251.5,0,258.6H29z M308,267.8l-104.3,51.1l-25.3-14.4c-6.1-3.5-13.6-3.5-19.8,0l-25.3,14.4L29.1,267.8v5.1l99.3,48.9v0
    l0,0l-47.9,32.6l79.2-44.6c5.5-3.1,12.1-3.1,17.6,0l79.3,44.6l-47.9-32.6l99.3-48.9V267.8z"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 21. Takeaway Coffee Frame ───────────────────────────────────────────────
  {
    id: 'takeaway-frame',
    name: 'Takeaway Cup',
    qrViewBox: { x: 132, y: 92, width: 258, height: 243.3 },
    textViewBox: { x: 140, y: 374, width: 250, height: 42 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="takeaway-frame-01" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" x="0px"
     y="0px" viewBox="0 0 421 428.1" style="enable-background:new 0 0 421 428.1;" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
    .shadow-15{opacity:0.15;fill:#000000;}
    .shadow-35{opacity:0.35;fill:#FFFFFF;}
    .cup-background{fill:#FFFFFF;}
</style>
<path id="CupBackground" class="cup-background" d="M41.4,149.2h64c-0.6,6.5-1.2,13.1-1.7,19.6H34.2L41.4,149.2z M12.2,198.1v-17h90.7
    c-0.3,5.7-0.6,11.3-0.9,17H12.2z M27.3,210.2h74.3c-0.3,8.8-0.4,17.5-0.4,26.3v33.2H31.5L27.3,210.2z M36.7,342.5h64.5v73.3H41.9
    L36.7,342.5z"/>
<path id="FrameBody" class="frame-color" d="M416.7,148.6l-9.4-96.1l3.2,1.8c2.9,1.7,6.6,0.6,8.3-2.3c0.5-0.9,0.8-2,0.8-3V6.1c0-3.4-2.7-6.1-6.1-6.1
    H108.7c-3.4,0-6.1,2.7-6.1,6.1V49c0,3.4,2.7,6.1,6.1,6.1c1.1,0,2.1-0.3,3-0.8l3.2-1.8l-8.3,84.5H37.1c-2.6,0-4.8,1.6-5.7,4
    l-10.2,27.7H6.1c-3.4,0-6.1,2.7-6.1,6.1v29.1c0,3.4,2.7,6.1,6.1,6.1h9l4.2,59.7l0,0l5.2,72.8l0,0l5.7,79.8c0.2,3.2,2.9,5.7,6.1,5.7
    h72.9c0.4,0.1,0.9,0.1,1.3,0.1h301.4c5.1,0,9.3-4.1,9.3-9.2V236.5C421,207.2,419.6,177.9,416.7,148.6z M41.4,149.2h64
    c-0.6,6.5-1.2,13.1-1.7,19.6H34.2L41.4,149.2z M12.2,198.1v-17h90.7c-0.3,5.7-0.6,11.3-0.9,17H12.2z M27.3,210.2h74.3
    c-0.3,8.8-0.4,17.5-0.4,26.3v33.2H31.5L27.3,210.2z M36.7,342.5h64.5v73.3H41.9L36.7,342.5z M390.2,342.7c0,4.1-3.3,7.4-7.4,7.4
    H139.6c-4.1,0-7.4-3.3-7.4-7.4V99.4c0-4.1,3.3-7.4,7.4-7.4h243.2c4.1,0,7.4,3.3,7.4,7.4L390.2,342.7L390.2,342.7z"/>
<path id="ShadowDark" class="shadow-15" d="M87,269.7v-32.8c0-8.9,0.1-17.8,0.4-26.7h14.2c-0.1,1.8-0.1,3.7-0.2,5.5
    c-0.2,6.9-0.2,13.8-0.2,20.8v33.2H87z M89.6,168.8h14.1c0.5-6.5,1.1-13.1,1.7-19.6H91.3C90.6,155.7,90.1,162.3,89.6,168.8z
    M102,198.1c0-0.8,0.1-1.5,0.1-2.3c0.2-4.9,0.5-9.8,0.8-14.7H88.7c-0.4,5.7-0.6,11.3-0.9,17H102z M101.2,415.8v-73.3H87v73.3H101.2z
    "/>
<path id="ShadowDarker" class="shadow-35" d="M87,342.5v-72.8h14.2v72.8H87z M106.6,137H92.5l-1.2,12c0,0.1,0,0.1,0,0.2h14.1L106.6,137z
    M103.7,168.8H89.6c-0.3,4.1-0.6,8.2-0.9,12.3h14.2L103.7,168.8z M102,198.1H87.8c-0.2,4-0.3,8.1-0.4,12.1h14.2
    C101.7,205.4,102,198.1,102,198.1z M407.3,52.5l-19.2-10.9l-22.4,12.7c-1.9,1.1-4.1,1.1-6,0l-22.4-12.7l-22.4,12.7c-1.9,1-4.1,1-6,0
    l-22.4-12.7l-22.4,12.7c-1.9,1-4.1,1-6,0l-22.4-12.7l-22.4,12.7c-1.9,1.1-4.1,1.1-6,0l-22.4-12.7l-22.4,12.7c-1.9,1-4.1,1-6,0
    l-22.4-12.7l-19.2,10.9l-1.7,17.1l20.9-11.9l22.4,12.7c1.9,1.1,4.1,1.1,6,0l22.4-12.7l22.4,12.7c1.9,1.1,4.1,1.1,6,0l22.4-12.7
    L258,70.5c1.9,1,4.1,1,6,0l22.4-12.7l22.4,12.7c1.9,1,4.1,1,6,0l22.4-12.7l22.4,12.7c0.9,0.5,1.9,0.8,3,0.8c1.1,0,2.1-0.3,3-0.8
    L388,57.7l21,11.9L407.3,52.5z M101.2,418.8v-3H87v12.3l22.4-0.1C104.7,427.5,101.2,423.5,101.2,418.8z"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 22. Luxury Gold Frame ──────────────────────────────────────────────
  {
    id: 'luxury-gold-frame',
    name: 'Luxury Gold',
    category: 'premium',
    qrViewBox: { x: 20, y: 55, width: 239, height: 239 },
    textViewBox: { x: 20, y: 305, width: 239, height: 40 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="luxury-gold-frame" xmlns="http://www.w3.org/2000/svg" x="0px" y="0px" viewBox="0 0 279 360" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
</style>
<rect class="frame-color" x="0" y="0" width="279" height="360"/>
<rect class="background-color" x="6" y="6" width="267" height="348"/>
<rect class="frame-color" x="6" y="6" width="267" height="348" fill="none" stroke="#000000" stroke-width="2"/>
<rect class="frame-color" x="12" y="12" width="255" height="336" fill="none" stroke="#000000" stroke-width="1"/>
<rect class="background-color" x="20" y="55" width="239" height="239"/>
<rect class="frame-color" x="20" y="55" width="239" height="239" fill="none" stroke="#000000" stroke-width="1"/>
<path class="frame-color" d="M 12 40 Q 12 12 40 12 L 48 12 Q 30 18 20 28 Q 14 38 12 40 Z"/>
<path class="frame-color" d="M 267 40 Q 267 12 239 12 L 231 12 Q 249 18 259 28 Q 265 38 267 40 Z"/>
<path class="frame-color" d="M 12 320 Q 12 348 40 348 L 48 348 Q 30 342 20 332 Q 14 322 12 320 Z"/>
<path class="frame-color" d="M 267 320 Q 267 348 239 348 L 231 348 Q 249 342 259 332 Q 265 322 267 320 Z"/>
<circle class="frame-color" cx="22" cy="22" r="3"/>
<circle class="frame-color" cx="257" cy="22" r="3"/>
<circle class="frame-color" cx="22" cy="338" r="3"/>
<circle class="frame-color" cx="257" cy="338" r="3"/>
<rect class="frame-color" x="20" y="305" width="239" height="40"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 23. Art Deco Frame ─────────────────────────────────────────────────
  {
    id: 'art-deco-frame',
    name: 'Art Deco',
    category: 'premium',
    qrViewBox: { x: 20, y: 70, width: 239, height: 239 },
    textViewBox: { x: 20, y: 320, width: 239, height: 45 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="art-deco-frame" xmlns="http://www.w3.org/2000/svg" x="0px" y="0px" viewBox="0 0 279 380" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
</style>
<rect class="frame-color" x="0" y="0" width="279" height="380"/>
<rect class="background-color" x="8" y="8" width="263" height="364"/>
<polygon class="frame-color" points="139.5,10 70,68 139.5,68"/>
<polygon class="frame-color" points="139.5,10 95,68 139.5,68" opacity="0.6"/>
<polygon class="frame-color" points="139.5,10 120,68 139.5,68" opacity="0.4"/>
<polygon class="frame-color" points="139.5,10 209,68 139.5,68"/>
<polygon class="frame-color" points="139.5,10 184,68 139.5,68" opacity="0.6"/>
<polygon class="frame-color" points="139.5,10 159,68 139.5,68" opacity="0.4"/>
<polygon class="frame-color" points="8,10 40,10 8,42"/>
<polygon class="frame-color" points="271,10 239,10 271,42"/>
<polygon class="frame-color" points="8,316 40,316 8,288"/>
<polygon class="frame-color" points="271,316 239,316 271,288"/>
<rect class="frame-color" x="8" y="68" width="6" height="247"/>
<rect class="frame-color" x="265" y="68" width="6" height="247"/>
<rect class="background-color" x="20" y="70" width="239" height="239"/>
<rect class="frame-color" x="20" y="320" width="239" height="45"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 24. Elegant Serif Frame ────────────────────────────────────────────
  {
    id: 'elegant-serif-frame',
    name: 'Elegant Serif',
    category: 'premium',
    qrViewBox: { x: 20, y: 25, width: 239, height: 239 },
    textViewBox: { x: 20, y: 280, width: 239, height: 50 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="elegant-serif-frame" xmlns="http://www.w3.org/2000/svg" x="0px" y="0px" viewBox="0 0 279 340" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
</style>
<rect class="frame-color" x="6" y="6" width="267" height="328" fill="none" stroke="#000000" stroke-width="2"/>
<rect class="frame-color" x="12" y="12" width="255" height="316" fill="none" stroke="#000000" stroke-width="1"/>
<path class="frame-color" d="M 6 22 L 6 6 L 22 6 L 22 10 L 10 10 L 10 22 Z"/>
<path class="frame-color" d="M 273 22 L 273 6 L 257 6 L 257 10 L 269 10 L 269 22 Z"/>
<path class="frame-color" d="M 6 318 L 6 334 L 22 334 L 22 330 L 10 330 L 10 318 Z"/>
<path class="frame-color" d="M 273 318 L 273 334 L 257 334 L 257 330 L 269 330 L 269 318 Z"/>
<rect class="background-color" x="20" y="25" width="239" height="239"/>
<rect class="frame-color" x="20" y="280" width="239" height="50"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 25. Crystal Faceted Frame ──────────────────────────────────────────
  {
    id: 'crystal-faceted-frame',
    name: 'Crystal Faceted',
    category: 'premium',
    qrViewBox: { x: 22, y: 50, width: 235, height: 240 },
    textViewBox: { x: 22, y: 300, width: 235, height: 48 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="crystal-faceted-frame" xmlns="http://www.w3.org/2000/svg" x="0px" y="0px" viewBox="0 0 279 360" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
</style>
<rect class="frame-color" x="0" y="0" width="279" height="360"/>
<rect class="background-color" x="14" y="14" width="251" height="332"/>
<polygon class="frame-color" points="14,14 44,14 14,44"/>
<polygon class="frame-color" points="265,14 235,14 265,44"/>
<polygon class="frame-color" points="14,346 44,346 14,316"/>
<polygon class="frame-color" points="265,346 235,346 265,316"/>
<polygon class="frame-color" points="139.5,14 159,34 120,34"/>
<polygon class="frame-color" points="139.5,346 159,326 120,326"/>
<line x1="44" y1="14" x2="22" y2="50" stroke="#000000" stroke-width="0.7" opacity="0.4"/>
<line x1="235" y1="14" x2="257" y2="50" stroke="#000000" stroke-width="0.7" opacity="0.4"/>
<line x1="44" y1="346" x2="22" y2="310" stroke="#000000" stroke-width="0.7" opacity="0.4"/>
<line x1="235" y1="346" x2="257" y2="310" stroke="#000000" stroke-width="0.7" opacity="0.4"/>
<rect class="background-color" x="22" y="50" width="235" height="240"/>
<rect class="frame-color" x="22" y="300" width="235" height="48"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 26. Floral Wreath Frame ────────────────────────────────────────────
  {
    id: 'floral-wreath-frame',
    name: 'Floral Wreath',
    category: 'premium',
    qrViewBox: { x: 30, y: 65, width: 219, height: 239 },
    textViewBox: { x: 30, y: 320, width: 219, height: 45 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="floral-wreath-frame" xmlns="http://www.w3.org/2000/svg" x="0px" y="0px" viewBox="0 0 279 380" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
</style>
<rect class="background-color" x="0" y="0" width="279" height="380"/>
<ellipse class="frame-color" cx="139.5" cy="35" rx="10" ry="5"/>
<ellipse class="frame-color" cx="115" cy="40" rx="9" ry="4.5" transform="rotate(-30 115 40)"/>
<ellipse class="frame-color" cx="164" cy="40" rx="9" ry="4.5" transform="rotate(30 164 40)"/>
<ellipse class="frame-color" cx="92" cy="48" rx="9" ry="4.5" transform="rotate(-55 92 48)"/>
<ellipse class="frame-color" cx="187" cy="48" rx="9" ry="4.5" transform="rotate(55 187 48)"/>
<ellipse class="frame-color" cx="74" cy="60" rx="9" ry="4.5" transform="rotate(-75 74 60)"/>
<ellipse class="frame-color" cx="205" cy="60" rx="9" ry="4.5" transform="rotate(75 205 60)"/>
<circle class="frame-color" cx="139.5" cy="22" r="5"/>
<circle class="background-color" cx="139.5" cy="22" r="2"/>
<circle class="frame-color" cx="20" cy="100" r="4"/>
<circle class="frame-color" cx="20" cy="140" r="4"/>
<circle class="frame-color" cx="20" cy="180" r="4"/>
<circle class="frame-color" cx="20" cy="220" r="4"/>
<circle class="frame-color" cx="20" cy="260" r="4"/>
<circle class="frame-color" cx="259" cy="100" r="4"/>
<circle class="frame-color" cx="259" cy="140" r="4"/>
<circle class="frame-color" cx="259" cy="180" r="4"/>
<circle class="frame-color" cx="259" cy="220" r="4"/>
<circle class="frame-color" cx="259" cy="260" r="4"/>
<ellipse class="frame-color" cx="14" cy="120" rx="4" ry="2" transform="rotate(-45 14 120)"/>
<ellipse class="frame-color" cx="14" cy="200" rx="4" ry="2" transform="rotate(-45 14 200)"/>
<ellipse class="frame-color" cx="265" cy="120" rx="4" ry="2" transform="rotate(45 265 120)"/>
<ellipse class="frame-color" cx="265" cy="200" rx="4" ry="2" transform="rotate(45 265 200)"/>
<rect class="background-color" x="30" y="65" width="219" height="239"/>
<rect class="frame-color" x="30" y="320" width="219" height="45"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 27. Ribbon Banner Frame ────────────────────────────────────────────
  {
    id: 'ribbon-banner-frame',
    name: 'Ribbon Banner',
    category: 'premium',
    qrViewBox: { x: 10, y: 10, width: 259, height: 259 },
    textViewBox: { x: 20, y: 285, width: 239, height: 50 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="ribbon-banner-frame" xmlns="http://www.w3.org/2000/svg" x="0px" y="0px" viewBox="0 0 279 360" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
</style>
<rect class="frame-color" x="0" y="0" width="279" height="360"/>
<rect class="background-color" x="10" y="10" width="259" height="259"/>
<polygon class="frame-color" points="20,285 0,300 20,315"/>
<polygon class="frame-color" points="20,315 0,330 20,335" opacity="0.7"/>
<polygon class="frame-color" points="259,285 279,300 259,315"/>
<polygon class="frame-color" points="259,315 279,330 259,335" opacity="0.7"/>
<path class="frame-color" d="M 20 285 L 259 285 L 259 335 L 20 335 Z"/>
<line x1="20" y1="295" x2="259" y2="295" stroke="#FFFFFF" stroke-width="0.5" opacity="0.25"/>
<line x1="20" y1="325" x2="259" y2="325" stroke="#FFFFFF" stroke-width="0.5" opacity="0.25"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 28. Minimal Line Frame ─────────────────────────────────────────────
  {
    id: 'minimal-line-frame',
    name: 'Minimal Line',
    category: 'modern',
    qrViewBox: { x: 20, y: 15, width: 239, height: 239 },
    textViewBox: { x: 20, y: 270, width: 239, height: 45 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="minimal-line-frame" xmlns="http://www.w3.org/2000/svg" x="0px" y="0px" viewBox="0 0 279 330" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
</style>
<rect class="background-color" x="0" y="0" width="279" height="330"/>
<rect class="frame-color" x="10" y="10" width="259" height="310" fill="none" stroke="#000000" stroke-width="1"/>
<line x1="10" y1="20" x2="22" y2="20" stroke="#000000" stroke-width="2.5"/>
<line x1="20" y1="10" x2="20" y2="22" stroke="#000000" stroke-width="2.5"/>
<line x1="257" y1="20" x2="269" y2="20" stroke="#000000" stroke-width="2.5"/>
<line x1="259" y1="10" x2="259" y2="22" stroke="#000000" stroke-width="2.5"/>
<line x1="10" y1="310" x2="22" y2="310" stroke="#000000" stroke-width="2.5"/>
<line x1="20" y1="308" x2="20" y2="320" stroke="#000000" stroke-width="2.5"/>
<line x1="257" y1="310" x2="269" y2="310" stroke="#000000" stroke-width="2.5"/>
<line x1="259" y1="308" x2="259" y2="320" stroke="#000000" stroke-width="2.5"/>
<rect class="background-color" x="20" y="15" width="239" height="239"/>
<rect class="frame-color" x="40" y="280" width="199" height="25"/>
<line x1="40" y1="278" x2="239" y2="278" stroke="#000000" stroke-width="1"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 29. Bold Block Frame ───────────────────────────────────────────────
  {
    id: 'bold-block-frame',
    name: 'Bold Block',
    category: 'modern',
    qrViewBox: { x: 10, y: 55, width: 259, height: 259 },
    textViewBox: { x: 10, y: 325, width: 259, height: 30 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="bold-block-frame" xmlns="http://www.w3.org/2000/svg" x="0px" y="0px" viewBox="0 0 279 360" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
</style>
<rect class="background-color" x="0" y="0" width="279" height="360"/>
<rect class="frame-color" x="0" y="0" width="279" height="40"/>
<rect class="frame-color" x="0" y="325" width="279" height="35"/>
<rect class="frame-color" x="0" y="40" width="6" height="285"/>
<rect class="frame-color" x="273" y="40" width="6" height="285"/>
<rect class="background-color" x="10" y="55" width="259" height="259"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 30. Gradient Mesh Frame ────────────────────────────────────────────
  {
    id: 'gradient-mesh-frame',
    name: 'Gradient Mesh',
    category: 'modern',
    qrViewBox: { x: 10, y: 40, width: 259, height: 259 },
    textViewBox: { x: 10, y: 310, width: 259, height: 35 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="gradient-mesh-frame" xmlns="http://www.w3.org/2000/svg" x="0px" y="0px" viewBox="0 0 279 350" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
</style>
<rect class="background-color" x="0" y="0" width="279" height="350"/>
<circle class="frame-color" cx="0" cy="0" r="90" opacity="0.18"/>
<circle class="frame-color" cx="279" cy="0" r="90" opacity="0.18"/>
<circle class="frame-color" cx="0" cy="350" r="90" opacity="0.18"/>
<circle class="frame-color" cx="279" cy="350" r="90" opacity="0.18"/>
<circle class="frame-color" cx="139.5" cy="0" r="60" opacity="0.1"/>
<circle class="frame-color" cx="139.5" cy="350" r="60" opacity="0.1"/>
<circle class="frame-color" cx="0" cy="175" r="70" opacity="0.08"/>
<circle class="frame-color" cx="279" cy="175" r="70" opacity="0.08"/>
<rect class="background-color" x="10" y="40" width="259" height="259"/>
<rect class="frame-color" x="10" y="40" width="259" height="259" fill="none" stroke="#000000" stroke-width="1" opacity="0.3"/>
<rect class="frame-color" x="10" y="310" width="259" height="35"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 31. Glassmorphism Frame ────────────────────────────────────────────
  {
    id: 'glassmorphism-frame',
    name: 'Glassmorphism',
    category: 'modern',
    qrViewBox: { x: 20, y: 40, width: 239, height: 239 },
    textViewBox: { x: 20, y: 295, width: 239, height: 33 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="glassmorphism-frame" xmlns="http://www.w3.org/2000/svg" x="0px" y="0px" viewBox="0 0 279 350" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
</style>
<rect class="background-color" x="0" y="0" width="279" height="350"/>
<rect class="frame-color" x="16" y="22" width="251" height="312" rx="20" ry="20" opacity="0.2"/>
<rect class="frame-color" x="10" y="16" width="251" height="312" rx="20" ry="20" opacity="0.9"/>
<rect class="background-color" x="14" y="20" width="243" height="304" rx="16" ry="16" fill="none" stroke="#FFFFFF" stroke-width="1.5" opacity="0.6"/>
<rect class="background-color" x="20" y="40" width="239" height="239" rx="6" ry="6"/>
<rect class="frame-color" x="20" y="295" width="239" height="33" rx="8" ry="8" opacity="0.95"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 32. Soft Bubble Frame ──────────────────────────────────────────────
  {
    id: 'soft-bubble-frame',
    name: 'Soft Bubble',
    category: 'modern',
    qrViewBox: { x: 20, y: 55, width: 239, height: 239 },
    textViewBox: { x: 20, y: 310, width: 239, height: 42 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="soft-bubble-frame" xmlns="http://www.w3.org/2000/svg" x="0px" y="0px" viewBox="0 0 279 360" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
</style>
<rect class="frame-color" x="0" y="0" width="279" height="360" rx="60" ry="60"/>
<rect class="background-color" x="10" y="10" width="259" height="340" rx="50" ry="50"/>
<rect class="background-color" x="20" y="55" width="239" height="239" rx="20" ry="20"/>
<circle class="frame-color" cx="30" cy="30" r="8"/>
<circle class="frame-color" cx="249" cy="30" r="8"/>
<circle class="frame-color" cx="30" cy="330" r="8"/>
<circle class="frame-color" cx="249" cy="330" r="8"/>
<circle class="frame-color" cx="52" cy="36" r="4" opacity="0.6"/>
<circle class="frame-color" cx="227" cy="36" r="4" opacity="0.6"/>
<circle class="frame-color" cx="36" cy="52" r="3" opacity="0.5"/>
<circle class="frame-color" cx="243" cy="52" r="3" opacity="0.5"/>
<circle class="frame-color" cx="52" cy="324" r="4" opacity="0.6"/>
<circle class="frame-color" cx="227" cy="324" r="4" opacity="0.6"/>
<rect class="frame-color" x="20" y="310" width="239" height="42" rx="21" ry="21"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 33. Geo Triangle Frame ─────────────────────────────────────────────
  {
    id: 'geo-triangle-frame',
    name: 'Geo Triangle',
    category: 'modern',
    qrViewBox: { x: 10, y: 40, width: 259, height: 259 },
    textViewBox: { x: 10, y: 305, width: 259, height: 35 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="geo-triangle-frame" xmlns="http://www.w3.org/2000/svg" x="0px" y="0px" viewBox="0 0 279 360" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
</style>
<rect class="background-color" x="0" y="0" width="279" height="360"/>
<polygon class="frame-color" points="0,0 30,0 15,30"/>
<polygon class="frame-color" points="30,0 60,0 45,30"/>
<polygon class="frame-color" points="60,0 90,0 75,30"/>
<polygon class="frame-color" points="90,0 120,0 105,30"/>
<polygon class="frame-color" points="120,0 150,0 135,30"/>
<polygon class="frame-color" points="150,0 180,0 165,30"/>
<polygon class="frame-color" points="180,0 210,0 195,30"/>
<polygon class="frame-color" points="210,0 240,0 225,30"/>
<polygon class="frame-color" points="240,0 270,0 255,30"/>
<polygon class="frame-color" points="270,0 279,0 279,30"/>
<rect class="background-color" x="10" y="40" width="259" height="259"/>
<rect class="frame-color" x="10" y="305" width="259" height="35"/>
<polygon class="background-color" points="20,340 30,340 25,330" opacity="0.4"/>
<polygon class="background-color" points="40,340 50,340 45,330" opacity="0.4"/>
<polygon class="background-color" points="229,340 239,340 234,330" opacity="0.4"/>
<polygon class="background-color" points="249,340 259,340 254,330" opacity="0.4"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 34. Hex Tech Frame ─────────────────────────────────────────────────
  {
    id: 'hex-tech-frame',
    name: 'Hex Tech',
    category: 'modern',
    qrViewBox: { x: 25, y: 55, width: 229, height: 239 },
    textViewBox: { x: 25, y: 310, width: 229, height: 42 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="hex-tech-frame" xmlns="http://www.w3.org/2000/svg" x="0px" y="0px" viewBox="0 0 279 360" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
</style>
<rect class="background-color" x="0" y="0" width="279" height="360"/>
<path class="frame-color" d="M 22 10 L 26 3 L 34 3 L 38 10 L 34 17 L 26 17 Z"/>
<path class="frame-color" d="M 38 10 L 42 3 L 50 3 L 54 10 L 50 17 L 42 17 Z" opacity="0.55"/>
<path class="frame-color" d="M 54 10 L 58 3 L 66 3 L 70 10 L 66 17 L 58 17 Z"/>
<path class="frame-color" d="M 70 10 L 74 3 L 82 3 L 86 10 L 82 17 L 74 17 Z" opacity="0.55"/>
<path class="frame-color" d="M 86 10 L 90 3 L 98 3 L 102 10 L 98 17 L 90 17 Z"/>
<path class="frame-color" d="M 102 10 L 106 3 L 114 3 L 118 10 L 114 17 L 106 17 Z" opacity="0.55"/>
<path class="frame-color" d="M 118 10 L 122 3 L 130 3 L 134 10 L 130 17 L 122 17 Z"/>
<path class="frame-color" d="M 134 10 L 138 3 L 146 3 L 150 10 L 146 17 L 138 17 Z" opacity="0.55"/>
<path class="frame-color" d="M 150 10 L 154 3 L 162 3 L 166 10 L 162 17 L 154 17 Z"/>
<path class="frame-color" d="M 166 10 L 170 3 L 178 3 L 182 10 L 178 17 L 170 17 Z" opacity="0.55"/>
<path class="frame-color" d="M 182 10 L 186 3 L 194 3 L 198 10 L 194 17 L 186 17 Z"/>
<path class="frame-color" d="M 198 10 L 202 3 L 210 3 L 214 10 L 210 17 L 202 17 Z" opacity="0.55"/>
<path class="frame-color" d="M 214 10 L 218 3 L 226 3 L 230 10 L 226 17 L 218 17 Z"/>
<path class="frame-color" d="M 230 10 L 234 3 L 242 3 L 246 10 L 242 17 L 234 17 Z" opacity="0.55"/>
<path class="frame-color" d="M 246 10 L 250 3 L 258 3 L 258 10 L 254 17 L 250 17 Z"/>
<path class="frame-color" d="M 22 350 L 26 343 L 34 343 L 38 350 L 34 357 L 26 357 Z"/>
<path class="frame-color" d="M 38 350 L 42 343 L 50 343 L 54 350 L 50 357 L 42 357 Z" opacity="0.55"/>
<path class="frame-color" d="M 54 350 L 58 343 L 66 343 L 70 350 L 66 357 L 58 357 Z"/>
<path class="frame-color" d="M 70 350 L 74 343 L 82 343 L 86 350 L 82 357 L 74 357 Z" opacity="0.55"/>
<path class="frame-color" d="M 86 350 L 90 343 L 98 343 L 102 350 L 98 357 L 90 357 Z"/>
<path class="frame-color" d="M 102 350 L 106 343 L 114 343 L 118 350 L 114 357 L 106 357 Z" opacity="0.55"/>
<path class="frame-color" d="M 118 350 L 122 343 L 130 343 L 134 350 L 130 357 L 122 357 Z"/>
<path class="frame-color" d="M 134 350 L 138 343 L 146 343 L 150 350 L 146 357 L 138 357 Z" opacity="0.55"/>
<path class="frame-color" d="M 150 350 L 154 343 L 162 343 L 166 350 L 162 357 L 154 357 Z"/>
<path class="frame-color" d="M 166 350 L 170 343 L 178 343 L 182 350 L 178 357 L 170 357 Z" opacity="0.55"/>
<path class="frame-color" d="M 182 350 L 186 343 L 194 343 L 198 350 L 194 357 L 186 357 Z"/>
<path class="frame-color" d="M 198 350 L 202 343 L 210 343 L 214 350 L 210 357 L 202 357 Z" opacity="0.55"/>
<path class="frame-color" d="M 214 350 L 218 343 L 226 343 L 230 350 L 226 357 L 218 357 Z"/>
<path class="frame-color" d="M 230 350 L 234 343 L 242 343 L 246 350 L 242 357 L 234 357 Z" opacity="0.55"/>
<path class="frame-color" d="M 246 350 L 250 343 L 258 343 L 258 350 L 254 357 L 250 357 Z"/>
<rect class="background-color" x="25" y="55" width="229" height="239"/>
<rect class="frame-color" x="25" y="310" width="229" height="42"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 35. Circuit Board Frame ────────────────────────────────────────────
  {
    id: 'circuit-board-frame',
    name: 'Circuit Board',
    category: 'modern',
    qrViewBox: { x: 20, y: 40, width: 239, height: 239 },
    textViewBox: { x: 20, y: 295, width: 239, height: 55 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="circuit-board-frame" xmlns="http://www.w3.org/2000/svg" x="0px" y="0px" viewBox="0 0 279 360" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
</style>
<rect class="background-color" x="0" y="0" width="279" height="360"/>
<path class="frame-color" d="M 6 6 L 20 6 L 20 14 L 36 14 L 36 6 L 60 6 L 60 20 L 50 20" fill="none" stroke="#000000" stroke-width="2"/>
<path class="frame-color" d="M 273 6 L 259 6 L 259 14 L 243 14 L 243 6 L 219 6 L 219 20 L 229 20" fill="none" stroke="#000000" stroke-width="2"/>
<path class="frame-color" d="M 6 354 L 20 354 L 20 346 L 36 346 L 36 354 L 60 354 L 60 340 L 50 340" fill="none" stroke="#000000" stroke-width="2"/>
<path class="frame-color" d="M 273 354 L 259 354 L 259 346 L 243 346 L 243 354 L 219 354 L 219 340 L 229 340" fill="none" stroke="#000000" stroke-width="2"/>
<path class="frame-color" d="M 6 6 L 6 20 L 14 20 L 14 36 L 6 36 L 6 60 L 20 60 L 20 50" fill="none" stroke="#000000" stroke-width="2"/>
<path class="frame-color" d="M 6 354 L 6 340 L 14 340 L 14 324 L 6 324 L 6 300 L 20 300 L 20 310" fill="none" stroke="#000000" stroke-width="2"/>
<path class="frame-color" d="M 273 6 L 273 20 L 265 20 L 265 36 L 273 36 L 273 60 L 259 60 L 259 50" fill="none" stroke="#000000" stroke-width="2"/>
<path class="frame-color" d="M 273 354 L 273 340 L 265 340 L 265 324 L 273 324 L 273 300 L 259 300 L 259 310" fill="none" stroke="#000000" stroke-width="2"/>
<circle class="frame-color" cx="20" cy="6" r="3"/>
<circle class="frame-color" cx="60" cy="6" r="3"/>
<circle class="frame-color" cx="259" cy="6" r="3"/>
<circle class="frame-color" cx="219" cy="6" r="3"/>
<circle class="frame-color" cx="20" cy="354" r="3"/>
<circle class="frame-color" cx="60" cy="354" r="3"/>
<circle class="frame-color" cx="259" cy="354" r="3"/>
<circle class="frame-color" cx="219" cy="354" r="3"/>
<circle class="frame-color" cx="6" cy="20" r="3"/>
<circle class="frame-color" cx="6" cy="60" r="3"/>
<circle class="frame-color" cx="6" cy="340" r="3"/>
<circle class="frame-color" cx="6" cy="300" r="3"/>
<circle class="frame-color" cx="273" cy="20" r="3"/>
<circle class="frame-color" cx="273" cy="60" r="3"/>
<circle class="frame-color" cx="273" cy="340" r="3"/>
<circle class="frame-color" cx="273" cy="300" r="3"/>
<rect class="background-color" x="20" y="40" width="239" height="239"/>
<rect class="frame-color" x="20" y="295" width="239" height="55"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 36. Tech Corner Frame ──────────────────────────────────────────────
  {
    id: 'tech-corner-frame',
    name: 'Tech Corner',
    category: 'modern',
    qrViewBox: { x: 30, y: 30, width: 219, height: 239 },
    textViewBox: { x: 30, y: 285, width: 219, height: 45 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="tech-corner-frame" xmlns="http://www.w3.org/2000/svg" x="0px" y="0px" viewBox="0 0 279 340" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
</style>
<rect class="background-color" x="0" y="0" width="279" height="340"/>
<path class="frame-color" d="M 10 10 L 50 10 L 50 16 L 16 16 L 16 50 L 10 50 Z"/>
<path class="frame-color" d="M 269 10 L 229 10 L 229 16 L 263 16 L 263 50 L 269 50 Z"/>
<path class="frame-color" d="M 10 330 L 50 330 L 50 324 L 16 324 L 16 290 L 10 290 Z"/>
<path class="frame-color" d="M 269 330 L 229 330 L 229 324 L 263 324 L 263 290 L 269 290 Z"/>
<polygon class="frame-color" points="30,5 35,15 25,15"/>
<polygon class="frame-color" points="249,5 254,15 244,15"/>
<polygon class="frame-color" points="30,335 35,325 25,325"/>
<polygon class="frame-color" points="249,335 254,325 244,325"/>
<rect class="background-color" x="30" y="30" width="219" height="239"/>
<rect class="frame-color" x="30" y="285" width="219" height="45"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 37. Industrial Frame ───────────────────────────────────────────────
  {
    id: 'industrial-frame',
    name: 'Industrial',
    category: 'professional',
    qrViewBox: { x: 30, y: 55, width: 219, height: 239 },
    textViewBox: { x: 30, y: 310, width: 219, height: 42 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="industrial-frame" xmlns="http://www.w3.org/2000/svg" x="0px" y="0px" viewBox="0 0 279 360" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
</style>
<rect class="background-color" x="0" y="0" width="279" height="360"/>
<rect class="frame-color" x="10" y="10" width="259" height="340" fill="none" stroke="#000000" stroke-width="14"/>
<rect class="frame-color" x="10" y="10" width="259" height="340" fill="none" stroke="#000000" stroke-width="2"/>
<circle class="frame-color" cx="20" cy="20" r="6"/>
<circle class="frame-color" cx="259" cy="20" r="6"/>
<circle class="frame-color" cx="20" cy="340" r="6"/>
<circle class="frame-color" cx="259" cy="340" r="6"/>
<circle class="frame-color" cx="139.5" cy="20" r="6"/>
<circle class="frame-color" cx="139.5" cy="340" r="6"/>
<circle class="frame-color" cx="20" cy="180" r="6"/>
<circle class="frame-color" cx="259" cy="180" r="6"/>
<circle class="background-color" cx="20" cy="20" r="2.5"/>
<circle class="background-color" cx="259" cy="20" r="2.5"/>
<circle class="background-color" cx="20" cy="340" r="2.5"/>
<circle class="background-color" cx="259" cy="340" r="2.5"/>
<circle class="background-color" cx="139.5" cy="20" r="2.5"/>
<circle class="background-color" cx="139.5" cy="340" r="2.5"/>
<circle class="background-color" cx="20" cy="180" r="2.5"/>
<circle class="background-color" cx="259" cy="180" r="2.5"/>
<rect class="background-color" x="30" y="55" width="219" height="239"/>
<rect class="frame-color" x="30" y="310" width="219" height="42"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 38. Diamond Plate Frame ────────────────────────────────────────────
  {
    id: 'diamond-plate-frame',
    name: 'Diamond Plate',
    category: 'professional',
    qrViewBox: { x: 25, y: 55, width: 229, height: 239 },
    textViewBox: { x: 25, y: 310, width: 229, height: 42 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="diamond-plate-frame" xmlns="http://www.w3.org/2000/svg" x="0px" y="0px" viewBox="0 0 279 360" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
</style>
<rect class="frame-color" x="0" y="0" width="279" height="360"/>
<rect class="background-color" x="14" y="14" width="251" height="332"/>
<polygon class="frame-color" points="20,20 28,20 24,24"/>
<polygon class="frame-color" points="20,28 28,28 24,32"/>
<polygon class="frame-color" points="20,36 28,36 24,40"/>
<polygon class="frame-color" points="28,20 36,20 32,24"/>
<polygon class="frame-color" points="28,28 36,28 32,32"/>
<polygon class="frame-color" points="28,36 36,36 32,40"/>
<polygon class="frame-color" points="36,20 44,20 40,24"/>
<polygon class="frame-color" points="36,28 44,28 40,32"/>
<polygon class="frame-color" points="20,44 28,44 24,48"/>
<polygon class="frame-color" points="28,44 36,44 32,48"/>
<polygon class="frame-color" points="36,44 44,44 40,48"/>
<polygon class="frame-color" points="20,52 28,52 24,56"/>
<polygon class="frame-color" points="28,52 36,52 32,56"/>
<polygon class="frame-color" points="243,20 251,20 247,24"/>
<polygon class="frame-color" points="243,28 251,28 247,32"/>
<polygon class="frame-color" points="243,36 251,36 247,40"/>
<polygon class="frame-color" points="251,20 259,20 255,24"/>
<polygon class="frame-color" points="251,28 259,28 255,32"/>
<polygon class="frame-color" points="251,36 259,36 255,40"/>
<polygon class="frame-color" points="235,20 243,20 239,24"/>
<polygon class="frame-color" points="235,28 243,28 239,32"/>
<polygon class="frame-color" points="235,36 243,36 239,40"/>
<polygon class="frame-color" points="243,44 251,44 247,48"/>
<polygon class="frame-color" points="251,44 259,44 255,48"/>
<polygon class="frame-color" points="235,44 243,44 239,48"/>
<polygon class="frame-color" points="243,52 251,52 247,56"/>
<polygon class="frame-color" points="251,52 259,52 255,56"/>
<polygon class="frame-color" points="20,304 28,304 24,308"/>
<polygon class="frame-color" points="20,312 28,312 24,316"/>
<polygon class="frame-color" points="20,320 28,320 24,324"/>
<polygon class="frame-color" points="28,304 36,304 32,308"/>
<polygon class="frame-color" points="28,312 36,312 32,316"/>
<polygon class="frame-color" points="28,320 36,320 32,324"/>
<polygon class="frame-color" points="243,304 251,304 247,308"/>
<polygon class="frame-color" points="243,312 251,312 247,316"/>
<polygon class="frame-color" points="243,320 251,320 247,324"/>
<polygon class="frame-color" points="251,304 259,304 255,308"/>
<polygon class="frame-color" points="251,312 259,312 255,316"/>
<polygon class="frame-color" points="251,320 259,320 255,324"/>
<rect class="background-color" x="25" y="55" width="229" height="239"/>
<rect class="frame-color" x="25" y="310" width="229" height="42"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 39. Dot Matrix Frame ───────────────────────────────────────────────
  {
    id: 'dot-matrix-frame',
    name: 'Dot Matrix',
    category: 'professional',
    qrViewBox: { x: 25, y: 25, width: 229, height: 239 },
    textViewBox: { x: 25, y: 280, width: 229, height: 50 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="dot-matrix-frame" xmlns="http://www.w3.org/2000/svg" x="0px" y="0px" viewBox="0 0 279 340" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
</style>
<rect class="background-color" x="0" y="0" width="279" height="340"/>
<circle class="frame-color" cx="10" cy="10" r="3"/>
<circle class="frame-color" cx="30" cy="10" r="3"/>
<circle class="frame-color" cx="50" cy="10" r="3"/>
<circle class="frame-color" cx="70" cy="10" r="3"/>
<circle class="frame-color" cx="90" cy="10" r="3"/>
<circle class="frame-color" cx="110" cy="10" r="3"/>
<circle class="frame-color" cx="130" cy="10" r="3"/>
<circle class="frame-color" cx="150" cy="10" r="3"/>
<circle class="frame-color" cx="170" cy="10" r="3"/>
<circle class="frame-color" cx="190" cy="10" r="3"/>
<circle class="frame-color" cx="210" cy="10" r="3"/>
<circle class="frame-color" cx="230" cy="10" r="3"/>
<circle class="frame-color" cx="250" cy="10" r="3"/>
<circle class="frame-color" cx="269" cy="10" r="3"/>
<circle class="frame-color" cx="10" cy="330" r="3"/>
<circle class="frame-color" cx="30" cy="330" r="3"/>
<circle class="frame-color" cx="50" cy="330" r="3"/>
<circle class="frame-color" cx="70" cy="330" r="3"/>
<circle class="frame-color" cx="90" cy="330" r="3"/>
<circle class="frame-color" cx="110" cy="330" r="3"/>
<circle class="frame-color" cx="130" cy="330" r="3"/>
<circle class="frame-color" cx="150" cy="330" r="3"/>
<circle class="frame-color" cx="170" cy="330" r="3"/>
<circle class="frame-color" cx="190" cy="330" r="3"/>
<circle class="frame-color" cx="210" cy="330" r="3"/>
<circle class="frame-color" cx="230" cy="330" r="3"/>
<circle class="frame-color" cx="250" cy="330" r="3"/>
<circle class="frame-color" cx="269" cy="330" r="3"/>
<circle class="frame-color" cx="10" cy="30" r="3"/>
<circle class="frame-color" cx="10" cy="50" r="3"/>
<circle class="frame-color" cx="10" cy="70" r="3"/>
<circle class="frame-color" cx="10" cy="90" r="3"/>
<circle class="frame-color" cx="10" cy="110" r="3"/>
<circle class="frame-color" cx="10" cy="130" r="3"/>
<circle class="frame-color" cx="10" cy="150" r="3"/>
<circle class="frame-color" cx="10" cy="170" r="3"/>
<circle class="frame-color" cx="10" cy="190" r="3"/>
<circle class="frame-color" cx="10" cy="210" r="3"/>
<circle class="frame-color" cx="10" cy="230" r="3"/>
<circle class="frame-color" cx="10" cy="250" r="3"/>
<circle class="frame-color" cx="10" cy="270" r="3"/>
<circle class="frame-color" cx="10" cy="290" r="3"/>
<circle class="frame-color" cx="10" cy="310" r="3"/>
<circle class="frame-color" cx="269" cy="30" r="3"/>
<circle class="frame-color" cx="269" cy="50" r="3"/>
<circle class="frame-color" cx="269" cy="70" r="3"/>
<circle class="frame-color" cx="269" cy="90" r="3"/>
<circle class="frame-color" cx="269" cy="110" r="3"/>
<circle class="frame-color" cx="269" cy="130" r="3"/>
<circle class="frame-color" cx="269" cy="150" r="3"/>
<circle class="frame-color" cx="269" cy="170" r="3"/>
<circle class="frame-color" cx="269" cy="190" r="3"/>
<circle class="frame-color" cx="269" cy="210" r="3"/>
<circle class="frame-color" cx="269" cy="230" r="3"/>
<circle class="frame-color" cx="269" cy="250" r="3"/>
<circle class="frame-color" cx="269" cy="270" r="3"/>
<circle class="frame-color" cx="269" cy="290" r="3"/>
<circle class="frame-color" cx="269" cy="310" r="3"/>
<rect class="background-color" x="25" y="25" width="229" height="239"/>
<rect class="frame-color" x="25" y="280" width="229" height="50"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 40. Watercolor Frame ───────────────────────────────────────────────
  {
    id: 'watercolor-frame',
    name: 'Watercolor',
    category: 'themed',
    qrViewBox: { x: 30, y: 55, width: 219, height: 239 },
    textViewBox: { x: 30, y: 310, width: 219, height: 42 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="watercolor-frame" xmlns="http://www.w3.org/2000/svg" x="0px" y="0px" viewBox="0 0 279 360" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
</style>
<rect class="background-color" x="0" y="0" width="279" height="360"/>
<path class="frame-color" d="M 0 0 Q 20 5 35 18 Q 55 28 48 45 Q 38 60 18 55 Q 0 50 0 30 Z" opacity="0.85"/>
<path class="frame-color" d="M 279 0 Q 259 5 244 18 Q 224 28 231 45 Q 241 60 261 55 Q 279 50 279 30 Z" opacity="0.85"/>
<path class="frame-color" d="M 0 360 Q 20 355 35 342 Q 55 332 48 315 Q 38 300 18 305 Q 0 310 0 330 Z" opacity="0.85"/>
<path class="frame-color" d="M 279 360 Q 259 355 244 342 Q 224 332 231 315 Q 241 300 261 305 Q 279 310 279 330 Z" opacity="0.85"/>
<circle class="frame-color" cx="40" cy="40" r="6" opacity="0.5"/>
<circle class="frame-color" cx="55" cy="25" r="4" opacity="0.4"/>
<circle class="frame-color" cx="239" cy="40" r="6" opacity="0.5"/>
<circle class="frame-color" cx="224" cy="25" r="4" opacity="0.4"/>
<circle class="frame-color" cx="40" cy="320" r="6" opacity="0.5"/>
<circle class="frame-color" cx="55" cy="335" r="4" opacity="0.4"/>
<circle class="frame-color" cx="239" cy="320" r="6" opacity="0.5"/>
<circle class="frame-color" cx="224" cy="335" r="4" opacity="0.4"/>
<rect class="background-color" x="30" y="55" width="219" height="239"/>
<rect class="frame-color" x="30" y="310" width="219" height="42"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 41. Brush Stroke Frame ─────────────────────────────────────────────
  {
    id: 'brush-stroke-frame',
    name: 'Brush Stroke',
    category: 'themed',
    qrViewBox: { x: 10, y: 55, width: 259, height: 239 },
    textViewBox: { x: 10, y: 305, width: 259, height: 50 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="brush-stroke-frame" xmlns="http://www.w3.org/2000/svg" x="0px" y="0px" viewBox="0 0 279 360" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
</style>
<rect class="background-color" x="0" y="0" width="279" height="360"/>
<path class="frame-color" d="M 5 8 Q 50 2 100 6 Q 150 12 200 4 Q 250 0 274 8 Q 278 14 270 18 Q 200 22 130 18 Q 60 14 8 22 Q 2 14 5 8 Z"/>
<path class="frame-color" d="M 5 352 Q 50 358 100 354 Q 150 348 200 356 Q 250 360 274 352 Q 278 346 270 342 Q 200 338 130 342 Q 60 346 8 338 Q 2 346 5 352 Z"/>
<path class="frame-color" d="M 8 30 Q 12 60 8 90 Q 4 120 8 150 Q 12 180 8 210 Q 4 240 8 270 Q 12 300 8 330 L 14 330 Q 18 300 14 270 Q 10 240 14 210 Q 18 180 14 150 Q 10 120 14 90 Q 18 60 14 30 Z" opacity="0.6"/>
<path class="frame-color" d="M 271 30 Q 267 60 271 90 Q 275 120 271 150 Q 267 180 271 210 Q 275 240 271 270 Q 267 300 271 330 L 265 330 Q 261 300 265 270 Q 269 240 265 210 Q 261 180 265 150 Q 269 120 265 90 Q 261 60 265 30 Z" opacity="0.6"/>
<rect class="background-color" x="20" y="55" width="239" height="239"/>
<rect class="frame-color" x="20" y="305" width="239" height="50"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 42. Origami Frame ──────────────────────────────────────────────────
  {
    id: 'origami-frame',
    name: 'Origami',
    category: 'themed',
    qrViewBox: { x: 30, y: 55, width: 219, height: 239 },
    textViewBox: { x: 30, y: 310, width: 219, height: 42 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="origami-frame" xmlns="http://www.w3.org/2000/svg" x="0px" y="0px" viewBox="0 0 279 360" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
</style>
<rect class="background-color" x="0" y="0" width="279" height="360"/>
<polygon class="frame-color" points="10,10 60,10 35,50"/>
<polygon class="frame-color" points="10,10 35,50 10,50" opacity="0.6"/>
<line x1="10" y1="10" x2="35" y2="50" stroke="#FFFFFF" stroke-width="0.6" opacity="0.4"/>
<polygon class="frame-color" points="269,10 219,10 244,50"/>
<polygon class="frame-color" points="269,10 244,50 269,50" opacity="0.6"/>
<line x1="269" y1="10" x2="244" y2="50" stroke="#FFFFFF" stroke-width="0.6" opacity="0.4"/>
<polygon class="frame-color" points="10,350 60,350 35,310"/>
<polygon class="frame-color" points="10,350 35,310 10,310" opacity="0.6"/>
<line x1="10" y1="350" x2="35" y2="310" stroke="#FFFFFF" stroke-width="0.6" opacity="0.4"/>
<polygon class="frame-color" points="269,350 219,350 244,310"/>
<polygon class="frame-color" points="269,350 244,310 269,310" opacity="0.6"/>
<line x1="269" y1="350" x2="244" y2="310" stroke="#FFFFFF" stroke-width="0.6" opacity="0.4"/>
<rect class="background-color" x="30" y="55" width="219" height="239"/>
<rect class="frame-color" x="30" y="310" width="219" height="42"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 43. Retro Wave Frame ───────────────────────────────────────────────
  {
    id: 'retro-wave-frame',
    name: 'Retro Wave',
    category: 'themed',
    qrViewBox: { x: 20, y: 80, width: 239, height: 239 },
    textViewBox: { x: 20, y: 335, width: 239, height: 40 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="retro-wave-frame" xmlns="http://www.w3.org/2000/svg" x="0px" y="0px" viewBox="0 0 279 380" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
</style>
<rect class="background-color" x="0" y="0" width="279" height="380"/>
<path class="frame-color" d="M 40 60 A 99.5 60 0 0 1 239 60 L 239 70 L 40 70 Z"/>
<line x1="40" y1="70" x2="239" y2="70" stroke="#000000" stroke-width="3"/>
<line x1="0" y1="80" x2="279" y2="80" stroke="#000000" stroke-width="1"/>
<line x1="0" y1="85" x2="279" y2="85" stroke="#000000" stroke-width="0.8"/>
<polygon class="frame-color" points="0,380 50,80 60,80 10,380"/>
<polygon class="frame-color" points="20,380 70,80 80,80 30,380" opacity="0.6"/>
<polygon class="frame-color" points="279,380 229,80 219,80 269,380"/>
<polygon class="frame-color" points="259,380 209,80 199,80 249,380" opacity="0.6"/>
<rect class="background-color" x="20" y="80" width="239" height="239"/>
<rect class="frame-color" x="20" y="335" width="239" height="40"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 44. Cosmic Frame ───────────────────────────────────────────────────
  {
    id: 'cosmic-frame',
    name: 'Cosmic',
    category: 'themed',
    qrViewBox: { x: 30, y: 55, width: 219, height: 239 },
    textViewBox: { x: 30, y: 310, width: 219, height: 42 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="cosmic-frame" xmlns="http://www.w3.org/2000/svg" x="0px" y="0px" viewBox="0 0 279 360" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
</style>
<rect class="frame-color" x="0" y="0" width="279" height="360"/>
<rect class="background-color" x="14" y="14" width="251" height="332"/>
<path class="frame-color" d="M 35 25 Q 25 35 35 45 Q 45 35 35 25 Z"/>
<path class="frame-color" d="M 244 25 Q 234 35 244 45 Q 254 35 244 25 Z"/>
<path class="frame-color" d="M 35 320 Q 25 330 35 340 Q 45 330 35 320 Z"/>
<path class="frame-color" d="M 244 320 Q 234 330 244 340 Q 254 330 244 320 Z"/>
<path class="frame-color" d="M 80 22 L 82 28 L 88 30 L 82 32 L 80 38 L 78 32 L 72 30 L 78 28 Z"/>
<path class="frame-color" d="M 199 22 L 201 28 L 207 30 L 201 32 L 199 38 L 197 32 L 191 30 L 197 28 Z"/>
<path class="frame-color" d="M 80 340 L 82 334 L 88 332 L 82 330 L 80 324 L 78 330 L 72 332 L 78 334 Z"/>
<path class="frame-color" d="M 199 340 L 201 334 L 207 332 L 201 330 L 199 324 L 197 330 L 191 332 L 197 334 Z"/>
<circle class="frame-color" cx="139.5" cy="22" r="2"/>
<circle class="frame-color" cx="60" cy="80" r="1.5"/>
<circle class="frame-color" cx="219" cy="80" r="1.5"/>
<circle class="frame-color" cx="60" cy="280" r="1.5"/>
<circle class="frame-color" cx="219" cy="280" r="1.5"/>
<path class="frame-color" d="M 25 175 A 12 12 0 1 1 25 176 Z"/>
<circle class="background-color" cx="32" cy="170" r="9"/>
<rect class="background-color" x="30" y="55" width="219" height="239"/>
<rect class="frame-color" x="30" y="310" width="219" height="42"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 45. Neon Sign Frame ────────────────────────────────────────────────
  {
    id: 'neon-sign-frame',
    name: 'Neon Sign',
    category: 'themed',
    qrViewBox: { x: 10, y: 40, width: 259, height: 239 },
    textViewBox: { x: 10, y: 295, width: 259, height: 55 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="neon-sign-frame" xmlns="http://www.w3.org/2000/svg" x="0px" y="0px" viewBox="0 0 279 360" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
</style>
<rect class="background-color" x="0" y="0" width="279" height="360"/>
<rect class="frame-color" x="6" y="6" width="267" height="348" rx="14" ry="14" fill="none" stroke="#000000" stroke-width="6"/>
<rect class="frame-color" x="14" y="14" width="251" height="332" rx="10" ry="10" fill="none" stroke="#000000" stroke-width="2" opacity="0.5"/>
<rect class="frame-color" x="10" y="20" width="6" height="6" rx="3" ry="3"/>
<rect class="frame-color" x="263" y="20" width="6" height="6" rx="3" ry="3"/>
<rect class="frame-color" x="10" y="334" width="6" height="6" rx="3" ry="3"/>
<rect class="frame-color" x="263" y="334" width="6" height="6" rx="3" ry="3"/>
<rect class="background-color" x="10" y="40" width="259" height="239"/>
<rect class="frame-color" x="10" y="295" width="259" height="55" rx="8" ry="8"/>
<line x1="20" y1="285" x2="259" y2="285" stroke="#000000" stroke-width="2" opacity="0.5"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 46. Vintage Stamp Frame ────────────────────────────────────────────
  {
    id: 'vintage-stamp-frame',
    name: 'Vintage Stamp',
    category: 'themed',
    qrViewBox: { x: 20, y: 55, width: 239, height: 239 },
    textViewBox: { x: 20, y: 310, width: 239, height: 42 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="vintage-stamp-frame" xmlns="http://www.w3.org/2000/svg" x="0px" y="0px" viewBox="0 0 279 360" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
</style>
<rect class="background-color" x="0" y="0" width="279" height="360"/>
<path class="frame-color" d="M 10 10 L 20 5 L 30 10 L 40 5 L 50 10 L 60 5 L 70 10 L 80 5 L 90 10 L 100 5 L 110 10 L 120 5 L 130 10 L 140 5 L 150 10 L 160 5 L 170 10 L 180 5 L 190 10 L 200 5 L 210 10 L 220 5 L 230 10 L 240 5 L 250 10 L 260 5 L 269 10 L 269 20 L 274 30 L 269 40 L 274 50 L 269 60 L 274 70 L 269 80 L 274 90 L 269 100 L 274 110 L 269 120 L 274 130 L 269 140 L 274 150 L 269 160 L 274 170 L 269 180 L 274 190 L 269 200 L 274 210 L 269 220 L 274 230 L 269 240 L 274 250 L 269 260 L 274 270 L 269 280 L 274 290 L 269 300 L 274 310 L 269 320 L 274 330 L 269 340 L 274 350 L 269 350 L 260 355 L 250 350 L 240 355 L 230 350 L 220 355 L 210 350 L 200 355 L 190 350 L 180 355 L 170 350 L 160 355 L 150 350 L 140 355 L 130 350 L 120 355 L 110 350 L 100 355 L 90 350 L 80 355 L 70 350 L 60 355 L 50 350 L 40 355 L 30 350 L 20 355 L 10 350 L 10 340 L 5 330 L 10 320 L 5 310 L 10 300 L 5 290 L 10 280 L 5 270 L 10 260 L 5 250 L 10 240 L 5 230 L 10 220 L 5 210 L 10 200 L 5 190 L 10 180 L 5 170 L 10 160 L 5 150 L 10 140 L 5 130 L 10 120 L 5 110 L 10 100 L 5 90 L 10 80 L 5 70 L 10 60 L 5 50 L 10 40 L 5 30 L 10 20 Z"/>
<rect class="background-color" x="20" y="20" width="239" height="320"/>
<rect class="frame-color" x="20" y="20" width="239" height="320" fill="none" stroke="#000000" stroke-width="1.5"/>
<rect class="frame-color" x="26" y="26" width="227" height="308" fill="none" stroke="#000000" stroke-width="0.8" opacity="0.6"/>
<rect class="background-color" x="20" y="55" width="239" height="239"/>
<rect class="frame-color" x="20" y="310" width="239" height="42"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 47. Polaroid Frame ─────────────────────────────────────────────────
  {
    id: 'polaroid-frame',
    name: 'Polaroid',
    category: 'themed',
    qrViewBox: { x: 30, y: 25, width: 219, height: 219 },
    textViewBox: { x: 25, y: 260, width: 229, height: 65 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="polaroid-frame" xmlns="http://www.w3.org/2000/svg" x="0px" y="0px" viewBox="0 0 279 340" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
</style>
<rect class="background-color" x="0" y="0" width="279" height="340"/>
<rect class="frame-color" x="18" y="14" width="247" height="312" opacity="0.2"/>
<rect class="frame-color" x="14" y="10" width="247" height="312"/>
<rect class="background-color" x="22" y="18" width="231" height="225"/>
<rect class="background-color" x="30" y="25" width="219" height="219"/>
<rect class="frame-color" x="14" y="252" width="247" height="70"/>
<line x1="30" y1="244" x2="249" y2="244" stroke="#000000" stroke-width="0.5" opacity="0.3"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 48. Stamp Circle Frame (textPath) ──────────────────────────────────
  {
    id: 'stamp-circle-frame',
    name: 'Stamp Circle',
    category: 'themed',
    qrViewBox: { x: 49.5, y: 90, width: 180, height: 180 },
    textViewBox: { x: 0, y: 0, width: 279, height: 340 },
    textPath: 'M 50,180 A 130,130 0 0,1 229,180',
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="stamp-circle-frame" xmlns="http://www.w3.org/2000/svg" x="0px" y="0px" viewBox="0 0 279 340" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
</style>
<rect class="background-color" x="0" y="0" width="279" height="340"/>
<path class="frame-color" d="M 139.5 50 L 144.5 40 L 134.5 40 Z M 165 53 L 173 44 L 165 39 Z M 188 62 L 198 55 L 191 47 Z M 207 78 L 218 73 L 213 64 Z M 221 99 L 233 97 L 230 87 Z M 229 122 L 241 124 L 240 113 Z M 229 148 L 241 150 L 240 161 Z M 221 171 L 233 173 L 230 184 Z M 207 192 L 218 197 L 213 206 Z M 188 208 L 198 215 L 191 223 Z M 165 217 L 173 226 L 165 221 Z M 139.5 220 L 144.5 230 L 134.5 230 Z M 114 217 L 106 226 L 114 221 Z M 91 208 L 81 215 L 88 223 Z M 72 192 L 61 197 L 66 206 Z M 58 171 L 46 173 L 49 184 Z M 50 148 L 38 150 L 39 161 Z M 50 122 L 38 124 L 39 113 Z M 58 99 L 46 97 L 49 87 Z M 72 78 L 61 73 L 66 64 Z M 91 62 L 81 55 L 88 47 Z M 114 53 L 106 44 L 114 39 Z"/>
<circle class="frame-color" cx="139.5" cy="180" r="130"/>
<circle class="background-color" cx="139.5" cy="180" r="116"/>
<circle class="frame-color" cx="139.5" cy="180" r="116" fill="none" stroke="#000000" stroke-width="1.5"/>
<circle class="frame-color" cx="139.5" cy="180" r="110" fill="none" stroke="#000000" stroke-width="0.5" opacity="0.5"/>
<rect class="background-color" x="49.5" y="90" width="180" height="180"/>
<circle class="frame-color" cx="139.5" cy="280" r="6"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 49. Wave Ocean Frame ───────────────────────────────────────────────
  {
    id: 'wave-ocean-frame',
    name: 'Wave Ocean',
    category: 'themed',
    qrViewBox: { x: 10, y: 55, width: 259, height: 239 },
    textViewBox: { x: 10, y: 305, width: 259, height: 50 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="wave-ocean-frame" xmlns="http://www.w3.org/2000/svg" x="0px" y="0px" viewBox="0 0 279 360" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
</style>
<rect class="background-color" x="0" y="0" width="279" height="360"/>
<path class="frame-color" d="M 0 10 Q 20 0 40 10 Q 60 20 80 10 Q 100 0 120 10 Q 140 20 160 10 Q 180 0 200 10 Q 220 20 240 10 Q 260 0 279 10 L 279 50 L 0 50 Z"/>
<path class="frame-color" d="M 0 20 Q 20 30 40 20 Q 60 10 80 20 Q 100 30 120 20 Q 140 10 160 20 Q 180 30 200 20 Q 220 10 240 20 Q 260 30 279 20" fill="none" stroke="#000000" stroke-width="0.8" opacity="0.5"/>
<path class="frame-color" d="M 0 310 Q 20 300 40 310 Q 60 320 80 310 Q 100 300 120 310 Q 140 320 160 310 Q 180 300 200 310 Q 220 320 240 310 Q 260 300 279 310 L 279 360 L 0 360 Z"/>
<path class="frame-color" d="M 0 355 L 279 355 L 279 360 L 0 360 Z"/>
<rect class="background-color" x="10" y="55" width="259" height="239"/>
<rect class="frame-color" x="10" y="305" width="259" height="50"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 50. Chevron Frame ──────────────────────────────────────────────────
  {
    id: 'chevron-frame',
    name: 'Chevron',
    category: 'themed',
    qrViewBox: { x: 10, y: 55, width: 259, height: 239 },
    textViewBox: { x: 10, y: 310, width: 259, height: 42 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="chevron-frame" xmlns="http://www.w3.org/2000/svg" x="0px" y="0px" viewBox="0 0 279 360" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
</style>
<rect class="background-color" x="0" y="0" width="279" height="360"/>
<polygon class="frame-color" points="0,0 30,0 45,15 30,30 0,30"/>
<polygon class="frame-color" points="60,0 90,0 105,15 90,30 60,30 75,15" opacity="0.6"/>
<polygon class="frame-color" points="120,0 150,0 165,15 150,30 120,30 135,15"/>
<polygon class="frame-color" points="180,0 210,0 225,15 210,30 180,30 195,15" opacity="0.6"/>
<polygon class="frame-color" points="240,0 279,0 279,30 240,30 255,15"/>
<polygon class="frame-color" points="0,330 30,330 45,345 30,360 0,360"/>
<polygon class="frame-color" points="60,330 90,330 105,345 90,360 60,360 75,345" opacity="0.6"/>
<polygon class="frame-color" points="120,330 150,330 165,345 150,360 120,360 135,345"/>
<polygon class="frame-color" points="180,330 210,330 225,345 210,360 180,360 195,345" opacity="0.6"/>
<polygon class="frame-color" points="240,330 279,330 279,360 240,360 255,345"/>
<rect class="background-color" x="10" y="55" width="259" height="239"/>
<rect class="frame-color" x="10" y="310" width="259" height="42"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 51. Brutalist Frame ────────────────────────────────────────────────
  {
    id: 'brutalist-frame',
    name: 'Brutalist',
    category: 'modern',
    qrViewBox: { x: 30, y: 40, width: 219, height: 239 },
    textViewBox: { x: 30, y: 295, width: 219, height: 55 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="brutalist-frame" xmlns="http://www.w3.org/2000/svg" x="0px" y="0px" viewBox="0 0 279 360" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
</style>
<rect class="background-color" x="0" y="0" width="279" height="360"/>
<rect class="frame-color" x="0" y="0" width="220" height="30"/>
<rect class="frame-color" x="240" y="0" width="39" height="20"/>
<rect class="frame-color" x="0" y="0" width="20" height="295"/>
<rect class="frame-color" x="0" y="285" width="279" height="10"/>
<rect class="frame-color" x="0" y="295" width="279" height="65"/>
<rect class="frame-color" x="260" y="20" width="19" height="280"/>
<rect class="background-color" x="30" y="40" width="219" height="239"/>
<rect class="frame-color" x="30" y="40" width="219" height="239" fill="none" stroke="#000000" stroke-width="2"/>
<rect class="frame-color" x="225" y="252" width="35" height="27" opacity="0.6"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ═════════════════════════════════════════════════════════════════════════
  // ─── 52-63. "SCAN ME" Minimal Frame Series (12 clean modern designs) ─────
  // Coordinate system: 200-wide viewBox. QR area ~180×180 with padding.
  // Each frame is a crisp, scannable "SCAN ME" template.
  // ═════════════════════════════════════════════════════════════════════════

  // ─── 52. Scan Me - Corner Brackets ──────────────────────────────────────
  {
    id: 'scan-me-corners',
    name: 'Corner Brackets',
    category: 'modern',
    qrViewBox: { x: 14, y: 14, width: 172, height: 172 },
    textViewBox: { x: 10, y: 196, width: 180, height: 22 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="scan-me-corners" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 220" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#000000;}
</style>
<rect class="background-color" x="0" y="0" width="200" height="220"/>
<!-- QR white area -->
<rect class="background-color" x="10" y="10" width="180" height="180" rx="4"/>
<!-- Subtle full border -->
<rect x="10" y="10" width="180" height="180" rx="4" fill="none" class="frame-color" stroke-width="2"/>
<!-- Bold L-shape corner brackets -->
<path class="frame-color" d="M10,50 L10,10 L50,10" fill="none" stroke="#000000" stroke-width="6" stroke-linecap="round"/>
<path class="frame-color" d="M150,10 L190,10 L190,50" fill="none" stroke="#000000" stroke-width="6" stroke-linecap="round"/>
<path class="frame-color" d="M10,150 L10,190 L50,190" fill="none" stroke="#000000" stroke-width="6" stroke-linecap="round"/>
<path class="frame-color" d="M150,190 L190,190 L190,150" fill="none" stroke="#000000" stroke-width="6" stroke-linecap="round"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 53. Scan Me - Top Pill Banner ──────────────────────────────────────
  {
    id: 'scan-me-top-pill',
    name: 'Top Pill Banner',
    category: 'modern',
    qrViewBox: { x: 18, y: 38, width: 164, height: 164 },
    textViewBox: { x: 55, y: 12, width: 90, height: 26 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="scan-me-top-pill" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 230" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
</style>
<rect class="background-color" x="0" y="0" width="200" height="230"/>
<!-- Rounded frame outline -->
<rect x="10" y="30" width="180" height="180" rx="18" fill="none" class="frame-color" stroke="#000000" stroke-width="5"/>
<!-- QR white area -->
<rect class="background-color" x="18" y="38" width="164" height="164" rx="8"/>
<!-- Top pill banner -->
<rect class="frame-color" x="55" y="10" width="90" height="30" rx="8"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 54. Scan Me - Bottom Bar ───────────────────────────────────────────
  {
    id: 'scan-me-bottom-bar',
    name: 'Bottom Bar',
    category: 'modern',
    qrViewBox: { x: 18, y: 18, width: 164, height: 164 },
    textViewBox: { x: 8, y: 194, width: 184, height: 28 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="scan-me-bottom-bar" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 230" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
</style>
<rect class="background-color" x="0" y="0" width="200" height="230"/>
<!-- Thick rounded border -->
<rect x="8" y="8" width="184" height="184" rx="10" fill="none" class="frame-color" stroke="#000000" stroke-width="8"/>
<!-- QR white area -->
<rect class="background-color" x="18" y="18" width="164" height="164" rx="4"/>
<!-- Bottom CTA bar -->
<rect class="frame-color" x="8" y="192" width="184" height="30" rx="6"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 55. Scan Me - Dashed + Top Pill ────────────────────────────────────
  {
    id: 'scan-me-dashed-pill',
    name: 'Dashed Pill',
    category: 'modern',
    qrViewBox: { x: 18, y: 18, width: 164, height: 164 },
    textViewBox: { x: 60, y: 2, width: 80, height: 24 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="scan-me-dashed-pill" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 230" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
</style>
<rect class="background-color" x="0" y="0" width="200" height="230"/>
<!-- Dashed border -->
<rect x="10" y="10" width="180" height="180" rx="12" fill="none" class="frame-color" stroke="#000000" stroke-width="3" stroke-dasharray="8 4"/>
<!-- QR white area -->
<rect class="background-color" x="18" y="18" width="164" height="164" rx="6"/>
<!-- Top pill banner -->
<rect class="frame-color" x="60" y="0" width="80" height="26" rx="13"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 56. Scan Me - Speech Bubble Bottom ─────────────────────────────────
  {
    id: 'scan-me-speech-bottom',
    name: 'Speech Bubble',
    category: 'modern',
    qrViewBox: { x: 16, y: 16, width: 168, height: 168 },
    textViewBox: { x: 10, y: 226, width: 180, height: 24 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="scan-me-speech-bottom" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 255" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#000000;}
</style>
<rect class="background-color" x="0" y="0" width="200" height="255"/>
<!-- Rounded frame outline -->
<rect x="10" y="10" width="180" height="180" rx="14" fill="none" class="frame-color" stroke="#000000" stroke-width="5"/>
<!-- Speech bubble tail at bottom -->
<polygon class="frame-color" points="75,190 100,220 125,190"/>
<!-- QR white area -->
<rect class="background-color" x="16" y="16" width="168" height="168" rx="8"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 57. Scan Me - Black Frame Top Tag ──────────────────────────────────
  {
    id: 'scan-me-black-tag',
    name: 'Black Tag',
    category: 'modern',
    qrViewBox: { x: 18, y: 43, width: 164, height: 164 },
    textViewBox: { x: 10, y: 8, width: 180, height: 26 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="scan-me-black-tag" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 230" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#000000;}
</style>
<rect class="background-color" x="0" y="0" width="200" height="230"/>
<!-- Black outer frame -->
<rect class="frame-color" x="10" y="35" width="180" height="180" rx="12"/>
<!-- White interior (QR area) -->
<rect class="background-color" x="18" y="43" width="164" height="164" rx="6"/>
<!-- Hanging tag pointer triangle -->
<polygon class="frame-color" points="85,10 100,35 115,35"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 58. Scan Me - Corner Brackets Dashed ───────────────────────────────
  {
    id: 'scan-me-corner-dashed',
    name: 'Corners Dashed',
    category: 'modern',
    qrViewBox: { x: 18, y: 18, width: 164, height: 164 },
    textViewBox: { x: 10, y: 196, width: 180, height: 22 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="scan-me-corner-dashed" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 220" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#000000;}
</style>
<rect class="background-color" x="0" y="0" width="200" height="220"/>
<!-- QR white area -->
<rect class="background-color" x="10" y="10" width="180" height="180"/>
<!-- Bold L-shape corner brackets -->
<path class="frame-color" d="M40,10 L10,10 L10,40" fill="none" stroke="#000000" stroke-width="5" stroke-linecap="round"/>
<path class="frame-color" d="M160,10 L190,10 L190,40" fill="none" stroke="#000000" stroke-width="5" stroke-linecap="round"/>
<path class="frame-color" d="M40,190 L10,190 L10,160" fill="none" stroke="#000000" stroke-width="5" stroke-linecap="round"/>
<path class="frame-color" d="M160,190 L190,190 L190,160" fill="none" stroke="#000000" stroke-width="5" stroke-linecap="round"/>
<!-- Subtle dashed full border -->
<rect x="10" y="10" width="180" height="180" fill="none" stroke="#000000" stroke-width="1" stroke-dasharray="4 4" opacity="0.3"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 59. Scan Me - Scalloped Bottom ─────────────────────────────────────
  {
    id: 'scan-me-scallop',
    name: 'Scalloped',
    category: 'modern',
    qrViewBox: { x: 16, y: 16, width: 168, height: 168 },
    textViewBox: { x: 10, y: 206, width: 180, height: 20 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="scan-me-scallop" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 240" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
</style>
<rect class="background-color" x="0" y="0" width="200" height="240"/>
<!-- Square frame outline -->
<rect x="8" y="8" width="184" height="184" rx="6" fill="none" class="frame-color" stroke="#000000" stroke-width="5"/>
<!-- QR white area -->
<rect class="background-color" x="16" y="16" width="168" height="168" rx="4"/>
<!-- Scalloped bottom banner -->
<path class="frame-color" d="M8,200 L0,215 L10,210 L20,220 L180,220 L190,210 L200,215 L192,200 Z"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 60. Scan Me - Double Line ──────────────────────────────────────────
  {
    id: 'scan-me-double-line',
    name: 'Double Line',
    category: 'modern',
    qrViewBox: { x: 22, y: 22, width: 156, height: 156 },
    textViewBox: { x: 10, y: 196, width: 180, height: 22 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="scan-me-double-line" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 220" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#000000;}
</style>
<rect class="background-color" x="0" y="0" width="200" height="220"/>
<!-- QR white area -->
<rect class="background-color" x="10" y="10" width="180" height="180" rx="10"/>
<!-- Outer thick border -->
<rect x="5" y="5" width="190" height="190" rx="14" fill="none" class="frame-color" stroke="#000000" stroke-width="5"/>
<!-- Inner thin border -->
<rect x="14" y="14" width="172" height="172" rx="8" fill="none" class="frame-color" stroke="#000000" stroke-width="2"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 61. Scan Me - Black Frame Circle Top ───────────────────────────────
  {
    id: 'scan-me-black-circle',
    name: 'Black Circle',
    category: 'modern',
    qrViewBox: { x: 18, y: 30, width: 164, height: 164 },
    textViewBox: { x: 8, y: 197, width: 184, height: 18 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="scan-me-black-circle" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 235" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
</style>
<!-- Black outer frame -->
<rect class="frame-color" x="8" y="20" width="184" height="195" rx="12"/>
<!-- White interior (QR area) -->
<rect class="background-color" x="18" y="30" width="164" height="165" rx="6"/>
<!-- Hanging circle at top -->
<circle class="background-color" cx="100" cy="20" r="8" stroke="#000000" stroke-width="2" fill="#FFFFFF"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 62. Scan Me - Tab Hanger Dashed ────────────────────────────────────
  {
    id: 'scan-me-tab-dashed',
    name: 'Tab Dashed',
    category: 'modern',
    qrViewBox: { x: 24, y: 38, width: 152, height: 152 },
    textViewBox: { x: 18, y: 198, width: 164, height: 18 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="scan-me-tab-dashed" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 230" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#000000;}
</style>
<rect class="background-color" x="0" y="0" width="200" height="230"/>
<!-- Outer rounded frame -->
<rect x="8" y="8" width="184" height="210" rx="22" fill="none" class="frame-color" stroke="#000000" stroke-width="6"/>
<!-- Top tab hanger -->
<rect class="frame-color" x="70" y="14" width="60" height="8" rx="4"/>
<!-- Inner dashed border -->
<rect x="18" y="32" width="164" height="164" rx="6" fill="none" class="frame-color" stroke="#000000" stroke-width="1.5" stroke-dasharray="4 3"/>
<!-- QR white area -->
<rect class="background-color" x="24" y="38" width="152" height="152" rx="4"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 63. Scan Me - Label + Brackets ─────────────────────────────────────
  {
    id: 'scan-me-label-brackets',
    name: 'Label Brackets',
    category: 'modern',
    qrViewBox: { x: 16, y: 34, width: 168, height: 168 },
    textViewBox: { x: 10, y: 2, width: 180, height: 18 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="scan-me-label-brackets" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 220" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#000000;}
</style>
<rect class="background-color" x="0" y="0" width="200" height="220"/>
<!-- Top label divider line -->
<line x1="10" y1="20" x2="190" y2="20" stroke="#000000" stroke-width="1.5"/>
<!-- QR white area -->
<rect class="background-color" x="10" y="28" width="180" height="180" rx="4"/>
<!-- Frame outline -->
<rect x="10" y="28" width="180" height="180" rx="4" fill="none" class="frame-color" stroke="#000000" stroke-width="3"/>
<!-- Bold L-shape corner brackets on frame -->
<path class="frame-color" d="M10,68 L10,28 L50,28" fill="none" stroke="#000000" stroke-width="5" stroke-linecap="round"/>
<path class="frame-color" d="M150,28 L190,28 L190,68" fill="none" stroke="#000000" stroke-width="5" stroke-linecap="round"/>
<path class="frame-color" d="M10,168 L10,208 L50,208" fill="none" stroke="#000000" stroke-width="5" stroke-linecap="round"/>
<path class="frame-color" d="M150,208 L190,208 L190,168" fill="none" stroke="#000000" stroke-width="5" stroke-linecap="round"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ═════════════════════════════════════════════════════════════════════════
  // ─── 64-69. Premium Script Frames (6 elegant designs with baked-in calligraphy) ──
  // These frames feature hand-crafted vector "Scan Me" text as part of the
  // design. QR_PLACEHOLDER positioned in the white background area.
  // ═════════════════════════════════════════════════════════════════════════

  // ─── 64. Calligraphy Script Frame ───────────────────────────────────────
  {
    id: 'calligraphy-frame',
    name: 'Calligraphy',
    category: 'premium',
    hasBakedText: true,
    qrViewBox: { x: 54, y: 14, width: 236, height: 252 },
    textViewBox: { x: 46, y: 300, width: 252, height: 110 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="calligraphy-frame" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" x="0px" y="0px" viewBox="0 0 344 422.3" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
    .outline{fill:#E6E6E6;}
</style>
<path id="CallToAction" class="frame-color" d="M45.9,387.4c-0.8,1.5-1.5,2.6-2.1,3.3c-1.3,1.8-3.1,3.6-5.4,5.6c-2.2,1.9-4.8,3.5-7.6,4.9c-2.8,1.3-5.9,2.1-9.2,2.4s-6.8-0.4-10.3-2c-3.6-1.5-6.3-3.1-7.9-4.6s-2.6-3-3.1-4.3c-0.6-1.5-0.6-2.9-0.1-4.3c2.1,2,4.3,3.7,6.7,4.9c2.4,1.2,4.9,2,7.4,2.2s5.1-0.1,7.5-1c2.5-0.9,4.8-2.5,7.1-4.7c2.2-2.2,3.9-4.6,5.1-7.2c1.2-2.5,2.1-4.9,2.6-7.1s0.8-4.1,0.9-5.7c0.1-1.6,0.1-2.7,0.1-3.1c0-0.3-0.1-0.6-0.3-0.7c-1.1,0.6-2.5,1.2-4.2,1.9c-1.7,0.7-3.5,1.4-5.4,2.1s-3.8,1.2-5.7,1.6s-3.6,0.5-5.0,0.3c-1.2-0.1-2.7-0.3-4.3-0.7c-1.7-0.4-3.3-1.1-4.9-2.1s-2.9-2.4-4-4.1s-1.8-4-1.9-6.7c-0.1-2.8,0.3-6.1,1.5-10.1c1.1-3.9,3.3-8.6,6.3-14.1c2.7-4.7,5.2-8.8,7.6-12.3s4.7-6.6,6.8-9.2s4.1-4.8,6-6.5c1.9-1.7,3.6-3.2,5.1-4.3c3.7-2.6,6.9-4,9.7-4.3c1.6-0.1,2.9,0,3.9,0.4s1.9,0.9,2.6,1.5c0.6,0.4,1.5,1.1,2.8,2.1s2.5,2.4,3.6,4c1.1,1.7,2,3.6,2.7,5.9c0.7,2.2,0.7,4.8,0,7.6c-0.7,2.8-2.1,5.9-4.4,9.2c-2.3,3.3-5.8,6.9-10.5,10.8c-2,0.7-3.9,1.1-5.7,1.1c-1.6,0-3.3-0.2-5-0.8c-1.7-0.6-3.3-1.8-4.6-3.7c5.1-3.6,9.5-7.2,13-10.9c1.5-1.5,2.9-3.2,4.1-5c1.2-1.8,2.2-3.5,2.9-5.3s1-3.5,1-5.3s-0.6-3.5-1.8-5.1c-1.1-0.2-2.2,0.1-3.4,0.7s-2.7,2-4.4,3.9c-1.7,2-3.8,4.8-6.4,8.5c-2.5,3.7-5.6,8.4-9.2,14.3c-3,4.9-5.2,9.2-6.8,13c-1.6,3.8-2.7,7.2-3.3,10.1c-0.6,2.9-0.8,5.4-0.6,7.5s0.5,3.8,1,5.2c1.2-0.6,2.6-1.5,4.4-2.5s3.7-1.9,5.8-2.7c2.1-0.8,4.2-1.4,6.3-1.8s4.1-0.5,5.9-0.1c0.2,0,0.2,0,0.2,0.1c0.4,0.1,0.8,0.2,1,0.3c0.3,0.1,0.6,0.3,0.9,0.4c2.5,1.1,4.4,2.5,5.6,4.2c1.2,1.7,2,3.5,2.4,5.5s0.4,4,0.1,6.1c-0.3,2.1-0.8,4.1-1.5,6C47.4,384.3,46.7,385.9,45.9,387.4z M60.5,343.8c1.3-2.9,2.7-5.4,4.4-7.7c1.6-2.3,3.2-4.3,4.9-6.1c3.9-4.1,8.3-7.6,13.2-10.3c3.4,0.2,6,0.6,7.9,1.2s3.3,1.3,4.2,2.1c1.1,0.8,1.8,1.8,2,2.9c-4.6,1.7-8.8,4.1-12.5,7.3c-3.7,3.2-6.8,6.7-9.5,10.6c-2.6,3.9-4.8,7.9-6.4,12s-2.8,7.9-3.3,11.4c-0.6,3.5-0.7,6.4-0.2,8.8c0.4,2.4,1.3,3.8,2.8,4.2c1.3,0.4,2.7,0.4,4.2-0.1s2.9-1.2,4.4-2.2s3-2.2,4.4-3.6s2.8-2.9,4.2-4.4c2.4-2.9,4.9-6.1,7.4-9.8c0.7-3.3,1.8-6.8,3.2-10.4c1.9-4.5,3.9-8.8,6.2-12.8c2.3-4,4.5-7.5,6.7-10.5s4-5.1,5.2-6.2c2-1.6,4-2.5,6.2-2.6c2.1-0.2,4.1,0,5.9,0.5s3.4,1.2,4.8,2c1.3,0.8,2.2,1.3,2.6,1.6c0.4-0.9,0.8-1.7,1.2-2.4c0.4-0.7,0.6-1.2,0.9-1.6c0.3-0.5,0.5-1,0.8-1.4c0.3,0,0.7,0,1.2,0c0.4,0.1,0.9,0.1,1.6,0.3c0.7,0.1,1.5,0.3,2.4,0.4c1.4,0.3,2.5,0.6,3.2,0.9s1.3,0.6,1.7,0.8c0.4,0.3,0.8,0.6,1,0.8c-0.7,1-1.6,2.4-2.5,4.2c-0.9,1.5-1.9,3.5-3.1,6.1c-1.2,2.5-2.6,5.7-4.2,9.5c-1.7,3.8-3.3,7.8-4.9,12c-1.6,4.2-2.9,8.1-3.8,11.5c-0.9,3.5-1.4,6.3-1.4,8.5s0.8,3.2,2.4,3c0.7,0,1.5-0.4,2.4-1.1s1.8-1.6,2.7-2.6s1.8-2.2,2.7-3.5s1.8-2.6,2.7-4c0.7-1.1,1.4-2.3,2.1-3.5c0.1-0.5,0.1-1,0.2-1.5c0.5-3.3,1.2-6.7,2.3-10.2c1.1-3.4,2.3-6.8,3.7-10c3.2-7.5,7.3-15.3,12.3-23.2c2.7-0.1,4.8-0.1,6.2,0.1c1.4,0.1,2.5,0.4,3.1,0.8c0.7,0.4,1.1,0.8,1.2,1.4c-4.6,7.1-8.2,13.7-10.9,19.6s-4.7,11.1-6.2,15.6c-1.7,5.1-2.9,9.8-3.5,14c1.8-4.9,3.8-9.7,6.3-14.1c2.4-4.5,5-8.6,7.7-12.5s5.3-7.4,8-10.6c2.6-3.2,5.1-5.9,7.2-8.2c2.2-2.3,4-4.1,5.4-5.4s2.3-2.1,2.6-2.3c0.1-0.1,0.1-0.2,0.1-0.2c0.2,0.1,0.6,0.1,1.1,0.2c0.4,0.1,0.9,0.1,1.6,0.2c0.6,0.1,1.5,0.2,2.4,0.4c1.4,0.3,2.5,0.6,3.2,0.9s1.3,0.6,1.7,0.8c0.4,0.3,0.8,0.6,1,0.8c-0.7,1-1.6,2.4-2.5,4.2c-0.9,1.5-1.9,3.5-3.1,6.1c-1.2,2.5-2.6,5.8-4.2,9.6c-1.1,2.6-2.2,5.2-3.3,8s-2.1,5.5-3,8.1s-1.7,5.1-2.4,7.5c-0.6,2.3-1.1,4.4-1.3,6.1s-0.1,3.1,0.2,4.1s1.1,1.4,2.2,1.2c0.7,0,1.5-0.4,2.3-1.1s1.7-1.6,2.7-2.6c0.9-1,1.9-2.2,2.8-3.5c0.9-1.3,1.8-2.6,2.7-4c2-3.1,4-6.6,6.2-10.6l1.7,4c-2.7,5.2-5.4,9.6-8.2,13.2c-1.2,1.5-2.4,3-3.7,4.4s-2.6,2.6-3.9,3.5c-1.3,0.9-2.6,1.5-3.9,1.8c-1.3,0.2-2.6,0-3.7-0.7c-2.4-1.4-4.1-3.1-5.1-5.3c-1-2.2-1.5-4.4-1.6-6.8c-0.1-2.3,0.1-4.5,0.6-6.7c0.5-2.1,0.9-3.8,1.3-5.2c2.2-6.7,4.3-12.7,6.4-17.9c2-5,3.9-9.2,5.5-12.6c-3,3.1-5.8,6.3-8.3,9.5c-2.5,3.3-4.8,6.5-6.9,9.8c-2.1,3.2-4,6.4-5.7,9.6c-1.7,3.1-3.2,6.1-4.5,8.8c-3.1,6.6-5.6,13-7.5,19.2c-0.8,0.2-1.5,0.2-2.2,0.1c-0.7-0.2-1.3-0.4-1.9-0.7c-0.7-0.3-1.3-0.7-1.9-1.2c-1.5-2.5-2.3-5.2-2.7-8.3c0-0.3,0-0.7-0.1-1c-0.7,1.1-1.4,2.1-2.1,3c-1.2,1.6-2.4,3.1-3.7,4.5s-2.6,2.5-3.9,3.5c-1.3,0.9-2.7,1.5-4,1.8c-1.3,0.2-2.6,0-3.7-0.7c-1.5-0.9-2.7-2-3.7-3.3c-0.9-1.2-1.6-2.5-2.1-4c-0.5-1.4-0.7-2.9-0.8-4.4c-0.1-1.5,0-3,0.1-4.4c-2.7,5.4-5.2,9.4-7.4,12c-2.3,2.6-4.3,4.4-6,5.3c-2,1.1-3.8,1.5-5.4,1.1c-3.6-1.5-5.9-3.9-6.9-7.3c-0.7-2.2-1.1-4.7-1-7.3c-1.4,2.1-2.8,4-4.3,5.7c-2.9,3.4-5.9,6-8.9,7.8c-3,1.9-5.9,2.9-8.7,3.2c-2.8,0.3-5.3-0.2-7.4-1.4c-2.1-1.3-3.8-3.3-5-6.2c-1.2-2.9-1.7-6.6-1.5-11.2c0.1-4,0.6-7.7,1.5-11.1C58.2,349.8,59.2,346.7,60.5,343.8z M101.6,378c0.7,0.2,1.5-0.2,2.5-1.1s2.1-2.2,3.3-3.7c1.2-1.6,2.5-3.3,3.9-5.3s2.6-4,3.9-6.1c1.2-2.1,2.4-4,3.5-5.8s2-3.4,2.7-4.6c1.9-5.9,3.8-11.1,5.8-15.7c1.9-4.5,3.6-8.3,5-11.4c-1-0.3-2.3-0.3-3.8,0c-1.6,0.2-3.7,1.2-6.5,3c-1.8,1.2-3.6,3.2-5.5,6c-1.9,2.9-3.7,6.1-5.4,9.8c-1.7,3.7-3.3,7.5-4.8,11.5s-2.6,7.7-3.5,11.1s-1.4,6.2-1.7,8.5C100.6,376.6,100.9,377.8,101.6,378z M343.7,315.6c-0.2,1.7-0.7,3.5-1.3,5.4c-0.6,1.9-1.4,3.9-2.4,6s-2.1,3.9-3.3,5.6c-1.2,1.7-2.6,3-4,4.1c-1.5,1.1-3,1.6-4.6,1.5c-2.5,0-4.6-0.6-6.3-1.9c-1.7-1.3-3.1-2.7-4.1-4.1c-2,3.6-3.6,7.2-4.8,10.8c-1.2,3.6-1.9,6.8-2.3,9.8s-0.3,5.4,0.2,7.3s1.4,3.1,2.7,3.4c1.4,0.4,2.9,0.3,4.4-0.2c1.6-0.5,3.1-1.4,4.7-2.4c1.5-1.1,3.1-2.4,4.6-3.9s3-3.1,4.3-4.7c3.2-3.8,6.4-8.2,9.6-13.2l1.1,2.1c-2.5,4.9-5.2,9.2-8.2,12.7s-6.1,6.4-9.1,8.6c-3.1,2.1-6.1,3.5-9,4.1s-5.5,0.3-7.7-0.8c-2.2-1.1-4-3.2-5.2-6.1c-0.3-0.6-0.5-1.2-0.7-1.9c-0.3,0.4-0.5,0.7-0.8,1.1c-1.2,1.5-2.4,3-3.7,4.4c-1.3,1.4-2.6,2.6-3.9,3.5s-2.7,1.5-4,1.8c-1.3,0.2-2.6,0-3.7-0.7c-2.4-1.4-4.1-3.1-5.1-5.3c-1-2.2-1.5-4.4-1.6-6.8c-0.1-2.3,0.1-4.5,0.6-6.7c0.5-2.1,0.9-3.8,1.3-5.2c2.2-6.7,4.4-12.7,6.5-17.9c2.1-5.2,4-9.5,5.6-12.9l-0.2,0.3c-3,3.1-5.8,6.3-8.3,9.5c-2.5,3.3-4.8,6.5-6.9,9.8c-2.1,3.2-3.9,6.4-5.6,9.6c-1.7,3.1-3.2,6.1-4.5,8.8c-3.1,6.6-5.6,13-7.5,19.2c-0.8,0.2-1.5,0.2-2.2,0.1c-0.7-0.2-1.3-0.4-1.9-0.7c-0.7-0.3-1.3-0.7-1.9-1.2c-2.1-3.5-3.1-7.5-2.9-12c0.1-4.6,0.9-9.2,2.2-14s3-9.4,5-13.9s4-8.5,5.8-11.8c-5.7,6.1-10.5,12.4-14.5,18.8c-4,6.5-7.2,12.4-9.8,17.9c-2.9,6.4-5.3,12.6-7.2,18.6c-0.8,0.2-1.5,0.2-2.2,0.1c-0.7-0.2-1.3-0.4-1.9-0.7c-0.7-0.3-1.3-0.7-1.9-1.2c-1.5-2.5-2.3-5.2-2.7-8.3c-0.3-3.1-0.3-6.3,0.2-9.6c0.5-3.3,1.2-6.7,2.3-10.2c1.1-3.4,2.3-6.8,3.7-10c3.2-7.5,7.3-15.3,12.3-23.2c2.7-0.1,4.8-0.1,6.2,0.1c1.4,0.1,2.5,0.4,3.1,0.8c0.7,0.4,1.1,0.8,1.2,1.4c-4.6,7.1-8.2,13.7-10.9,19.6s-4.7,11.1-6.2,15.6c-1.7,5.1-2.9,9.8-3.5,14c2.7-7.7,6.1-14.7,10.3-21.2s8.3-12.1,12.3-16.9c4.6-5.5,9.5-10.6,14.7-15.1c2.7-0.1,4.8-0.1,6.2,0.1c1.4,0.1,2.5,0.4,3.1,0.8c0.7,0.4,1.1,0.8,1.2,1.4c-4.6,7.1-8.2,13.7-10.9,19.6c-2.7,5.9-4.7,11.1-6.2,15.6c-1.7,5.1-2.9,9.8-3.5,14c1.8-4.9,3.8-9.7,6.3-14.1c2.4-4.5,5-8.6,7.7-12.5s5.3-7.4,8-10.6c2.6-3.2,5-5.9,7.2-8.2c2.2-2.3,4-4.1,5.4-5.4s2.3-2.1,2.6-2.3c0.1-0.1,0.1-0.2,0.1-0.2c0.3,0.1,0.7,0.1,1.2,0.2c0.4,0.1,0.9,0.1,1.6,0.2c0.6,0.1,1.5,0.2,2.4,0.4c1.3,0.3,2.4,0.6,3.1,0.9c0.8,0.3,1.4,0.6,1.8,0.8c0.5,0.3,0.8,0.5,1,0.8c-0.7,1-1.5,2.4-2.5,4.2c-0.9,1.5-1.9,3.5-3.2,6.1c-1.3,2.5-2.7,5.8-4.3,9.6c-1.1,2.6-2.2,5.2-3.3,8c-1.1,2.8-2.1,5.5-3,8.1s-1.7,5.1-2.4,7.5c-0.6,2.3-1.1,4.4-1.3,6.1c-0.2,1.7-0.1,3.1,0.2,4.1c0.3,1,1.1,1.4,2.2,1.2c0.7,0,1.5-0.4,2.3-1.1s1.7-1.6,2.7-2.6c0.9-1,1.9-2.2,2.8-3.5c0.8-1.2,1.6-2.4,2.4-3.6c-0.1-1.5-0.1-3,0-4.7c0.1-4,0.6-7.7,1.5-11.1s1.9-6.5,3.2-9.4c1.3-2.9,2.7-5.5,4.4-7.8c1.6-2.3,3.2-4.4,4.9-6.2c3.9-4.2,8.3-7.6,13.2-10.3c4.3,0.3,7.4,0.9,9.4,1.8c2,1,3.3,1.8,4,2.7c0.4,0.5,0.8,1,1.2,1.7c0.4,0.7,0.7,1.6,0.9,2.6C344,312.7,344,313.9,343.7,315.6z M333.1,314.3c-2.9,2-5.6,4.4-8,7.2c-2.4,2.7-4.5,5.6-6.3,8.5c0.4,0.5,1,1,1.8,1.4s1.9,0.7,3.3,0.9c0.8,0.1,1.7-0.5,2.5-1.7c0.9-1.2,1.7-2.8,2.5-4.6c0.8-1.8,1.6-3.8,2.3-5.9C331.9,318,332.5,316,333.1,314.3z M52.6,409.6c-6.3,6.3-8.3,12.7-8.3,12.7c114.7-29.4,277.6-28.4,277.6-28.4l1.6-3C187.3,385.5,57.3,404.9,52.6,409.6z"/>
<path id="WhiteBackground" class="background-color" d="M297.8,1H46.1c-7.6,0-13.7,6.2-13.7,13.7v251.7c0,7.6,6.2,13.7,13.7,13.7h251.6c7.6,0,13.7-6.2,13.8-13.7V14.7C311.5,7.1,305.3,1,297.8,1z"/>
<path id="Outline" class="outline" d="M297.7,281.1H46.1c-8.1,0-14.7-6.6-14.7-14.7V14.7C31.4,6.6,38,0,46.1,0h251.7c8.1,0,14.7,6.6,14.7,14.7v251.7C312.4,274.5,305.8,281.1,297.7,281.1z M46.1,2c-7,0-12.7,5.7-12.7,12.7v251.7c0,7,5.7,12.7,12.7,12.7h251.6c7,0,12.7-5.7,12.8-12.7V14.7c0-7-5.7-12.7-12.7-12.7H46.1z"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 65. Arrow Curve Script Frame ───────────────────────────────────────
  {
    id: 'arrow-curve-frame',
    name: 'Arrow Curve',
    category: 'premium',
    hasBakedText: true,
    qrViewBox: { x: 84, y: 14, width: 236, height: 252 },
    textViewBox: { x: 63, y: 295, width: 280, height: 95 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="arrow-curve-frame" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" x="0px" y="0px" viewBox="0 0 343.1 395.1" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
    .outline{fill:#E6E6E6;}
</style>
<path id="WhiteBackground" class="background-color" d="M328.4,1H76.7C69.1,1,63,7.2,63,14.7v251.7c0,7.6,6.2,13.7,13.7,13.7h251.6c7.6,0,13.7-6.2,13.8-13.7V14.7C342.1,7.1,335.9,1,328.4,1z"/>
<path id="Outline" class="outline" d="M328.3,281.1H76.7c-8.1,0-14.7-6.6-14.7-14.7V14.7C62,6.6,68.6,0,76.7,0h251.7c8.1,0,14.7,6.6,14.7,14.7v251.7C343,274.5,336.4,281.1,328.3,281.1z M76.7,2C69.7,2,64,7.7,64,14.7v251.7c0,7,5.7,12.7,12.7,12.7h251.6c7,0,12.7-5.7,12.8-12.7V14.7c0-7-5.7-12.7-12.7-12.7H76.7z"/>
<path id="CallToActionArrow" class="frame-color" d="M43.2,177.1L43.2,177.1c0.2-3.4,0.5-6.9,0.8-10.3c0.4-3.4,0.8-6.8,1.4-10.1c0.6-3.3,1.3-6.6,2.1-9.8c0.9-3.1,1.9-6.2,3.2-8.7l0,0c0.1-0.3,0.2-0.7,0.3-1.1c0.6-3.2-1.4-6.3-4.6-6.9l-0.3-0.1c-0.4-0.1-0.6-0.1-0.9-0.1c-0.3,0-0.5-0.1-0.8-0.1c-0.5,0-1-0.1-1.5-0.1c-1,0-2,0.1-3,0.1c-2,0.2-3.9,0.4-5.8,0.7c-3.8,0.6-7.6,1.4-11.2,2.4c-3.6,1.1-7.2,2.3-10.6,3.8c-1.7,0.7-3.4,1.6-5.1,2.3c-1.7,0.8-3.3,1.8-4.9,2.6c-0.5,0.3-0.8,0.8-0.6,1.4c0.2,0.7,0.8,1.1,1.5,0.9h0.1c1.8-0.4,3.5-0.9,5.2-1.3c1.8-0.4,3.5-0.8,5.2-1c3.5-0.7,7-1,10.5-1.2c2.2-0.1,4.5-0.1,6.7-0.1c-4.6,5.4-8.6,11.2-11.9,17.2c-4.5,8.1-8,16.6-10.8,25.3C2.7,200.3,0,218.4,0,236.5c0,18,2.7,36.1,8.3,53.2c5.7,17.1,14.3,33.1,25.6,47c0.5,0.6,1.4,0.8,2.1,0.3c0.7-0.5,0.8-1.5,0.3-2.1l0,0c-10.4-14-18.2-29.9-22.9-46.6s-6.5-34.2-5.8-51.4c0.7-17.3,4-34.4,9.9-50.5c3-8,6.6-15.8,11-23c2.8-4.6,5.9-8.9,9.4-12.8c0,2,0,3.9,0.1,5.9c0.2,3.6,0.4,7.1,0.8,10.6c0.4,3.5,0.8,7,1.4,10.5c0.1,0.7,0.7,1.3,1.5,1.4C42.4,178.7,43.2,178,43.2,177.1z"/>
<path id="CallToAction" class="frame-color" d="M97.8,325.6c2.3-2.4,5.2-6.5,4.9-10.2c-0.1-1.3-1.8-2.7-3.2-2.6c-11.2,1-30.3,18-29.5,28.3c0.7,9.1,24.4,10.1,25.5,22.5c1.2,14.9-15.6,31-31.7,32.4c-11,0.9-21.9-10-22-12.1c-0.1-1.2,0.7-2.5,1.8-2.6c0.8-0.1,7.2,6.3,16.8,5.5c12.1-1,23.8-12.7,23-22.7c-0.9-11.4-22.5-11.2-23.8-26c-1.2-14,20.7-30.9,35.8-32.2c5.6-0.5,12.2,4.1,12.7,10c0.7,8.3-10.7,24.9-16.9,25.4c-2.3,0.2-6.7-3-6.8-4.9c-0.2-2.1,2.7-5,5.2-8c2.4-2.8,3.4-5.4,4.3-5.5C94.6,322.7,97.8,325.6,97.8,325.6z M228.9,349c0.1,1.3-0.2,2.5-1.8,5c-3,4.8-9.3,14.7-14.8,15.1c-5.7,0.5-11.8-2.8-12.3-8.4c-0.6-7,9.2-21.9,9-24.4c-0.1-0.7-0.8-1.1-1.4-1.1c-1.1,0.1-4.7,3.7-8.7,9.4c-2.4,3.5-4.9,8.1-7.4,12.2c-6.4,10.8-5.4,13.6-7,13.7c-2.6,0.2-8.4-1.7-9.4-5.5c-2.6,3.2-5.7,6-9,6.3c-3.9,0.3-7.7-1.5-9.5-3.9c-0.6-0.9-0.9-2.6-0.9-3.8l-0.1-1.2c0,0-5.9,10.9-11.6,11.4c-4.5,0.4-9.1-3.2-11-7.2c-3.3,4.3-8,8.9-13.8,9.4c-8,0.7-17.1-4-17.9-14.1c-0.8-9.8,10.2-24.7,18.3-25.4c5.3-0.4,9.9,3.2,10.2,6.7c0.3,4-2.3,11.8-4.5,11.9c-2.2,0.2-4.5-1.9-4.5-2.5c0-0.3,0.2-0.6,0.7-1.2c1.5-1.7,3.8-5.4,3.6-8c-0.1-0.8-0.6-1.1-1.3-1.1c-5.2,0.4-12.9,13.4-12.3,21c0.4,4.6,3.8,7.7,7.8,7.3c5-0.4,10.5-8.2,13.8-13.6c2.9-10.1,12.5-23.3,19.9-23.9c4.1-0.3,9.1,3.2,9.4,6.2c0,0,1.3-1,2-1.1c1.9-0.2,6.6,2.4,6.7,3.7c0.1,1.3-4.8,8.4-6.4,15.3c-0.9,3.7-1,5.7-0.9,6.6c0.1,1.4,1.5,2.1,2.7,2c1.8-0.2,7-7.3,10.3-12.8c2.4-9,6.4-19.4,6.6-21.4c0-0.6,0.4-0.8,1.5-0.8c3.2-0.3,7.7,1.6,7.9,4.1s-7.2,17.9-6.9,21.4c0,0,5.1-8.4,10.4-15.4c5.2-7,9.9-11.7,12.9-11.9c4.7-0.4,9.5,2.4,9.8,5.3c0.3,4.1-9.3,20.4-8.7,28.3c0.1,1.4,1,2,1.8,1.9c2.6-0.2,9-10.8,12.2-16.2c1.3-2.3,1.7-3,2.2-3.1C227.2,345.6,228.8,347.6,228.9,349z M158.1,342.7c-0.1-1.3-1.3-2.1-2.4-2c-4.2,0.4-15,18.3-14.4,25.9c0.1,1.3,1.3,2,2.6,1.9c2.1-0.2,9.2-9.3,12-15.4c-0.3-0.4-0.6-0.7-0.6-1.3C155,350.3,158.4,347,158.1,342.7z M341.2,344.5c-3,4.8-9.9,13.9-19.3,14.7c-5.2,0.4-11.8-2.7-14.5-8.9c-3.4,4.9-8.6,11.3-13.7,11.8c-5.6,0.5-11-3.6-11.4-8.6c-0.6-6.7,9.1-21.5,8.9-24c-0.1-0.6-0.3-0.9-1-0.8c-1.5,0.1-7.2,5.1-12.4,13.6c-5.2,8.5-8.7,16.3-8.4,19.1c0.1,1.3-0.7,1.9-1.6,1.9c-1.9,0.2-6.6-2.4-6.8-5.2c-0.5-6.5,9.3-21.5,8.9-26.9c-0.1-0.7-0.4-1.1-1-1c-2.9,0.2-10.1,9.2-14.6,16.9c-4.5,7.8-5.4,13.8-5.2,15.3s-0.5,2.6-1.4,2.6c-2.3,0.2-7.1-1.6-7.5-6.2s0.9-9.9,4.3-17.9c3.9-9.4,5-13.1,5.2-14.1c0.3-1.2,0.5-2.2,1.3-2.3c1.3-0.1,7.3,2.6,7.4,4.6c0.2,1.9-1.9,6.5-2.4,7.4c0.6-0.9,7.7-11.3,14.6-11.9c4.3-0.4,7.1,3.2,7.3,4.8c0.1,1.6-0.1,3.7-0.1,3.7s8.6-10.5,14.5-11c4-0.3,8.6,4,8.8,7c0.4,4.7-9.3,18.1-8.8,24.9c0.1,1,0.8,1.7,2.4,1.6c2.7-0.2,8.3-8.3,11.7-13.8c1.1-9.4,9.8-21.7,15.6-22.2c4.3-0.4,11.5,3,11.8,6.9c0.2,3-2,9.2-6.3,14.2c-3.5,4-11.3,4.8-11.3,4.8s-0.1,1,0,2.1c0.3,3.6,3.3,5.9,6.4,5.6c6.1-0.5,12.6-9.4,15.9-14.8c1.3-2.3,1.7-3,2.2-3.1c0.7-0.1,2.3,2,2.4,3.3C343.2,340.8,342.9,341.9,341.2,344.5z M316.6,341.9c3.5-0.3,11.2-10.5,11-13.4c0-0.5-0.5-0.9-1.2-0.8C324.3,328,316.4,339.5,316.6,341.9z"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 66. Postal Letter Script Frame ─────────────────────────────────────
  {
    id: 'postal-letter-frame',
    name: 'Postal Letter',
    category: 'premium',
    hasBakedText: true,
    qrViewBox: { x: 50, y: 10, width: 236, height: 262 },
    textViewBox: { x: 42, y: 375, width: 252, height: 40 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="postal-letter-frame" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" x="0px" y="0px" viewBox="0 0 337.1 437.9" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
    .outline{fill:#E6E6E6;}
    .shadow-35{opacity:0.35;fill:#000000;}
    .shadow-15{opacity:0.15;fill:#000000;}
</style>
<path id="FrameBody" class="frame-color" d="M328.9,239.8L308,221.2v51.7l-104.8,51.5l-25.9-14.6c-5.5-3.1-12.1-3.1-17.6,0l-25.9,14.6L29.1,272.9v-51.7L8.2,239.8C3,244.7,0,251.5,0,258.6v166.7c0,6.9,5.6,12.6,12.6,12.6h311.9c6.9,0,12.6-5.6,12.6-12.6V258.6C337.1,251.5,334.1,244.7,328.9,239.8z"/>
<path id="WhiteBackground" class="background-color" d="M294.3,2H168.6H42.8c-7.5,0-13.7,7.5-13.7,16.7v254.2l104.8,51.5l25.9-14.6c5.5-3.1,12.1-3.1,17.6,0l25.9,14.6L308,272.9V18.7C308,9.5,301.8,2,294.3,2z"/>
<path id="CallToAction" class="text-color" d="M83.9,406.1c4.6-0.1,7-1.7,7-5c0-2.7-1.5-4.2-4.6-4.8c-1.4-0.2-3-0.4-4.7-0.7c-3.1-0.5-5.4-1.6-7-3.4s-2.5-4-2.5-6.6c0-3.1,1-5.6,3.1-7.5c2-1.9,4.8-2.8,8.5-2.9c4.4,0.1,8.3,1.3,11.5,3.7l-3,4.4c-2.7-1.8-5.6-2.7-8.8-2.7c-1.7,0-3,0.4-4.2,1.2c-1.2,0.9-1.8,2.1-1.8,3.9c0,1,0.4,2,1.2,2.8s2.1,1.4,3.8,1.8c1,0.2,2.3,0.4,4,0.6c3.3,0.5,5.8,1.7,7.4,3.6s2.4,4.1,2.4,6.6c-0.2,6.8-4.3,10.3-12.5,10.4c-5.3,0-9.8-1.6-13.6-4.9l3.5-4.1C76.6,405,79.9,406.1,83.9,406.1z M125.9,401.4c-0.8,3.3-2.3,5.8-4.5,7.6c-2.3,1.8-4.9,2.6-8,2.6c-2.8-0.1-5.1-0.7-7-2.1c-1.9-1.3-3.3-2.7-4.2-4.3c-0.3-0.5-0.5-1-0.7-1.5s-0.4-1.1-0.5-1.9c-0.2-1.4-0.4-4.2-0.4-8.3c0-4.1,0.1-6.9,0.4-8.3s0.7-2.5,1.2-3.4c0.9-1.6,2.2-3.1,4.2-4.4c1.9-1.3,4.2-2,7-2c3.4,0,6.2,1,8.4,3.1c2.2,2,3.5,4.5,4.1,7.5h-5.7c-0.4-1.4-1.2-2.7-2.4-3.7c-1.2-1-2.7-1.5-4.4-1.5c-1.3,0-2.4,0.3-3.3,0.8s-1.7,1.1-2.2,1.8c-0.7,0.8-1.2,1.8-1.4,3c-0.3,1.3-0.4,3.7-0.4,7.2s0.1,5.9,0.4,7.1c0.2,1.2,0.7,2.2,1.4,3c0.6,0.7,1.3,1.3,2.2,1.8s2,0.8,3.3,0.8c3,0,5.3-1.6,6.8-4.9L125.9,401.4L125.9,401.4z M148.1,403.4h-13.5l-2.7,8h-5.7l12.9-35.6h4.5l12.9,35.6h-5.7L148.1,403.4z M146.4,398.5l-5.2-15.6h-0.1l-5.2,15.6H146.4z M160.2,375.6h5.1l16.1,25.3h0.1v-25.3h5.4v35.6h-5.1l-16-25.2h-0.1v25.3h-5.4v-35.7H160.2z M206.4,375.6h5.1l10.2,23.2l10-23.2h5.1v35.6h-5.4V389h-0.1l-7.4,17.1h-4.5L212,389h-0.1v22.2h-5.4v-35.6H206.4z M244.4,375.6H267v5.1h-17.3V391h14.8v4.8h-14.8v10.4H267v5.1h-22.7L244.4,375.6L244.4,375.6z"/>
<path id="Outline" class="outline" d="M29.1,221.2V18.7C29.1,9.5,35.3,2,42.8,2h125.8h125.8c7.5,0,13.7,7.5,13.7,16.7v202.5l2,1.8V18.7C310,8.4,303,0,294.3,0H168.6H42.8c-8.7,0-15.7,8.4-15.7,18.7V223L29.1,221.2z"/>
<path id="ShadowDarker" class="shadow-35" d="M29.1,267.8v5.1l-0.2-0.1L0,258.6h29.1V267.8z M308,267.8v5.1l0.2-0.1l28.9-14.2H308V267.8z"/>
<path id="ShadowDark" class="shadow-15" d="M308,258.6v-37.4l20.9,18.6c5.2,4.9,8.2,11.7,8.2,18.8l0,0H308z M29,258.6v-37.4L8.2,239.8C3,244.7,0,251.5,0,258.6H29z M308,267.8l-104.3,51.1l-25.3-14.4c-6.1-3.5-13.6-3.5-19.8,0l-25.3,14.4L29.1,267.8v5.1l99.3,48.9v0l0,0l-47.9,32.6l79.2-44.6c5.5-3.1,12.1-3.1,17.6,0l79.3,44.6l-47.9-32.6l99.3-48.9V267.8z"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 67. Scratch Doodle Frame ───────────────────────────────────────────
  {
    id: 'scratch-doodle-frame',
    name: 'Scratch Doodle',
    category: 'premium',
    hasBakedText: true,
    qrViewBox: { x: 58, y: 54, width: 250, height: 243 },
    textViewBox: { x: 58, y: 320, width: 250, height: 50 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="scratch-doodle-frame" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" x="0px" y="0px" viewBox="0 0 356.2 422.8" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
</style>
<path id="FrameBody" class="frame-color" d="M355.7,76.5c-0.9-1.4-2.8-1.7-4.2-0.8l-24.2,16.2V43.3c0-7.9-6.4-14.4-14.4-14.4H160l-14.7,9.9c-0.5,0.3-1.1,0.5-1.7,0.5c-1,0-1.9-0.5-2.5-1.3c-0.9-1.4-0.6-3.2,0.8-4.2l2-1.3l19.3-12.4c1.4-0.9,1.8-2.7,0.9-4.1c-0.9-1.4-2.7-1.8-4.1-0.9L138.5,29H127l-14.7,9.9c-0.5,0.3-1.1,0.5-1.7,0.5c-1,0-1.9-0.5-2.5-1.3c-0.9-1.4-0.6-3.2,0.8-4.2l32.4-21.8c1.4-0.9,1.7-2.8,0.8-4.2c-0.9-1.4-2.8-1.7-4.2-0.8L105.3,29H48.2c-7.9,0-14.4,6.4-14.4,14.4v39.6L10.2,98.7c-1.4,0.9-1.8,2.8-0.8,4.2c0.6,0.9,1.5,1.3,2.5,1.3c0.6,0,1.1-0.2,1.7-0.5l20.3-13.5v0l4.5-3c1.4-0.9,3.2-0.5,4.2,0.8c0.9,1.4,0.5,3.2-0.8,4.2l-7.8,5.2v10.4l-9.9,6.6c-1.4,0.9-1.7,2.8-0.8,4.2c0.6,0.9,1.5,1.3,2.5,1.3c0.6,0,1.2-0.2,1.7-0.5l10.4-7c1.2-0.3,2.6,0.1,3.3,1.2c0.9,1.4,0.6,3.2-0.8,4.2l-6.3,4.3v92.9L1.3,236.8c-1.4,0.9-1.7,2.8-0.8,4.2c0.6,0.9,1.5,1.3,2.5,1.3c0.6,0,1.2-0.2,1.7-0.5L40,218.1c1.3-0.6,2.9-0.2,3.7,1.1c0.9,1.4,0.6,3.2-0.8,4.2l-9,6v158.7c0,7.8,6.2,14.1,13.9,14.3l-8.3,5.6c-1.4,0.9-1.7,2.8-0.8,4.2c0.6,0.9,1.5,1.3,2.5,1.3c0.6,0,1.2-0.2,1.7-0.5l32.5-21.8c1.4-0.9,3.2-0.6,4.2,0.8c0.9,1.4,0.6,3.2-0.8,4.2l-9.3,6.3h73.6l-7.9,5.3c-1.4,0.9-1.7,2.8-0.8,4.2c0.6,0.9,1.5,1.3,2.5,1.3c0.6,0,1.2-0.2,1.7-0.5l43.2-28.7c1.4-0.9,3.2-0.6,4.2,0.8s0.6,3.2-0.8,4.2l-20.1,13.5h107.7l-6.5,4.2c-1.4,0.9-1.8,2.8-0.9,4.2c0.6,0.9,1.5,1.4,2.5,1.4c0.6,0,1.1-0.2,1.6-0.5l31.7-20.5c1.4-0.9,3.2-0.5,4.2,0.9c0.9,1.4,0.5,3.2-0.9,4.2l-9.6,6.2h18.4c7.9,0,14.4-6.4,14.4-14.4V259.4l-6.2,4.2c-0.5,0.3-1.1,0.5-1.7,0.5c-1,0-1.9-0.5-2.5-1.3c-0.9-1.4-0.6-3.2,0.8-4.2l34.5-23.1c1.4-0.9,1.7-2.8,0.8-4.2c-0.9-1.4-2.8-1.7-4.2-0.8L327.3,245V128.5l-6.2,4.2c-0.5,0.3-1.1,0.5-1.7,0.5c-1,0-1.9-0.5-2.5-1.3c-0.9-1.4-0.6-3.2,0.8-4.2l9.5-6.4v0l19.4-13c1.4-0.9,1.7-2.8,0.8-4.2c-0.9-1.4-2.8-1.7-4.2-0.8L327.3,114v-7.7l-6.2,4.2c-0.5,0.3-1.1,0.5-1.7,0.5c-1,0-1.9-0.5-2.5-1.3c-0.9-1.4-0.6-3.2,0.8-4.2l9.5-6.4v0l27.5-18.5C356.2,79.7,356.6,77.8,355.7,76.5z M308.6,297.3c0,4.1-3.3,7.4-7.4,7.4H57.9c-4.1,0-7.4-3.3-7.4-7.4V54.1c0-4.1,3.3-7.4,7.4-7.4h243.2c4.1,0,7.4,3.3,7.4,7.4V297.3z M173.9,13.3c-1,0-1.9-0.5-2.5-1.3c-0.9-1.4-0.6-3.2,0.8-4.2L183,0.5c1.4-0.9,3.2-0.6,4.2,0.8c0.9,1.4,0.6,3.2-0.8,4.2l-10.9,7.3C175,13.1,174.4,13.3,173.9,13.3z M12.7,262.6c-1,0-1.9-0.5-2.5-1.3c-0.9-1.4-0.6-3.2,0.8-4.2l12.9-8.6c1.4-0.9,3.2-0.6,4.2,0.8c0.9,1.4,0.6,3.2-0.8,4.2l-12.9,8.6C13.8,262.5,13.2,262.6,12.7,262.6z M12.7,393.8c-1,0-1.9-0.5-2.5-1.3c-0.9-1.4-0.6-3.2,0.8-4.2l12.9-8.6c1.4-0.9,3.2-0.6,4.2,0.8c0.9,1.4,0.6,3.2-0.8,4.2l-12.9,8.6C13.8,393.6,13.2,393.8,12.7,393.8z M339.9,209.2c-1,0-1.9-0.5-2.5-1.3c-0.9-1.4-0.6-3.2,0.8-4.2l10.3-6.9c1.4-0.9,3.2-0.6,4.2,0.8c0.9,1.4,0.6,3.2-0.8,4.2l-10.3,6.9C341.1,209,340.5,209.2,339.9,209.2z M233.3,422.8c-1,0-1.9-0.5-2.5-1.3c-0.9-1.4-0.6-3.2,0.8-4.2l10.3-6.9c1.4-0.9,3.2-0.6,4.2,0.8c0.9,1.4,0.6,3.2-0.8,4.2l-10.3,6.9C234.5,422.6,233.9,422.8,233.3,422.8z M334.8,333.3c-1,0-1.9-0.5-2.5-1.3c-0.9-1.4-0.6-3.2,0.8-4.2l10.3-6.9c1.4-0.9,3.2-0.6,4.2,0.8c0.9,1.4,0.6,3.2-0.8,4.2l-10.3,6.9C336,333.2,335.4,333.3,334.8,333.3z"/>
<path id="CallToAction" class="text-color" d="M93.3,356.9c4.6-0.1,7-1.7,7-5c0-2.7-1.5-4.2-4.6-4.8c-1.4-0.2-3-0.4-4.7-0.7c-3.1-0.5-5.4-1.6-7-3.4c-1.6-1.8-2.5-4-2.5-6.6c0-3.1,1-5.6,3.1-7.5c2-1.9,4.8-2.8,8.5-2.9c4.4,0.1,8.3,1.3,11.5,3.7l-3,4.4c-2.7-1.8-5.6-2.7-8.8-2.7c-1.7,0-3,0.4-4.2,1.2c-1.2,0.9-1.8,2.1-1.8,3.9c0,1,0.4,2,1.2,2.8c0.8,0.8,2.1,1.4,3.8,1.8c1,0.2,2.3,0.4,4,0.6c3.3,0.5,5.8,1.7,7.4,3.6c1.6,1.9,2.4,4.1,2.4,6.6c-0.2,6.8-4.3,10.3-12.5,10.4c-5.3,0-9.8-1.6-13.6-4.9l3.5-4.1C86,355.7,89.4,356.9,93.3,356.9z M135.4,352.1c-0.8,3.3-2.3,5.8-4.5,7.6c-2.3,1.8-4.9,2.6-8,2.6c-2.8-0.1-5.1-0.7-7-2.1c-1.9-1.3-3.3-2.7-4.2-4.3c-0.3-0.5-0.5-1-0.7-1.5c-0.2-0.5-0.4-1.1-0.5-1.9c-0.2-1.4-0.4-4.2-0.4-8.3c0-4.1,0.1-6.9,0.4-8.3c0.3-1.4,0.7-2.5,1.2-3.4c0.9-1.6,2.2-3.1,4.2-4.4c1.9-1.3,4.2-2,7-2c3.4,0,6.2,1,8.4,3.1c2.2,2,3.5,4.5,4.1,7.5h-5.7c-0.4-1.4-1.2-2.7-2.4-3.7c-1.2-1-2.7-1.5-4.4-1.5c-1.3,0-2.4,0.3-3.3,0.8c-0.9,0.5-1.7,1.1-2.2,1.8c-0.7,0.8-1.2,1.8-1.4,3c-0.3,1.3-0.4,3.7-0.4,7.2c0,3.5,0.1,5.9,0.4,7.1c0.2,1.2,0.7,2.2,1.4,3c0.6,0.7,1.3,1.3,2.2,1.8c0.9,0.5,2,0.8,3.3,0.8c3,0,5.3-1.6,6.8-4.9H135.4z M157.5,354.1H144l-2.7,8h-5.7l12.9-35.6h4.5l12.9,35.6h-5.7L157.5,354.1z M155.9,349.3l-5.2-15.6h-0.1l-5.2,15.6H155.9z M169.7,326.4h5.1l16.1,25.3h0.1v-25.3h5.4V362h-5.1l-16.1-25.3h-0.1V362h-5.4V326.4z M215.9,326.4h5.1l10.2,23.2l10-23.2h5.1V362h-5.4v-22.2h-0.1l-7.4,17.1h-4.5l-7.4-17.1h-0.1V362h-5.4V326.4z M253.8,326.4h22.7v5.1h-17.3v10.2H274v4.8h-14.8v10.4h17.3v5.1h-22.7V326.4z"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 68. Shopping Bag Script Frame ──────────────────────────────────────
  {
    id: 'shopping-bag-frame',
    name: 'Shopping Bag',
    category: 'premium',
    hasBakedText: true,
    qrViewBox: { x: 35, y: 104, width: 250, height: 243 },
    textViewBox: { x: 35, y: 375, width: 250, height: 50 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="shopping-bag-frame" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" x="0px" y="0px" viewBox="0 0 312.6 448.8" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
    .shadow-35{opacity:0.35;fill:#FFFFFF;}
</style>
<path id="FrameBody" class="frame-color" d="M303.4,96.6c-0.2-8.8-7.5-15.9-16.3-15.9h-58V36.1c0-3.8-1.5-7.5-4.2-10.1L208.7,9.6C202.5,3.5,194.1,0,185.4,0h-58.2c-8.7,0-17.1,3.5-23.3,9.6L87.6,25.9c-2.7,2.7-4.2,6.3-4.2,10.1v44.7h-58c-8.8,0-16.1,7-16.3,15.9L0,432c-0.2,9.2,7.1,16.8,16.3,16.8h279.9c9.2,0,16.6-7.6,16.3-16.8L303.4,96.6z M113.5,30.1H199v50.6h-85.5V30.1z M285.3,347.3c0,4.1-3.3,7.4-7.4,7.4H34.7c-4.1,0-7.4-3.3-7.4-7.4V104c0-4.1,3.3-7.4,7.4-7.4h243.2c4.1,0,7.4,3.3,7.4,7.4V347.3z"/>
<path id="ShadowDarker" class="shadow-35" d="M199,30.1V16.9C199,7.6,191.5,0,182.1,0h-52.4c-8.9,0-16.2,7.3-16.2,16.2v13.9H199z"/>
<path id="CallToAction" class="text-color" d="M71.2,409.3c4.6-0.1,7-1.7,7-5c0-2.7-1.5-4.2-4.6-4.8c-1.4-0.2-3-0.4-4.7-0.7c-3.1-0.5-5.4-1.6-7-3.4s-2.5-4-2.5-6.6c0-3.1,1-5.6,3.1-7.5c2-1.9,4.8-2.8,8.5-2.9c4.4,0.1,8.3,1.3,11.5,3.7l-3,4.4c-2.7-1.8-5.6-2.7-8.8-2.7c-1.7,0-3,0.4-4.2,1.2c-1.2,0.9-1.8,2.1-1.8,3.9c0,1,0.4,2,1.2,2.8c0.8,0.8,2.1,1.4,3.8,1.8c1,0.2,2.3,0.4,4,0.6c3.3,0.5,5.8,1.7,7.4,3.6s2.4,4.1,2.4,6.6c-0.2,6.8-4.3,10.3-12.5,10.4c-5.3,0-9.8-1.6-13.6-4.9l3.5-4.1C63.9,408.1,67.2,409.3,71.2,409.3z M113.3,404.4c-0.8,3.3-2.3,5.8-4.5,7.6c-2.3,1.8-4.9,2.6-8,2.6c-2.8-0.1-5.1-0.7-7-2.1c-1.9-1.3-3.3-2.7-4.2-4.3c-0.3-0.5-0.5-1-0.7-1.5s-0.4-1.1-0.5-1.9c-0.2-1.4-0.4-4.2-0.4-8.3c0-4.1,0.1-6.9,0.4-8.3s0.7-2.5,1.2-3.4c0.9-1.6,2.2-3.1,4.2-4.4c1.9-1.3,4.2-2,7-2c3.4,0,6.2,1,8.4,3.1c2.2,2,3.5,4.5,4.1,7.5h-5.7c-0.4-1.4-1.2-2.7-2.4-3.7c-1.2-1-2.7-1.5-4.4-1.5c-1.3,0-2.4,0.3-3.3,0.8s-1.7,1.1-2.2,1.8c-0.7,0.8-1.2,1.7-1.4,3c-0.3,1.3-0.4,3.7-0.4,7.2s0.1,5.9,0.4,7.1c0.2,1.2,0.7,2.2,1.4,3c0.6,0.7,1.3,1.3,2.2,1.8c0.9,0.5,2,0.8,3.3,0.8c3,0,5.3-1.6,6.8-4.9L113.3,404.4L113.3,404.4z M135.3,406.5h-13.5l-2.7,8h-5.7l12.9-35.6h4.5l12.9,35.6H138L135.3,406.5z M133.8,401.7l-5.2-15.6h-0.1l-5.2,15.6H133.8z M147.6,378.8h5.1l16.1,25.3h0.1v-25.3h5.4v35.6h-5.1l-16.1-25.3H153v25.3h-5.4V378.8z M193.8,378.8h5.1l10.2,23.2l10-23.2h5.1v35.6h-5.4v-22.2h-0.1l-7.4,17.1h-4.5l-7.4-17.1h-0.1v22.2h-5.4v-35.6H193.8z M231.7,378.8h22.7v5.1h-17.3v10.2h14.8v4.8h-14.8v10.4h17.3v5.1h-22.7V378.8z"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 69. Bold Scan Script Frame ─────────────────────────────────────────
  {
    id: 'bold-scan-frame',
    name: 'Bold Scan',
    category: 'premium',
    hasBakedText: true,
    qrViewBox: { x: 18, y: 18, width: 250, height: 243 },
    textViewBox: { x: 18, y: 290, width: 250, height: 60 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="bold-scan-frame" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" x="0px" y="0px" viewBox="0 0 279.1 355.1" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
</style>
<path id="FrameBody" class="frame-color" d="M265.4,0H13.7C6.1,0,0,6.1,0,13.7v251.6c0,7.6,6.2,13.7,13.7,13.7h251.6c7.6,0,13.7-6.1,13.8-13.6V13.7C279.1,6.1,272.9,0,265.4,0z M268.5,261.1c0,4.1-3.3,7.4-7.4,7.4H17.9c-4.1,0-7.4-3.3-7.4-7.4V17.9c0-4.1,3.3-7.4,7.4-7.4h243.2c4.1,0,7.4,3.3,7.4,7.4V261.1z"/>
<path id="CallToAction" class="frame-color" d="M19.4,347.5c6.5-0.1,9.9-2.4,10-7c0-3.8-2.1-6-6.6-6.8c-2-0.3-4.3-0.6-6.7-0.9c-4.3-0.7-7.6-2.3-9.9-4.8c-2.3-2.6-3.5-5.7-3.5-9.3c0-4.4,1.5-8,4.4-10.7c2.8-2.7,6.9-4,12.1-4.1c6.3,0.1,11.7,1.9,16.4,5.2l-4.3,6.3c-3.8-2.5-7.9-3.8-12.5-3.9c-2.4,0-4.3,0.6-5.9,1.8c-1.6,1.2-2.5,3-2.5,5.5c0,1.5,0.6,2.8,1.7,3.9c1.1,1.2,2.9,2,5.4,2.5c1.4,0.2,3.3,0.5,5.7,0.8c4.7,0.6,8.2,2.3,10.5,5.1c2.2,2.7,3.4,5.8,3.4,9.4c-0.3,9.6-6.2,14.5-17.7,14.7c-7.5,0-13.9-2.3-19.3-6.9l5-5.7C9.1,345.8,13.9,347.4,19.4,347.5z M79.1,340.6c-1.1,4.7-3.2,8.3-6.3,10.8c-3.2,2.5-7,3.7-11.4,3.7c-4-0.1-7.3-1.1-9.9-2.9c-2.7-1.8-4.7-3.8-5.9-6.2c-0.4-0.8-0.7-1.5-1-2.2s-0.5-1.6-0.7-2.7c-0.3-2-0.5-5.9-0.5-11.7c0-5.9,0.2-9.8,0.5-11.8c0.4-2,0.9-3.6,1.7-4.8c1.2-2.3,3.2-4.4,5.9-6.2c2.7-1.8,6-2.8,9.9-2.8c4.9,0,8.8,1.5,11.9,4.3c3.1,2.9,5,6.4,5.8,10.6h-8c-0.6-2-1.8-3.8-3.4-5.2c-1.7-1.4-3.8-2.1-6.2-2.1c-1.8,0-3.3,0.4-4.6,1.1s-2.4,1.6-3.2,2.6c-1,1.1-1.6,2.5-2,4.2c-0.4,1.8-0.6,5.2-0.6,10.1c0,5,0.2,8.3,0.6,10.1c0.3,1.8,1,3.2,2,4.3c0.8,1,1.9,1.9,3.2,2.5c1.3,0.8,2.8,1.1,4.6,1.1c4.3,0,7.5-2.3,9.6-6.9h8V340.6z M110.4,343.4H91.3l-3.9,11.3h-8.1l18.3-50.4h6.4l18.3,50.4h-8.1L110.4,343.4z M108.2,336.7l-7.3-22h-0.1l-7.3,22H108.2z M127.8,304.3h7.2l22.8,35.8h0.1v-35.8h7.6v50.4h-7.2l-22.8-35.8h-0.1v35.8h-7.6C127.8,354.7,127.8,304.3,127.8,304.3z M193.2,304.3h7.2l14.5,32.9l14.2-32.9h7.2v50.4h-7.6v-31.4h-0.2l-10.6,24.2h-6.4l-10.6-24.2h-0.1v31.4h-7.6L193.2,304.3L193.2,304.3z M246.9,304.3h32.2v7.2h-24.6v14.4h21v6.8h-21v14.8h24.6v7.2h-32.2L246.9,304.3L246.9,304.3z"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 70. Bottom Script Frame ─────────────────────────────────────────────
  {
    id: 'bottom-script-frame',
    name: 'Bottom Script',
    category: 'premium',
    hasBakedText: true,
    qrViewBox: { x: 18, y: 26, width: 242, height: 242 },
    textViewBox: { x: 18, y: 285, width: 245, height: 55 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="bottom-script-frame" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" x="0px"
     y="0px" viewBox="0 0 279.1 346.6" style="enable-background:new 0 0 279.1 346.6;" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
</style>

<path id="FrameBody" class="frame-color" d="M13.7,346.6h251.7c7.6,0,13.7-6.2,13.7-13.7V13.7c0-7.6-6.2-13.7-13.7-13.7H13.8C6.2,0,0.1,6.2,0,13.7
    v319.2C0,340.5,6.2,346.6,13.7,346.6z M10.6,17.9c0-4.1,3.3-7.4,7.4-7.4h243.2c4.1,0,7.4,3.3,7.4,7.4v243.3c0,4.1-3.3,7.4-7.4,7.4
    H18c-4.1,0-7.4-3.3-7.4-7.4V17.9z"/>

<path id="CallToAction" class="text-color" d="M54.9,320.2c4.6-0.1,7-1.7,7-5c0-2.7-1.5-4.2-4.6-4.8c-1.4-0.2-3-0.4-4.7-0.7
    c-3.1-0.5-5.4-1.6-7-3.4s-2.5-4-2.5-6.6c0-3.1,1-5.6,3.1-7.5c2-1.9,4.8-2.8,8.5-2.9c4.4,0.1,8.3,1.3,11.5,3.7l-3,4.4
    c-2.7-1.8-5.6-2.7-8.8-2.7c-1.7,0-3,0.4-4.2,1.2c-1.2,0.9-1.8,2.1-1.8,3.9c0,1,0.4,2,1.2,2.8s2.1,1.4,3.8,1.8c1,0.2,2.3,0.4,4,0.6
    c3.3,0.5,5.8,1.7,7.4,3.6s2.4,4.1,2.4,6.6c-0.2,6.8-4.3,10.3-12.5,10.4c-5.3,0-9.8-1.6-13.6-4.9l3.5-4.1
    C47.6,319,51,320.2,54.9,320.2z M96.9,315.4c-0.8,3.3-2.3,5.8-4.5,7.6c-2.3,1.8-4.9,2.6-8,2.6c-2.8-0.1-5.1-0.7-7-2.1
    c-1.9-1.3-3.3-2.7-4.2-4.3c-0.3-0.5-0.5-1-0.7-1.5s-0.4-1.1-0.5-1.9c-0.2-1.4-0.4-4.2-0.4-8.3c0-4.1,0.1-6.9,0.4-8.3
    s0.7-2.5,1.2-3.4c0.9-1.6,2.2-3.1,4.2-4.4c1.9-1.3,4.2-2,7-2c3.4,0,6.2,1,8.4,3.1c2.2,2,3.5,4.5,4.1,7.5h-5.7
    c-0.4-1.4-1.2-2.7-2.4-3.7s-2.7-1.5-4.4-1.5c-1.3,0-2.4,0.3-3.3,0.8s-1.7,1.1-2.2,1.8c-0.7,0.8-1.2,1.8-1.4,3
    c-0.3,1.3-0.4,3.7-0.4,7.2s0.1,5.9,0.4,7.1c0.2,1.2,0.7,2.2,1.4,3c0.6,0.7,1.3,1.3,2.2,1.8s2,0.8,3.3,0.8c3,0,5.3-1.6,6.8-4.9
    L96.9,315.4L96.9,315.4z M119.1,317.4h-13.5l-2.7,8h-5.7l12.9-35.6h4.5l12.9,35.6h-5.7L119.1,317.4z M117.4,312.6l-5.2-15.6h-0.1
    l-5.2,15.6H117.4z M131.2,289.7h5.1l16.1,25.3h0.1v-25.3h5.4v35.6h-5.1l-16-25.3h-0.1v25.3h-5.4v-35.6H131.2z M177.4,289.7h5.1
    l10.2,23.2l10-23.2h5.1v35.6h-5.4v-22.2h-0.1l-7.4,17.1h-4.5l-7.4-17.1h0v22.2h-5.4v-35.6H177.4z M215.3,289.7H238v5.1h-17.3V305
    h14.8v4.8h-14.8v10.4H238v5.1h-22.7V289.7z"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 71. Bubble Script Frame ──────────────────────────────────────────────
  {
    id: 'bubble-script-frame',
    name: 'Bubble Script',
    category: 'premium',
    hasBakedText: true,
    qrViewBox: { x: 18, y: 140, width: 242, height: 242 },
    textViewBox: { x: 18, y: 18, width: 245, height: 50 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="bubble-script-frame" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" x="0px"
     y="0px" viewBox="0 0 279 401.2" style="enable-background:new 0 0 279 401.2;" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
</style>

<path id="FrameBody" class="frame-color" d="M265.4,122.1H13.7c-7.6,0-13.7,6.2-13.7,13.7v251.7c0,7.6,6.2,13.7,13.7,13.7h251.6
    c7.6,0,13.7-6.2,13.8-13.7V135.8C279.1,128.2,272.9,122.1,265.4,122.1z M12.5,0h253.7c6.8,0,12.4,5.5,12.4,12.4v55.7
    c0,6.8-5.5,12.4-12.4,12.4h-37.9l-18.8,28.8c-1.2,1.2-3.2,1.2-4.4,0l-18.8-28.8H12.5c-6.8,0-12.4-5.5-12.4-12.4V12.4
    C0.1,5.5,5.6,0,12.5,0z M268.5,383.3c0,4.1-3.3,7.4-7.4,7.4H17.9c-4.1,0-7.4-3.3-7.4-7.4V140c0-4.1,3.3-7.4,7.4-7.4h243.2
    c4.1,0,7.4,3.3,7.4,7.4V383.3z"/>

<path id="CallToAction" class="text-color" d="M54.4,51.7c4.6-0.1,7-1.7,7-5c0-2.7-1.5-4.2-4.6-4.8c-1.4-0.2-3-0.4-4.7-0.7
    c-3.1-0.5-5.4-1.6-7-3.4c-1.6-1.8-2.5-4-2.5-6.6c0-3.1,1-5.6,3.1-7.5c2-1.9,4.8-2.8,8.5-2.9c4.4,0.1,8.3,1.3,11.5,3.7l-3,4.4
    c-2.7-1.8-5.6-2.7-8.8-2.7c-1.7,0-3,0.4-4.2,1.2c-1.2,0.9-1.8,2.1-1.8,3.9c0,1,0.4,2,1.2,2.8s2.1,1.4,3.8,1.8c1,0.2,2.3,0.4,4,0.6
    c3.3,0.5,5.8,1.7,7.4,3.6c1.6,1.9,2.4,4.1,2.4,6.6c-0.2,6.8-4.3,10.3-12.5,10.4c-5.3,0-9.8-1.6-13.6-4.9l3.5-4.1
    C47.1,50.5,50.5,51.7,54.4,51.7z M96.5,46.9c-0.8,3.3-2.3,5.8-4.5,7.6c-2.3,1.8-4.9,2.6-8,2.6c-2.8-0.1-5.1-0.7-7-2.1
    c-1.9-1.3-3.3-2.7-4.2-4.3c-0.3-0.5-0.5-1-0.7-1.5s-0.4-1.1-0.5-1.9c-0.2-1.4-0.4-4.2-0.4-8.3s0.1-6.9,0.4-8.3s0.7-2.5,1.2-3.4
    c0.9-1.6,2.2-3.1,4.2-4.4c1.9-1.3,4.2-2,7-2c3.4,0,6.2,1,8.4,3.1c2.2,2,3.5,4.5,4.1,7.5h-5.7c-0.4-1.4-1.2-2.7-2.4-3.7
    c-1.2-1-2.7-1.5-4.4-1.5c-1.3,0-2.4,0.3-3.3,0.8s-1.7,1.1-2.2,1.8c-0.7,0.8-1.2,1.7-1.4,3c-0.3,1.3-0.4,3.7-0.4,7.2s0.1,5.9,0.4,7.1
    c0.2,1.2,0.7,2.2,1.4,3c0.6,0.7,1.3,1.3,2.2,1.8c0.9,0.5,2,0.8,3.3,0.8c3,0,5.3-1.6,6.8-4.9C90.8,46.9,96.5,46.9,96.5,46.9z
     M118.5,48.9H105l-2.7,8h-5.7l12.9-35.6h4.5l13,35.5h-5.7L118.5,48.9z M117,44.1l-5.2-15.6h-0.1l-5.2,15.6H117z M130.8,21.2h5.1
    L152,46.5h0.1V21.2h5.4v35.6h-5.1l-16.1-25.3h-0.1v25.3h-5.4L130.8,21.2L130.8,21.2z M177,21.2h5.1l10.2,23.2l10-23.2h5.1v35.6H202
    V34.6h-0.1l-7.4,17.1H190l-7.4-17.1h-0.1v22.2H177V21.2z M214.9,21.2h22.7v5.1h-17.3v10.2h14.8v4.8h-14.8v10.4h17.3v5.1h-22.7V21.2z
    "/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 72. Bottom Tooltip Script Frame ──────────────────────────────────────
  {
    id: 'bottom-tooltip-script-frame',
    name: 'Bottom Tooltip Script',
    category: 'premium',
    hasBakedText: true,
    qrViewBox: { x: 18, y: 26, width: 242, height: 242 },
    textViewBox: { x: 18, y: 320, width: 245, height: 60 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="bottom-tooltip-script-frame" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"
     x="0px" y="0px" viewBox="0 0 279 401.3" style="enable-background:new 0 0 279 401.3;" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
</style>

<path id="FrameBody" class="frame-color" d="M13.7,279.1h251.7c7.6,0,13.7-6.2,13.7-13.7V13.7c0-7.6-6.2-13.7-13.7-13.7H13.8C6.2,0,0.1,6.2,0,13.7v251.7
    C0,273,6.2,279.1,13.7,279.1z M10.6,17.9c0-4.1,3.3-7.4,7.4-7.4h243.2c4.1,0,7.4,3.3,7.4,7.4v243.3c0,4.1-3.3,7.4-7.4,7.4H18
    c-4.1,0-7.4-3.3-7.4-7.4V17.9z M266.2,401.3H12.5c-6.8,0-12.4-5.5-12.4-12.4v-55.7c0-6.8,5.5-12.4,12.4-12.4h94.6
    c0.8,0,1.6-0.3,2.2-0.9l27.8-27.8c1.2-1.2,3.2-1.2,4.4,0l27.8,27.8c0.6,0.6,1.4,0.9,2.2,0.9h94.6c6.8,0,12.4,5.5,12.4,12.4v55.7
    C278.6,395.7,273,401.3,266.2,401.3z"/>

<path id="CallToAction" class="text-color" d="M55.3,376c4.6-0.1,7-1.7,7-5c0-2.7-1.5-4.2-4.6-4.8c-1.4-0.2-3-0.4-4.7-0.7
    c-3.1-0.5-5.4-1.6-7-3.4s-2.5-4-2.5-6.6c0-3.1,1-5.6,3.1-7.5c2-1.9,4.8-2.8,8.5-2.9c4.4,0.1,8.3,1.3,11.5,3.7l-3,4.4
    c-2.7-1.8-5.6-2.7-8.8-2.7c-1.7,0-3,0.4-4.2,1.2c-1.2,0.9-1.8,2.1-1.8,3.9c0,1,0.4,2,1.2,2.8s2.1,1.4,3.8,1.8c1,0.2,2.3,0.4,4,0.6
    c3.3,0.5,5.8,1.7,7.4,3.6s2.4,4.1,2.4,6.6c-0.2,6.8-4.3,10.3-12.5,10.4c-5.3,0-9.8-1.6-13.6-4.9l3.5-4.1C48,374.8,51.4,376,55.3,376
    z M97.4,371.2c-0.8,3.3-2.3,5.8-4.5,7.6c-2.3,1.8-4.9,2.6-8,2.6c-2.8-0.1-5.1-0.7-7-2.1c-1.9-1.3-3.3-2.7-4.2-4.3
    c-0.3-0.5-0.5-1-0.7-1.5s-0.4-1.1-0.5-1.9c-0.2-1.4-0.4-4.2-0.4-8.3c0-4.1,0.1-6.9,0.4-8.3s0.7-2.5,1.2-3.4c0.9-1.6,2.2-3.1,4.2-4.4
    c1.9-1.3,4.2-2,7-2c3.4,0,6.2,1,8.4,3.1c2.2,2,3.5,4.5,4.1,7.5h-5.7c-0.4-1.4-1.2-2.7-2.4-3.7c-1.2-1-2.7-1.5-4.4-1.5
    c-1.3,0-2.4,0.3-3.3,0.8s-1.7,1.1-2.2,1.8c-0.7,0.8-1.2,1.7-1.4,3c-0.3,1.3-0.4,3.7-0.4,7.2s0.1,5.9,0.4,7.1c0.2,1.2,0.7,2.2,1.4,3
    c0.6,0.7,1.3,1.3,2.2,1.8c0.9,0.5,2,0.8,3.3,0.8c3,0,5.3-1.6,6.8-4.9C91.7,371.2,97.4,371.2,97.4,371.2z M119.4,373.2h-13.5l-2.7,8
    h-5.7l12.9-35.6h4.5l13,35.5h-5.7L119.4,373.2z M117.9,368.4l-5.2-15.6h-0.1l-5.2,15.6H117.9z M131.7,345.5h5.1l16.1,25.3h0.1v-25.3
    h5.4v35.6h-5.1l-16.1-25.3h-0.1v25.3h-5.4V345.5L131.7,345.5z M177.9,345.5h5.1l10.2,23.2l10-23.2h5.1v35.6h-5.4v-22.2h-0.1
    l-7.4,17.1h-4.5l-7.4-17.1h-0.1v22.2h-5.5L177.9,345.5L177.9,345.5z M215.8,345.5h22.7v5.1h-17.3v10.2H236v4.8h-14.8V376h17.3v5.1
    h-22.7V345.5z"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 73. Video Script Frame ───────────────────────────────────────────────
  {
    id: 'video-script-frame',
    name: 'Video Script',
    category: 'premium',
    hasBakedText: true,
    qrViewBox: { x: 18, y: 18, width: 242, height: 242 },
    textViewBox: { x: 76, y: 310, width: 200, height: 30 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="video-script-frame" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" x="0px"
     y="0px" viewBox="0 0 279 361.7" style="enable-background:new 0 0 279 361.7;" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
    .icon-color{fill:#000000;opacity:1;}
    .icon-black{fill:#000000;opacity:0}

    .circle-color{fill:#FFFFFF;}
    .circle-color-black{fill:#FFFFFF;}
    .circle-outline{fill:#000000;opacity:0}

    .show_on_light{opacity:0;}
    .hide_on_light{opacity:1;}
</style>

<path id="FrameBody" class="frame-color" d="M243.1,289.8H35.9c-19.8,0-35.9,16.1-35.9,36l0,0c0,19.8,16.1,35.9,35.9,35.9H243
    c19.8,0,35.9-16.1,35.9-35.9l0,0C279,305.9,262.9,289.8,243.1,289.8L243.1,289.8z M265.3,0H13.7C6.1,0,0,6.1,0,13.7v251.7
    c0,7.5,6.1,13.7,13.7,13.7h251.7c7.5,0,13.7-6.1,13.7-13.7V13.7C279,6.1,272.9,0,265.3,0z M268.5,261.1c0,4.1-3.3,7.4-7.4,7.4H17.9
    c-4.1,0-7.4-3.3-7.4-7.4V17.9c0-4.1,3.3-7.4,7.4-7.4h243.2c4.1,0,7.4,3.3,7.4,7.4V261.1z"/>
<path id="IconCircle" class="circle-color show_on_light" d="M35.9,297.2c-15.8,0-28.5,12.7-28.5,28.5s12.7,28.5,28.5,28.5s28.5-12.7,28.5-28.5
    C64.4,310,51.7,297.2,35.9,297.2z"/>
<path id="IconCircle" class="circle-color-black hide_on_light" d="M35.9,297.2c-15.8,0-28.5,12.7-28.5,28.5s12.7,28.5,28.5,28.5s28.5-12.7,28.5-28.5
    C64.4,310,51.7,297.2,35.9,297.2z"/>
<path id="IconCircleOutline"  class="circle-outline show_on_light" d="M35.9,299.2c14.6,0,26.5,11.9,26.5,26.5s-11.9,26.5-26.5,26.5S9.4,340.3,9.4,325.7
    S21.3,299.2,35.9,299.2 M35.9,297.2c-15.8,0-28.5,12.7-28.5,28.5s12.7,28.5,28.5,28.5s28.5-12.7,28.5-28.5
    C64.4,310,51.7,297.2,35.9,297.2L35.9,297.2z"/>
<path id="PlayIcon" class="icon-color hide_on_light" d="M23.6,325.7V311c0-1.2,1.3-1.9,2.3-1.3l12.8,7.4l12.8,7.3c1,0.6,1,2.1,0,2.6l-12.8,7.4l-12.8,7.4
    c-1,0.6-2.3-0.1-2.3-1.3C23.6,340.4,23.6,325.7,23.6,325.7z"/>
<path id="PlayIconBlack" class="icon-black show_on_light" d="M23.6,325.7V311c0-1.2,1.3-1.9,2.3-1.3l12.8,7.4l12.8,7.3c1,0.6,1,2.1,0,2.6l-12.8,7.4l-12.8,7.4
    c-1,0.6-2.3-0.1-2.3-1.3C23.6,340.4,23.6,325.7,23.6,325.7z"/>
    
<path id="CallToAction" class="text-color" d="M78.7,313.9h3.8l3.7,16.7h0.1l4.6-16.7h2.6l4.5,16.7h0l3.7-16.7h3.8l-5.9,23.5h-3l-4.5-16.9
    H92l-4.5,16.9h-3L78.7,313.9z M119.1,332.2h-8.9l-1.8,5.3h-3.8l8.5-23.5h3l8.5,23.5h-3.8L119.1,332.2z M118.1,329l-3.4-10.3h-0.1
    l-3.4,10.3H118.1z M128.7,317.1h-6.4v-3.2h16.4v3.2h-6.4v20.3h-3.6V317.1z M157.1,330.8c-0.5,2.2-1.5,3.9-2.9,5
    c-1.5,1.2-3.3,1.7-5.3,1.7c-1.8,0-3.4-0.5-4.6-1.4c-1.3-0.8-2.2-1.8-2.7-2.9c-0.2-0.4-0.3-0.7-0.5-1c-0.1-0.3-0.2-0.8-0.3-1.3
    c-0.2-0.9-0.2-2.8-0.2-5.4c0-2.7,0.1-4.6,0.2-5.5c0.2-0.9,0.4-1.7,0.8-2.2c0.6-1.1,1.5-2.1,2.7-2.9c1.2-0.9,2.8-1.3,4.6-1.3
    c2.3,0,4.1,0.7,5.5,2s2.3,3,2.7,4.9h-3.8c-0.3-0.9-0.8-1.8-1.6-2.4s-1.8-1-2.9-1c-0.8,0-1.6,0.2-2.2,0.5c-0.6,0.3-1.1,0.7-1.5,1.2
    c-0.5,0.5-0.8,1.2-0.9,2c-0.2,0.8-0.3,2.4-0.3,4.7s0.1,3.9,0.3,4.7c0.2,0.8,0.5,1.5,0.9,2s0.9,0.9,1.5,1.2c0.6,0.4,1.3,0.5,2.2,0.5
    c2,0,3.5-1.1,4.5-3.2L157.1,330.8L157.1,330.8z M172.5,327.1h-9.3v10.3h-3.6v-23.5h3.6V324h9.3v-10.1h3.6v23.5h-3.6V327.1z
     M188.9,313.9h3.4l10.6,16.7h0.1v-16.7h3.6v23.5h-3.4l-10.6-16.7h-0.1v16.7h-3.6V313.9z M210.7,325.7c0-2.7,0.1-4.6,0.2-5.5
    c0.2-0.9,0.4-1.7,0.8-2.2c0.6-1.1,1.5-2.1,2.7-2.9c1.2-0.9,2.8-1.3,4.6-1.3c1.9,0,3.4,0.5,4.7,1.3c1.2,0.8,2.1,1.8,2.7,2.9
    c0.4,0.6,0.7,1.3,0.8,2.2c0.1,0.9,0.2,2.8,0.2,5.5s-0.1,4.5-0.2,5.4c-0.2,0.9-0.4,1.7-0.8,2.3c-0.5,1.1-1.4,2-2.7,2.9
    c-1.2,0.9-2.8,1.3-4.7,1.4c-1.8,0-3.4-0.5-4.6-1.4c-1.3-0.8-2.2-1.8-2.7-2.9c-0.2-0.4-0.3-0.7-0.5-1c-0.1-0.3-0.2-0.8-0.3-1.3
    C210.7,330.2,210.7,328.3,210.7,325.7z M214.2,325.7c0,2.3,0.1,3.9,0.3,4.7c0.2,0.8,0.5,1.5,0.9,2s0.9,0.9,1.5,1.2
    c0.6,0.4,1.3,0.5,2.2,0.5c0.8,0,1.6-0.2,2.2-0.5c0.6-0.3,1.1-0.7,1.4-1.2c0.5-0.5,0.8-1.2,1-2s0.2-2.4,0.2-4.7s-0.1-3.9-0.2-4.7
    c-0.2-0.8-0.5-1.4-1-2c-0.4-0.5-0.8-0.9-1.4-1.2c-0.6-0.3-1.4-0.5-2.2-0.5s-1.6,0.2-2.2,0.5c-0.6,0.3-1.1,0.7-1.5,1.2
    c-0.5,0.5-0.8,1.2-0.9,2C214.3,321.8,214.2,323.4,214.2,325.7z M228.9,313.9h3.8l3.7,16.7h0.1l4.6-16.7h2.6l4.5,16.7h0.1l3.7-16.7
    h3.8l-5.9,23.5h-3l-4.5-16.9h-0.1l-4.5,16.9h-3L228.9,313.9z"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 74. Gift Script Frame ────────────────────────────────────────────────
  {
    id: 'gift-script-frame',
    name: 'Gift Script',
    category: 'premium',
    hasBakedText: true,
    qrViewBox: { x: 41, y: 207, width: 250, height: 242 },
    textViewBox: { x: 41, y: 115, width: 220, height: 40 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="gift-script-frame" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" x="0px" y="0px"
     viewBox="0 0 324.6 467.9" style="enable-background:new 0 0 324.6 467.9;" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
    .shadow-35{opacity:0.35;fill:#FFFFFF;}
</style>

<path id="FrameBody" class="frame-color" d="M310.4,94h-73c73.5-25.8,65-43.8,65-43.8c-20.6-46-32.3-48-32.3-48C235.8-14.5,178,68.8,178,68.8v0.1
    c-4.6-2.7-9.9-4.3-15.7-4.3s-11.1,1.6-15.7,4.3v-0.1c0,0-57.8-83.3-92.1-66.6c0,0-11.8,2-32.3,48c0,0-8.5,18,65,43.8h-73
    C6.3,94,0,100.4,0,108.2v57.4c0,6.8,5.6,12.4,12.4,12.4h10.4v276.3c0,7.5,6.1,13.7,13.7,13.7h251.7c7.5,0,13.7-6.1,13.7-13.7V177.9
    h10.4c6.8,0,12.4-5.6,12.4-12.4v-57.4C324.6,100.4,318.2,94,310.4,94z M291.3,450c0,4.1-3.3,7.4-7.4,7.4H40.7
    c-4.1,0-7.4-3.3-7.4-7.4V206.8c0-4.1,3.3-7.4,7.4-7.4h243.2c4.1,0,7.4,3.3,7.4,7.4V450z"/>
<path id="ShadowDarker" class="shadow-35" d="M301.8,177.9v10.9h-279v-10.9H301.8z M112.2,94h19.5c-13.2-8.3-88-54.6-97-46.4
    C25.9,55.7,96.8,87.3,112.2,94z M192.9,94c13.2-8.3,88-54.6,97-46.4c8.8,8.1-62.1,39.7-77.4,46.4H192.9z M131.5,94
    c0.7-16.3,14.1-29.4,30.6-29.4s30,13.1,30.6,29.4H131.5z"/>

<path id="CallToAction" class="text-color" d="M77.1,148.1c4.6-0.1,7-1.7,7-5c0-2.7-1.5-4.2-4.6-4.8c-1.4-0.2-3-0.4-4.7-0.7
    c-3.1-0.5-5.4-1.6-7-3.4c-1.6-1.8-2.5-4-2.5-6.6c0-3.1,1-5.6,3.1-7.5c2-1.9,4.8-2.8,8.5-2.9c4.4,0.1,8.3,1.3,11.5,3.7l-3,4.4
    c-2.7-1.8-5.6-2.7-8.8-2.7c-1.7,0-3,0.4-4.2,1.2c-1.2,0.9-1.8,2.1-1.8,3.9c0,1,0.4,2,1.2,2.8c0.8,0.8,2.1,1.4,3.8,1.8
    c1,0.2,2.3,0.4,4,0.6c3.3,0.5,5.8,1.7,7.4,3.6c1.6,1.9,2.4,4.1,2.4,6.6c-0.2,6.8-4.3,10.3-12.5,10.4c-5.3,0-9.8-1.6-13.6-4.9
    l3.5-4.1C69.9,146.9,73.2,148,77.1,148.1z M119.3,143.2c-0.8,3.3-2.3,5.8-4.5,7.6c-2.3,1.8-4.9,2.6-8,2.6c-2.8-0.1-5.1-0.7-7-2.1
    c-1.9-1.3-3.3-2.7-4.2-4.3c-0.3-0.5-0.5-1-0.7-1.5s-0.4-1.1-0.5-1.9c-0.2-1.4-0.4-4.2-0.4-8.3s0.1-6.9,0.4-8.3
    c0.3-1.4,0.7-2.5,1.2-3.4c0.9-1.6,2.2-3.1,4.2-4.4c1.9-1.3,4.2-2,7-2c3.4,0,6.2,1,8.4,3.1c2.2,2,3.5,4.5,4.1,7.5h-5.7
    c-0.4-1.4-1.2-2.7-2.4-3.7c-1.2-1-2.7-1.5-4.4-1.5c-1.3,0-2.4,0.3-3.3,0.8s-1.7,1.1-2.2,1.8c-0.7,0.8-1.2,1.7-1.4,3
    c-0.3,1.3-0.4,3.7-0.4,7.2s0.1,5.9,0.4,7.1c0.2,1.2,0.7,2.2,1.4,3c0.6,0.7,1.3,1.3,2.2,1.8c0.9,0.5,2,0.8,3.3,0.8
    c3,0,5.3-1.6,6.8-4.9L119.3,143.2L119.3,143.2z M141.3,145.2h-13.5l-2.7,8h-5.7l12.9-35.6h4.5l12.9,35.6H144L141.3,145.2z
     M139.8,140.4l-5.2-15.6h-0.1l-5.2,15.6H139.8z M153.6,117.6h5.1l16.1,25.3h0.1v-25.3h5.4v35.6h-5.1l-16.1-25.3H159v25.3h-5.4V117.6
    z M199.8,117.6h5.1l10.2,23.2l10-23.2h5.1v35.6h-5.4V131h-0.1l-7.4,17.1h-4.5l-7.4-17.1h-0.1v22.2h-5.4v-35.6H199.8z M237.7,117.6
    h22.7v5.1h-17.3v10.2h14.8v4.8h-14.8v10.4h17.3v5.1h-22.7V117.6z"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 75. Coffee Script Frame ──────────────────────────────────────────────
  {
    id: 'coffee-script-frame',
    name: 'Coffee Script',
    category: 'premium',
    hasBakedText: true,
    qrViewBox: { x: 56, y: 118, width: 242, height: 242 },
    textViewBox: { x: 32, y: 455, width: 295, height: 60 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="coffee-script-frame" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" x="0px"
     y="0px" viewBox="0 0 406.2 514.3" style="enable-background:new 0 0 406.2 514.3;" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .shadow-35{opacity:0.35;fill:#FFFFFF;}
</style>

<path id="FrameBody" class="frame-color" d="M406.2,174.4c-0.6-45.5-37.4-82.2-83-82.6h-13.6v0L44.4,91.9c-8-0.1-14.4,6.3-14.4,14.3v261.2
    c0,15.8,12.8,28.5,28.5,28.5H8.7c-4.8,0-8.7,3.9-8.7,8.7v0c0,18.8,15.2,34,34,34h285.4c18.8,0,34-15.2,34-34l0,0
    c0-4.8-3.9-8.7-8.7-8.7h-49.8c15.8,0,28.5-12.8,28.5-28.5l0-108.1h0.1C369.8,258.6,406.8,220.7,406.2,174.4z M323.4,112.7
    c34.7,0,62.8,28.2,62.8,62.8c0,34.7-28.2,62.8-62.8,62.8V112.7z M305.6,360.1c0,4.1-3.3,7.4-7.4,7.4H55c-4.1,0-7.4-3.3-7.4-7.4
    V116.9c0-4.1,3.3-7.4,7.4-7.4h243.2c4.1,0,7.4,3.3,7.4,7.4V360.1z M176.7,79.5c-4.9,0-8.8-3.9-8.8-8.8c0-2,0.7-3.9,1.9-5.5
    c0.9-1.1,8.4-11.5,0.4-20.2c-14.7-16.1-6.6-34.5-0.2-41.9c3.2-3.7,8.7-4.2,12.4-1s4.2,8.7,1,12.4l0,0c-1.4,1.7-7.8,10.4-0.2,18.6
    c14.6,16,6.6,35.1,0.4,43C181.9,78.3,179.4,79.5,176.7,79.5z M119.8,79.5c-4.9,0-8.8-3.9-8.8-8.8c0-2,0.7-3.9,1.9-5.5
    c0.8-1.1,8.4-11.5,0.4-20.2c-14.8-16.1-6.6-34.5-0.2-41.9c3.2-3.7,8.7-4.2,12.4-1s4.2,8.7,1,12.4l0,0c-1.4,1.7-7.8,10.4-0.2,18.6
    c14.6,16,6.6,35.1,0.4,43C125,78.3,122.4,79.5,119.8,79.5z M233.6,79.5c-4.9,0-8.8-3.9-8.8-8.8c0-2,0.7-3.9,1.9-5.5
    c0.8-1.1,8.4-11.5,0.4-20.2c-14.7-16.1-6.6-34.5-0.2-41.9c3.3-3.6,8.8-3.9,12.4-0.6c3.5,3.1,3.9,8.4,1,12.1
    c-1.4,1.7-7.8,10.4-0.2,18.6c14.6,16,6.6,35.1,0.4,43C238.8,78.2,236.3,79.5,233.6,79.5z"/>

<path id="CallToAction" class="frame-color" d="M50.4,506.7c6.8-0.1,10.4-2.5,10.5-7.4c0-4-2.2-6.3-6.9-7.1c-2.1-0.3-4.5-0.6-7-0.9
    c-4.5-0.7-8-2.4-10.4-5c-2.4-2.7-3.7-6-3.7-9.8c0-4.6,1.6-8.4,4.6-11.2c2.9-2.8,7.3-4.2,12.7-4.3c6.6,0.1,12.3,2,17.2,5.5l-4.5,6.6
    c-4-2.6-8.3-4-13.1-4.1c-2.5,0-4.5,0.6-6.2,1.9s-2.6,3.2-2.6,5.8c0,1.6,0.6,2.9,1.8,4.1c1.2,1.3,3,2.1,5.7,2.6
    c1.5,0.2,3.5,0.5,6,0.8c4.9,0.6,8.6,2.4,11,5.4c2.3,2.8,3.6,6.1,3.6,9.9c-0.3,10.1-6.5,15.2-18.6,15.5c-7.9,0-14.6-2.4-20.3-7.3
    l5.3-6C39.5,505,44.6,506.6,50.4,506.7z M113.1,499.5c-1.2,4.9-3.4,8.7-6.6,11.4c-3.4,2.6-7.4,3.9-12,3.9c-4.2-0.1-7.7-1.2-10.4-3
    c-2.8-1.9-4.9-4-6.2-6.5c-0.4-0.8-0.7-1.6-1.1-2.3c-0.3-0.7-0.5-1.7-0.7-2.8c-0.3-2.1-0.5-6.2-0.5-12.3c0-6.2,0.2-10.3,0.5-12.4
    c0.4-2.1,0.9-3.8,1.8-5c1.3-2.4,3.4-4.6,6.2-6.5c2.8-1.9,6.3-2.9,10.4-2.9c5.2,0,9.3,1.6,12.5,4.5c3.3,3,5.3,6.7,6.1,11.1h-8.4
    c-0.6-2.1-1.9-4-3.6-5.5c-1.8-1.5-4-2.2-6.5-2.2c-1.9,0-3.5,0.4-4.8,1.2s-2.5,1.7-3.4,2.7c-1.1,1.2-1.7,2.6-2.1,4.4
    c-0.4,1.9-0.6,5.5-0.6,10.6c0,5.3,0.2,8.7,0.6,10.6c0.3,1.9,1.1,3.4,2.1,4.5c0.8,1.1,2,2,3.4,2.6c1.4,0.8,2.9,1.2,4.8,1.2
    c4.5,0,7.9-2.4,10.1-7.3h8.4V499.5z M146,502.4h-20.1l-4.1,11.9h-8.5l19.2-53h6.7l19.2,53H150L146,502.4z M143.7,495.4l-7.7-23.1
    h-0.1l-7.7,23.1H143.7z M164.3,461.3h7.6l24,37.6h0.1v-37.6h8v53h-7.6l-24-37.6h-0.1v37.6h-8C164.3,514.3,164.3,461.3,164.3,461.3z
     M233.1,461.3h7.6l15.2,34.6l14.9-34.6h7.6v53h-8v-33h-0.2L259,506.7h-6.7l-11.1-25.4H241v33h-8L233.1,461.3L233.1,461.3z
     M289.5,461.3h33.9v7.6h-25.9V484h22.1v7.1h-22.1v15.6h25.9v7.6h-33.9L289.5,461.3L289.5,461.3z"/>
<path id="ShadowDarker" class="shadow-35" d="M334,237.5v20.9c-3.4,0.5-6.9,0.8-10.4,0.8h-0.1l0-20.8C327,238.4,330.5,238.1,334,237.5z
     M323.4,112.7c3.6,0,7.2,0.3,10.6,0.9v-21c-3.5-0.5-7-0.8-10.6-0.8V112.7z M317.1,385.3H36.4c5.2,6.5,13.2,10.6,22.2,10.6h236.3
    C303.8,395.9,311.8,391.8,317.1,385.3z"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 76. Takeaway Delivery Script Frame ─────────────────────────────────────
  {
    id: 'takeaway-delivery-frame',
    name: 'Takeaway Delivery',
    category: 'premium',
    hasBakedText: true,
    qrViewBox: { x: 18, y: 18, width: 243, height: 243 },
    textViewBox: { x: 40, y: 283, width: 200, height: 45 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="takeaway-frame-02" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" x="0px"
     y="0px" viewBox="0 0 569.7 520.8" style="enable-background:new 0 0 569.7 520.8;" xml:space="preserve">
<style type="text/css"> 
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
    .shadow-35{opacity:0.35;fill:#FFFFFF;}
    .wheels-background{fill:#FFFFFF;}
</style>

<path id="FrameBody" class="frame-color" d="M481.9,355.5h-0.2c0.1-0.6,0-1.2-0.1-1.8l-25-116.4h20c2.8,0,5.1-2.3,5.1-5.1v-3.1
    c11.2-1.8,19.8-11.6,19.5-23.2c-0.3-11.4-8.7-20.7-19.5-22.4v-0.8c0-2.8-2.3-5.1-5.1-5.1h-63.3c-14.1,0-25.7,10.3-27.7,23.8h-23.9
    c-3.2,0-5.8,2.6-5.8,5.8s2.6,5.8,5.8,5.8h23.9c1.5,11.5,10.1,20.9,21.2,23.5v154.9c0,27-21.9,48.9-48.9,48.9h-38.7V308.9h2
    c11.1,0,20.1-9,20.1-20.1c0-11.1-9-20.1-20.1-20.1h-42.1v-255c0-7.6-6.2-13.7-13.7-13.7H13.8C6.2,0,0.1,6.2,0,13.7v319.2
    c0,7.6,6.2,13.7,13.7,13.7h104.4c-25.8,26.8-41.6,63.3-41.6,103.5v11.6c0,2.8,2.3,5.1,5.1,5.1h58.8c2.5,30.3,27.9,54,58.8,54
    c30.9,0,56.2-23.7,58.8-54h124.9c16.6,0,32.2-7,43.3-18.8c0.3,0.1,0.5,0.2,0.8,0.3c0.4,0.1,0.9,0.2,1.3,0.2H439
    c-1,4.3-1.5,8.7-1.5,13.3c0,32.6,26.4,59,59,59c32.6,0,59-26.4,59-59c0-4.6-0.5-9-1.5-13.3h10.6c2.8,0,5.1-2.3,5.1-5.1
    C569.7,394.8,530.4,355.5,481.9,355.5z M199.2,498.1c-18.4,0-33.5-13.6-36-31.3h12.2c1.2,5.9,4.6,11.4,10,15.1
    c11,7.6,26.2,4.8,33.8-6.2c1.9-2.8,3.1-5.8,3.8-8.9h12.2C232.7,484.5,217.6,498.1,199.2,498.1z M268.6,261.2c0,4.1-3.3,7.4-7.4,7.4
    H18c-4.1,0-7.4-3.3-7.4-7.4V17.9c0-4.1,3.3-7.4,7.4-7.4h243.2c4.1,0,7.4,3.3,7.4,7.4V261.2z M496.5,498.1
    c-20.1,0-36.3-16.2-36.3-36.3c0-4.6,0.9-9.1,2.5-13.3h13.5c-7.3,11-4.4,25.9,6.5,33.4c11,7.6,26.2,4.8,33.8-6.2
    c5.8-8.4,5.5-19.2,0.3-27.2h13.5c1.6,4.1,2.5,8.6,2.5,13.3C532.8,481.9,516.6,498.1,496.5,498.1z"/>

<path id="CallToAction" class="text-color" d="M54.9,320.2c4.6-0.1,7-1.7,7-5c0-2.7-1.5-4.2-4.6-4.8c-1.4-0.2-3-0.4-4.7-0.7
    c-3.1-0.5-5.4-1.6-7-3.4s-2.5-4-2.5-6.6c0-3.1,1-5.6,3.1-7.5c2-1.9,4.8-2.8,8.5-2.9c4.4,0.1,8.3,1.3,11.5,3.7l-3,4.4
    c-2.7-1.8-5.6-2.7-8.8-2.7c-1.7,0-3,0.4-4.2,1.2c-1.2,0.9-1.8,2.1-1.8,3.9c0,1,0.4,2,1.2,2.8s2.1,1.4,3.8,1.8c1,0.2,2.3,0.4,4,0.6
    c3.3,0.5,5.8,1.7,7.4,3.6c1.6,1.9,2.4,4.1,2.4,6.6c-0.2,6.8-4.3,10.3-12.5,10.4c-5.3,0-9.8-1.6-13.6-4.9l3.5-4.1
    C47.6,319,51,320.2,54.9,320.2z M96.9,315.4c-0.8,3.3-2.3,5.8-4.5,7.6c-2.3,1.8-4.9,2.6-8,2.6c-2.8-0.1-5.1-0.7-7-2.1
    c-1.9-1.3-3.3-2.7-4.2-4.3c-0.3-0.5-0.5-1-0.7-1.5s-0.4-1.1-0.5-1.9c-0.2-1.4-0.4-4.2-0.4-8.3c0-4.1,0.1-6.9,0.4-8.3
    s0.7-2.5,1.2-3.4c0.9-1.6,2.2-3.1,4.2-4.4c1.9-1.3,4.2-2,7-2c3.4,0,6.2,1,8.4,3.1c2.2,2,3.5,4.5,4.1,7.5h-5.7
    c-0.4-1.4-1.2-2.7-2.4-3.7s-2.7-1.5-4.4-1.5c-1.3,0-2.4,0.3-3.3,0.8s-1.7,1.1-2.2,1.8c-0.7,0.8-1.2,1.8-1.4,3
    c-0.3,1.3-0.4,3.7-0.4,7.2s0.1,5.9,0.4,7.1c0.2,1.2,0.7,2.2,1.4,3c0.6,0.7,1.3,1.3,2.2,1.8s2,0.8,3.3,0.8c3,0,5.3-1.6,6.8-4.9
    L96.9,315.4L96.9,315.4z M119.1,317.4h-13.5l-2.7,8h-5.7l12.9-35.6h4.5l12.9,35.6h-5.7L119.1,317.4z M117.4,312.6l-5.2-15.6h-0.1
    l-5.2,15.6H117.4z M131.2,289.7h5.1l16.1,25.3h0.1v-25.3h5.4v35.6h-5.1l-16-25.3h-0.1v25.3h-5.4v-35.6H131.2z M177.4,289.7h5.1
    l10.2,23.2l10-23.2h5.1v35.6h-5.4v-22.2h-0.1l-7.4,17.1h-4.5l-7.4-17.1l0,0v22.2h-5.4v-35.6H177.4z M215.3,289.7H238v5.1h-17.3V305
    h14.8v4.8h-14.8v10.4H238v5.1h-22.7V289.7z"/>
<path id="ShadowDarker" class="shadow-35" d="M481.1,357.3l-47,80.2c-10.7,18.1-30.2,29.3-51.2,29.3H275.1c2.8,0,5.1-2.3,5.1-5.1
    c-0.1-44.6-36.3-80.8-81-80.9c-44.7,0-80.9,36.3-80.9,80.9c0,2.8,2.3,5.1,5.1,5.1H81.6c-2.8,0-5.1-2.3-5.1-5.1v-11.6
    c0-40.2,15.9-76.6,41.6-103.5h147.3c7.6,0,13.7-6.2,13.7-13.7v-64.2h42.1c11.1,0,20.1,9,20.1,20.1c0,11.1-9,20.1-20.1,20.1h-2v131.4
    h38.7c27,0,48.9-21.9,48.9-48.9V236.5c-11.1-2.6-19.7-12-21.2-23.5h26c3.2,0,5.8-2.6,5.8-5.8s-2.6-5.8-5.8-5.8h-26
    c2-13.5,13.6-23.8,27.7-23.8h63.3c2.8,0,5.1,2.3,5.1,5.1v49.5c0,2.8-2.3,5.1-5.1,5.1h-20l25,116.4
    C481.9,355,481.7,356.3,481.1,357.3z M439,448.5c-1,4.3-1.5,8.7-1.5,13.3c0,32.6,26.4,59,59,59c32.6,0,59-26.4,59-59
    c0-4.6-0.5-9-1.5-13.3H439z M140.4,466.8c2.5,30.3,27.9,54,58.8,54c30.9,0,56.2-23.7,58.8-54H140.4z"/>
<path id="WheelsBackground" class="wheels-background" d="M532.8,461.8c0,20.1-16.2,36.3-36.3,36.3s-36.3-16.2-36.3-36.3c0-4.6,0.9-9.1,2.5-13.3
    h13.5c-7.3,11-4.4,25.9,6.5,33.4c11,7.6,26.2,4.8,33.8-6.2c5.8-8.4,5.5-19.2,0.3-27.2h13.5C531.9,452.6,532.8,457.1,532.8,461.8z
     M199.2,498.1c-18.4,0-33.5-13.6-36-31.3h12.2c1.2,5.9,4.6,11.4,10,15.1c11,7.6,26.2,4.8,33.8-6.2c1.9-2.8,3.1-5.8,3.8-8.9h12.2
    C232.7,484.5,217.6,498.1,199.2,498.1z"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 77. Chef Script Frame ──────────────────────────────────────────────────
  {
    id: 'chef-script-frame',
    name: 'Chef Script',
    category: 'premium',
    hasBakedText: true,
    qrViewBox: { x: 18, y: 210, width: 243, height: 243 },
    textViewBox: { x: 48, y: 480, width: 190, height: 38 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="chef-frame" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" x="0px" y="0px"
     viewBox="0 0 279.1 538.4" style="enable-background:new 0 0 279.1 538.4;" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
    .shadow-15{opacity:0.15;fill:#000000;}
    .shadow-35{opacity:0.35;fill:#FFFFFF;}
    .hat-background{fill:#FFFFFF;}
</style>
<path id="HatBackground" class="hat-background" d="M60.6,143.8c0.3,0,0.6,0,0.9,0v47.9h156v-47.8c28,0.1,50.9-22.5,51-50.6s-22.5-50.9-50.6-51
    c-6.9,0-13.7,1.4-20,4c-18-32.3-58.7-43.9-91-25.9c-11,6.1-19.9,15.1-26,26c-25.8-11-55.7,0.9-66.7,26.7c-2.7,6.4-4.2,13.2-4.2,20
    C10.1,121,32.6,143.7,60.6,143.8z"/>

<path id="FrameBody" class="frame-color" d="M265.4,191.8h-35.8v-37c33.8-7.3,55.4-40.7,48.1-74.6c-7.3-33.8-40.7-55.4-74.6-48.1
    c-4.8-6.5-10.4-12-16.8-16.8C151.2-10.4,101.9-2.9,76.1,32.1c-34-7.4-67.3,14.2-74.6,48.1c-7.4,33.9,14.2,67.3,48.1,74.6v37H13.8
    c-7.6,0-13.7,6.2-13.8,13.7v319.2c0,7.6,6.2,13.7,13.7,13.7h251.7c7.6,0,13.7-6.2,13.7-13.7V205.5
    C279.1,197.9,272.9,191.8,265.4,191.8z M60.6,143.8c-27.9-0.1-50.5-22.9-50.5-50.7c0-6.9,1.4-13.7,4.2-20
    c11-25.8,40.9-37.8,66.7-26.7c6.1-10.8,15-19.8,25.9-25.9c32.3-18,73-6.4,91,25.9c6.4-2.6,13.2-4,20-4c28.1,0.1,50.7,22.9,50.6,51
    s-23,50.7-51,50.6v47.8h-156v-47.9C61.2,143.8,60.9,143.8,60.6,143.8z M268.6,453c0,4.1-3.3,7.4-7.4,7.4H18c-4.1,0-7.4-3.3-7.4-7.4
    V209.7c0-4.1,3.3-7.4,7.4-7.4h243.2c4.1,0,7.4,3.3,7.4,7.4V453z M98.9,172c-3,0-5.6-2.5-5.6-5.6V151c0-3,2.5-5.6,5.6-5.6
    s5.6,2.5,5.6,5.6v15.4C104.5,169.5,102,172,98.9,172z M139.4,172c-3,0-5.6-2.5-5.6-5.6V151c0-3,2.5-5.6,5.6-5.6s5.6,2.5,5.6,5.6
    v15.4C145,169.5,142.6,172,139.4,172z M180,172c-3,0-5.6-2.5-5.6-5.6V151c0-3,2.5-5.6,5.6-5.6s5.6,2.5,5.6,5.6v15.4
    C185.6,169.5,183.1,172,180,172z"/>

<path id="ShadowDarker" class="shadow-35" d="M217.5,181.2h12.1v10.6H49.5v-10.6h12v10.5h156V181.2z"/>
<rect id="ShadowDark" x="61.5" y="181.2" class="shadow-15" width="156" height="10.5"/>
<path id="CallToAction" class="text-color" d="M54.9,512c4.6-0.1,7-1.7,7-5c0-2.7-1.5-4.2-4.6-4.8c-1.4-0.2-3-0.4-4.7-0.7
    c-3.1-0.5-5.4-1.6-7-3.4s-2.5-4-2.5-6.6c0-3.1,1-5.6,3.1-7.5c2-1.9,4.8-2.8,8.5-2.9c4.4,0.1,8.3,1.3,11.5,3.7l-3,4.4
    c-2.7-1.8-5.6-2.7-8.8-2.7c-1.7,0-3,0.4-4.2,1.2c-1.2,0.9-1.8,2.1-1.8,3.9c0,1,0.4,2,1.2,2.8s2.1,1.4,3.8,1.8c1,0.2,2.3,0.4,4,0.6
    c3.3,0.5,5.8,1.7,7.4,3.6s2.4,4.1,2.4,6.6c-0.2,6.8-4.3,10.3-12.5,10.4c-5.3,0-9.8-1.6-13.6-4.9l3.5-4.1C47.6,510.8,51,512,54.9,512
    z M96.9,507.2c-0.8,3.3-2.3,5.8-4.5,7.6c-2.3,1.8-4.9,2.6-8,2.6c-2.8-0.1-5.1-0.7-7-2.1c-1.9-1.3-3.3-2.7-4.2-4.3
    c-0.3-0.5-0.5-1-0.7-1.5s-0.4-1.1-0.5-1.9c-0.2-1.4-0.4-4.2-0.4-8.3c0-4.1,0.1-6.9,0.4-8.3s0.7-2.5,1.2-3.4c0.9-1.6,2.2-3.1,4.2-4.4
    c1.9-1.3,4.2-2,7-2c3.4,0,6.2,1,8.4,3.1c2.2,2,3.5,4.5,4.1,7.5h-5.7c-0.4-1.4-1.2-2.7-2.4-3.7s-2.7-1.5-4.4-1.5
    c-1.3,0-2.4,0.3-3.3,0.8s-1.7,1.1-2.2,1.8c-0.7,0.8-1.2,1.8-1.4,3c-0.3,1.3-0.4,3.7-0.4,7.2s0.1,5.9,0.4,7.1c0.2,1.2,0.7,2.2,1.4,3
    c0.6,0.7,1.3,1.3,2.2,1.8s2,0.8,3.3,0.8c3,0,5.3-1.6,6.8-4.9L96.9,507.2L96.9,507.2z M119.1,509.2h-13.5l-2.7,8h-5.7l12.9-35.6h4.5
    l12.9,35.6h-5.7L119.1,509.2z M117.4,504.4l-5.2-15.6h-0.1l-5.2,15.6H117.4z M131.2,481.5h5.1l16.1,25.3h0.1v-25.3h5.4v35.6h-5.1
    l-16-25.3h-0.1v25.3h-5.4v-35.6L131.2,481.5L131.2,481.5z M177.4,481.5h5.1l10.2,23.2l10-23.2h5.1v35.6h-5.4v-22.2h-0.1l-7.4,17.1
    h-4.5l-7.4-17.1l0,0v22.2h-5.4v-35.6L177.4,481.5L177.4,481.5z M215.3,481.5H238v5.1h-17.3v10.2h14.8v4.8h-14.8V512H238v5.1h-22.7
    V481.5z"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 78. Bottom Header Script Frame ─────────────────────────────────────────
  {
    id: 'bottom-header-script-frame',
    name: 'Bottom Header Script',
    category: 'premium',
    hasBakedText: true,
    qrViewBox: { x: 18, y: 18, width: 245, height: 255 },
    textViewBox: { x: 48, y: 312, width: 190, height: 38 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="bottom-header-frame" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"
     x="0px" y="0px" viewBox="0 0 281.1 368.6" style="enable-background:new 0 0 281.1 368.6;" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
    .outline{fill:#E6E6E6;}
    .outline-white{fill:#E6E6E6;}
    .shadow-35{opacity:0.35;fill:#FFFFFF;}
    .shadow-15{opacity:0.15;fill:#FFFFFF;}
    .show_on_white{opacity:0;}

</style>
<path id="FrameBody" class="frame-color" d="M268.7,368.6H12.4c-6.8,0-12.4-5.5-12.4-12.4v-64.7h115.8l22.9-17.2c1.1-0.8,2.6-0.8,3.7,0l22.9,17.2h115.8
    v64.7C281.1,363.1,275.6,368.6,268.7,368.6z"/>
<path id="WhiteBackground" class="background-color" d="M266.4,0H14.7C6.6,0,0,6.6,0,14.7v276.9h1h1h113.8l22.9-17.2c1.1-0.8,2.6-0.8,3.7,0
    l22.9,17.2h113.8h1h1V14.7C281.1,6.6,274.5,0,266.4,0z"/>

<path id="CallToAction" class="text-color" d="M55.9,343.5c4.6-0.1,7-1.7,7-5c0-2.7-1.5-4.2-4.6-4.8c-1.4-0.2-3-0.4-4.7-0.7
    c-3.1-0.5-5.4-1.6-7-3.4s-2.5-4-2.5-6.6c0-3.1,1-5.6,3.1-7.5c2-1.9,4.8-2.8,8.5-2.9c4.4,0.1,8.3,1.3,11.5,3.7l-3,4.4
    c-2.7-1.8-5.6-2.7-8.8-2.7c-1.7,0-3,0.4-4.2,1.2c-1.2,0.9-1.8,2.1-1.8,3.9c0,1,0.4,2,1.2,2.8s2.1,1.4,3.8,1.8c1,0.2,2.3,0.4,4,0.6
    c3.3,0.5,5.8,1.7,7.4,3.6s2.4,4.1,2.4,6.6c-0.2,6.8-4.3,10.3-12.5,10.4c-5.3,0-9.8-1.6-13.6-4.9l3.5-4.1
    C48.6,342.3,52,343.5,55.9,343.5z M97.9,338.7c-0.8,3.3-2.3,5.8-4.5,7.6c-2.3,1.8-4.9,2.6-8,2.6c-2.8-0.1-5.1-0.7-7-2.1
    c-1.9-1.3-3.3-2.7-4.2-4.3c-0.3-0.5-0.5-1-0.7-1.5s-0.4-1.1-0.5-1.9c-0.2-1.4-0.4-4.2-0.4-8.3c0-4.1,0.1-6.9,0.4-8.3
    s0.7-2.5,1.2-3.4c0.9-1.6,2.2-3.1,4.2-4.4c1.9-1.3,4.2-2,7-2c3.4,0,6.2,1,8.4,3.1c2.2,2,3.5,4.5,4.1,7.5h-5.7
    c-0.4-1.4-1.2-2.7-2.4-3.7s-2.7-1.5-4.4-1.5c-1.3,0-2.4,0.3-3.3,0.8s-1.7,1.1-2.2,1.8c-0.7,0.8-1.2,1.8-1.4,3
    c-0.3,1.3-0.4,3.7-0.4,7.2s0.1,5.9,0.4,7.1c0.2,1.2,0.7,2.2,1.4,3c0.6,0.7,1.3,1.3,2.2,1.8s2,0.8,3.3,0.8c3,0,5.3-1.6,6.8-4.9
    L97.9,338.7L97.9,338.7z M120.1,340.7h-13.5l-2.7,8h-5.7l12.9-35.6h4.5l12.9,35.6h-5.7L120.1,340.7z M118.4,335.9l-5.2-15.6h-0.1
    l-5.2,15.6H118.4z M132.2,313h5.1l16.1,25.3h0.1V313h5.4v35.6h-5.1l-16.1-25.3h-0.1v25.3h-5.4V313z M178.4,313h5.1l10.2,23.2
    l10-23.2h5.1v35.6h-5.4v-22.2h-0.1l-7.4,17.1h-4.5l-7.4-17.1l0,0v22.2h-5.4V313H178.4z M216.3,313H239v5.1h-17.3v10.2h14.8v4.8
    h-14.8v10.4H239v5.1h-22.7V313z"/>
<path id="OutlineFrameBody" class="show_on_white outline-white" d="M140.6,275.7c0.2,0,0.5,0.1,0.6,0.2l22.9,17.2l0.5,0.4h0.7h113.8v62.7
    c0,2.8-1.1,5.4-3,7.4c-2,2-4.6,3-7.4,3H12.4c-5.7,0-10.4-4.7-10.4-10.4v-62.7h113.8h0.7l0.5-0.4l22.9-17.2
    C140.1,275.8,140.3,275.7,140.6,275.7 M140.6,273.7c-0.6,0-1.3,0.2-1.9,0.6l-22.9,17.2H0v64.7c0,6.9,5.6,12.4,12.4,12.4h256.3
    c6.9,0,12.4-5.5,12.4-12.4v-64.7H165.3l-22.9-17.2C141.9,273.9,141.2,273.7,140.6,273.7L140.6,273.7z"/>
<path id="Outline" class="outline" d="M0,291.6V14.7C0,6.6,6.6,0,14.7,0h251.7c8.1,0,14.7,6.6,14.7,14.7v276.9h-2V14.7
    c0-7-5.7-12.7-12.7-12.7H14.7C7.7,2,2,7.7,2,14.7v276.9H0z"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 79. Takeaway Cup Script Frame ──────────────────────────────────────────
  {
    id: 'takeaway-cup-script-frame',
    name: 'Takeaway Cup Script',
    category: 'premium',
    hasBakedText: true,
    qrViewBox: { x: 140, y: 100, width: 243, height: 243 },
    textViewBox: { x: 170, y: 370, width: 190, height: 38 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="takeaway-frame-01" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" x="0px"
     y="0px" viewBox="0 0 421 428.1" style="enable-background:new 0 0 421 428.1;" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
    .shadow-15{opacity:0.15;fill:#000000;}
    .shadow-35{opacity:0.35;fill:#FFFFFF;}
    .cup-background{fill:#FFFFFF;}
</style>

<path id="CupBackground" class="cup-background" d="M41.4,149.2h64c-0.6,6.5-1.2,13.1-1.7,19.6H34.2L41.4,149.2z M12.2,198.1v-17h90.7
    c-0.3,5.7-0.6,11.3-0.9,17H12.2z M27.3,210.2h74.3c-0.3,8.8-0.4,17.5-0.4,26.3v33.2H31.5L27.3,210.2z M36.7,342.5h64.5v73.3H41.9
    L36.7,342.5z"/>
<path id="FrameBody" class="frame-color" d="M416.7,148.6l-9.4-96.1l3.2,1.8c2.9,1.7,6.6,0.6,8.3-2.3c0.5-0.9,0.8-2,0.8-3V6.1c0-3.4-2.7-6.1-6.1-6.1
    H108.7c-3.4,0-6.1,2.7-6.1,6.1V49c0,3.4,2.7,6.1,6.1,6.1c1.1,0,2.1-0.3,3-0.8l3.2-1.8l-8.3,84.5H37.1c-2.6,0-4.8,1.6-5.7,4
    l-10.2,27.7H6.1c-3.4,0-6.1,2.7-6.1,6.1v29.1c0,3.4,2.7,6.1,6.1,6.1h9l4.2,59.7l0,0l5.2,72.8l0,0l5.7,79.8c0.2,3.2,2.9,5.7,6.1,5.7
    h72.9c0.4,0.1,0.9,0.1,1.3,0.1h301.4c5.1,0,9.3-4.1,9.3-9.2V236.5C421,207.2,419.6,177.9,416.7,148.6z M41.4,149.2h64
    c-0.6,6.5-1.2,13.1-1.7,19.6H34.2L41.4,149.2z M12.2,198.1v-17h90.7c-0.3,5.7-0.6,11.3-0.9,17H12.2z M27.3,210.2h74.3
    c-0.3,8.8-0.4,17.5-0.4,26.3v33.2H31.5L27.3,210.2z M36.7,342.5h64.5v73.3H41.9L36.7,342.5z M390.2,342.7c0,4.1-3.3,7.4-7.4,7.4
    H139.6c-4.1,0-7.4-3.3-7.4-7.4V99.4c0-4.1,3.3-7.4,7.4-7.4h243.2c4.1,0,7.4,3.3,7.4,7.4L390.2,342.7L390.2,342.7z"/>

<path id="CallToAction" class="text-color" d="M176.5,401.7c4.6-0.1,7-1.7,7-5c0-2.7-1.5-4.2-4.6-4.8c-1.4-0.2-3-0.4-4.7-0.7
    c-3.1-0.5-5.4-1.6-7-3.4s-2.5-4-2.5-6.6c0-3.1,1-5.6,3.1-7.5c2-1.9,4.8-2.8,8.5-2.9c4.4,0.1,8.3,1.3,11.5,3.7l-3,4.4
    c-2.7-1.8-5.6-2.7-8.8-2.7c-1.7,0-3,0.4-4.2,1.2c-1.2,0.9-1.8,2.1-1.8,3.9c0,1,0.4,2,1.2,2.8s2.1,1.4,3.8,1.8c1,0.2,2.3,0.4,4,0.6
    c3.3,0.5,5.8,1.7,7.4,3.6c1.6,1.9,2.4,4.1,2.4,6.6c-0.2,6.8-4.3,10.3-12.5,10.4c-5.3,0-9.8-1.6-13.6-4.9l3.5-4.1
    C169.2,400.5,172.6,401.7,176.5,401.7z M218.5,396.9c-0.8,3.3-2.3,5.8-4.5,7.6c-2.3,1.8-4.9,2.6-8,2.6c-2.8-0.1-5.1-0.7-7-2.1
    c-1.9-1.3-3.3-2.7-4.2-4.3c-0.3-0.5-0.5-1-0.7-1.5s-0.4-1.1-0.5-1.9c-0.2-1.4-0.4-4.2-0.4-8.3c0-4.1,0.1-6.9,0.4-8.3
    s0.7-2.5,1.2-3.4c0.9-1.6,2.2-3.1,4.2-4.4c1.9-1.3,4.2-2,7-2c3.4,0,6.2,1,8.4,3.1c2.2,2,3.5,4.5,4.1,7.5h-5.7
    c-0.4-1.4-1.2-2.7-2.4-3.7s-2.7-1.5-4.4-1.5c-1.3,0-2.4,0.3-3.3,0.8c-0.9,0.5-1.7,1.1-2.2,1.8c-0.7,0.8-1.2,1.8-1.4,3
    c-0.3,1.3-0.4,3.7-0.4,7.2s0.1,5.9,0.4,7.1c0.2,1.2,0.7,2.2,1.4,3c0.6,0.7,1.3,1.3,2.2,1.8s2,0.8,3.3,0.8c3,0,5.3-1.6,6.8-4.9
    L218.5,396.9L218.5,396.9z M240.7,398.9h-13.5l-2.7,8h-5.7l12.9-35.6h4.5l12.9,35.6h-5.7L240.7,398.9z M239,394.1l-5.2-15.6h-0.1
    l-5.2,15.6H239z M252.8,371.2h5.1l16.1,25.3h0.1v-25.3h5.4v35.6h-5.1l-16-25.3h-0.1v25.3h-5.4L252.8,371.2L252.8,371.2z M299,371.2
    h5.1l10.2,23.2l10-23.2h5.1v35.6H324v-22.2h-0.1l-7.4,17.1H312l-7.4-17.1l0,0v22.2h-5.4v-35.6H299z M336.9,371.2h22.7v5.1h-17.3
    v10.2h14.8v4.8h-14.8v10.4h17.3v5.1h-22.7V371.2z"/>
<path id="ShadowDark" class="shadow-15" d="M87,269.7v-32.8c0-8.9,0.1-17.8,0.4-26.7h14.2c-0.1,1.8-0.1,3.7-0.2,5.5
    c-0.2,6.9-0.2,13.8-0.2,20.8v33.2H87z M89.6,168.8h14.1c0.5-6.5,1.1-13.1,1.7-19.6H91.3C90.6,155.7,90.1,162.3,89.6,168.8z
     M102,198.1c0-0.8,0.1-1.5,0.1-2.3c0.2-4.9,0.5-9.8,0.8-14.7H88.7c-0.4,5.7-0.6,11.3-0.9,17H102z M101.2,415.8v-73.3H87v73.3H101.2z
    "/>
<path id="ShadowDarker" class="shadow-35" d="M87,342.5v-72.8h14.2v72.8H87z M106.6,137H92.5l-1.2,12c0,0.1,0,0.1,0,0.2h14.1L106.6,137z
     M103.7,168.8H89.6c-0.3,4.1-0.6,8.2-0.9,12.3h14.2L103.7,168.8z M102,198.1H87.8c-0.2,4-0.3,8.1-0.4,12.1h14.2
    C101.7,205.4,102,198.1,102,198.1z M407.3,52.5l-19.2-10.9l-22.4,12.7c-1.9,1.1-4.1,1.1-6,0l-22.4-12.7l-22.4,12.7c-1.9,1-4.1,1-6,0
    l-22.4-12.7l-22.4,12.7c-1.9,1-4.1,1-6,0l-22.4-12.7l-22.4,12.7c-1.9,1.1-4.1,1.1-6,0l-22.4-12.7l-22.4,12.7c-1.9,1-4.1,1-6,0
    l-22.4-12.7l-19.2,10.9l-1.7,17.1l20.9-11.9l22.4,12.7c1.9,1.1,4.1,1.1,6,0l22.4-12.7l22.4,12.7c1.9,1.1,4.1,1.1,6,0l22.4-12.7
    L258,70.5c1.9,1,4.1,1,6,0l22.4-12.7l22.4,12.7c1.9,1,4.1,1,6,0l22.4-12.7l22.4,12.7c0.9,0.5,1.9,0.8,3,0.8c1.1,0,2.1-0.3,3-0.8
    L388,57.7l21,11.9L407.3,52.5z M101.2,418.8v-3H87v12.3l22.4-0.1C104.7,427.5,101.2,423.5,101.2,418.8z"/>

<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 18 Showcase Frames (NEW — added per user request, old frames kept) ──────
  // Designer SVG frames sourced from user-provided SVG artwork. Each has a
  // designated QR placement area (qrViewBox). Frames with baked-in <text> CTA
  // use hasBakedText:true so the renderer skips injecting a duplicate <text>.
  // QR_PLACEHOLDER & TEXT_PLACEHOLDER live at top level (NOT inside any
  // transformed <g>) because the injected <image> uses absolute coordinates.

  // ─── S1. Clipboard / Tablet Device Frame ────────────────────────────────
  {
    id: 'showcase-clipboard-frame',
    name: 'Clipboard Tablet',
    category: 'showcase',
    qrViewBox: { x: 28, y: 33, width: 106, height: 106 },
    textViewBox: { x: 18, y: 200, width: 126, height: 40 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="showcase-clipboard-frame" xmlns="http://www.w3.org/2000/svg" x="0px" y="0px" width="210px" height="256px" viewBox="0 0 210 256" enable-background="new 0 0 210 256" xml:space="preserve">
<style type="text/css">
.frame-color{fill:#000000;}
.background-color{fill:#FFFFFF;}
.text-color{fill:#FFFFFF;}
</style>
<g fill="#000000">
  <path d="M174.55,144.5L174.55,144.5c-1.4-4-5-6.5-9.2-6.5H159V23c0-11.708-9.292-21-21-21H25C12.57,2,2,12.57,2,25v183 c0,11.9,10.95,22,22.75,22l114.213,0c1.207,0,2.27,0.984,2.18,2.188c-0.095,1.266-1.153,1.812-2.393,1.812h-45.5L128,254h80 L174.55,144.5z M82.05,220.2c-3.199,0-5.599-2.399-5.6-5.598c-0.001-3.045,2.557-5.602,5.602-5.602 c3.199,0.001,5.598,2.401,5.598,5.6C87.55,217.8,85.25,220.2,82.05,220.2z M144,138h-19.65c-5.3,0-9.8,4.7-9.8,10l0,0 c0,5.3,4.5,10,9.8,10h19.8v42H18V31h126V138z"/>
</g>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── S2. Phone Device Frame ─────────────────────────────────────────────
  {
    id: 'showcase-phone-frame',
    name: 'Phone Device',
    category: 'showcase',
    qrViewBox: { x: 7.89, y: 7.27, width: 18.054, height: 18.054 },
    textViewBox: { x: 7.89, y: 29.5, width: 18.054, height: 4 },
    svgTemplate: `<?xml version="1.0" encoding="iso-8859-1"?>
<svg version="1.1" id="showcase-phone-frame" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" x="0px" y="0px" width="33.835px" height="33.835px" viewBox="0 0 33.835 33.835" style="enable-background:new 0 0 33.835 33.835;" xml:space="preserve">
<style type="text/css">
.frame-color{fill:#000000;}
.background-color{fill:#FFFFFF;}
.text-color{fill:#FFFFFF;}
</style>
<g fill="#000000">
  <path d="M24.608,0H9.228C7.388,0,5.89,1.562,5.89,3.48v26.875c0,1.92,1.498,3.479,3.338,3.479 h15.381c1.84,0,3.336-1.562,3.336-3.479V3.481C27.944,1.561,26.448,0,24.608,0z M14.355,1.293h5.125c0.275,0,0.5,0.224,0.5,0.5 c0,0.275-0.225,0.5-0.5,0.5h-5.125c-0.275,0-0.5-0.225-0.5-0.5C13.855,1.517,14.079,1.293,14.355,1.293z M16.918,33.043 c-0.828,0-1.5-0.672-1.5-1.5s0.672-1.5,1.5-1.5s1.5,0.672,1.5,1.5S17.746,33.043,16.918,33.043z M25.944,29.115H7.89V3.481 c0-0.048,0.01-0.093,0.014-0.14h18.027c0.004,0.047,0.014,0.092,0.014,0.14L25.944,29.115L25.944,29.115z"/>
</g>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── S3. Tablet Device Frame ────────────────────────────────────────────
  {
    id: 'showcase-tablet-frame',
    name: 'Tablet Device',
    category: 'showcase',
    qrViewBox: { x: -24, y: 30, width: 230, height: 230 },
    textViewBox: { x: -80, y: 330, width: 340, height: 30 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="showcase-tablet-frame" xmlns="http://www.w3.org/2000/svg" x="0px" y="0px" width="800px" height="800px" viewBox="-88.44 0 358.742 358.742" style="enable-background:new 0 0 358.742 358.742;" xml:space="preserve">
<style type="text/css">
.frame-color{fill:#000000;}
.background-color{fill:#FFFFFF;}
.text-color{fill:#FFFFFF;}
</style>
<g fill="#211715">
  <path d="M146.1,2.408c0,.065-3.117,1.043-3.117,4.078V11.1a12,12,0,0,1-11.977,12c-11.415.016-28.527.039-40.084.062-11.557-.023-28.669-.046-40.084-.062a12,12,0,0,1-11.977-12V6.486c0-2.963-2.835-4.017-2.835-4.078"/>
  <path d="M144.4.711c.914-.813-.258-.012-.562.183a7.678,7.678,0,0,0-2.122,1.989c-1.368,1.9-1.136,4.227-1.136,6.443a12.634,12.634,0,0,1-.993,6.048,9.785,9.785,0,0,1-3.748,4.014,10.5,10.5,0,0,1-5.508,1.318l-6.925.009-15.512.023q-14.51.023-29.018.008-7.842-.014-15.685-.024l-7.414-.011a43.5,43.5,0,0,1-6.348-.1A9.7,9.7,0,0,1,41.3,12.139c-.244-2.531.472-5.416-.425-7.847a6.725,6.725,0,0,0-1.993-2.846A9.511,9.511,0,0,0,37.778.64c-.3-.185-.81-.624-.057.071-2.268-2.091-5.671,1.3-3.394,3.394a10.586,10.586,0,0,0,1.323.87,2.1,2.1,0,0,1,.782,1.163,15.625,15.625,0,0,1,.027,2.789,30.455,30.455,0,0,0,.163,4.207,14.382,14.382,0,0,0,7.817,10.859c4.34,2.093,9.313,1.516,13.994,1.522q7.964.012,15.927.024,14.912.022,29.824,0l16.274-.025,7.431-.01a25.192,25.192,0,0,0,7.1-.568,14.507,14.507,0,0,0,10.074-10.823,20.871,20.871,0,0,0,.32-4.153,23.171,23.171,0,0,1,.017-3.793,1.93,1.93,0,0,1,.863-1.133,9.861,9.861,0,0,0,1.534-.934C150.109,2.049,146.7-1.336,144.4.711Z"/>
  <path d="M149.982,353.942H32.924c-10.894,0-20.753-5.561-25.554-15.535-3.642-7.566-2.57-17.116-2.57-25.321V33.133c0-7.835,2.546-15.173,8.264-20.715a27.24,27.24,0,0,1,18.8-7.61c1.054-.008,2.109,0,3.163,0H143.012c5.695,0,11.234-.261,16.7,1.8,10.544,3.97,17.3,14.431,17.33,25.555.006,2.361,0,4.722,0,7.083V308.9c0,6.157.1,12.325,0,18.482a27.347,27.347,0,0,1-27.054,26.559c-3.087.026-3.095,4.826,0,4.8a32.213,32.213,0,0,0,31.6-27.944,64.356,64.356,0,0,0,.259-8.086V53.228c0-7.079.041-14.16,0-21.239A32.294,32.294,0,0,0,160.986,1.976C155.248-.188,149.351.008,143.364.008H34.663c-1.264,0-2.532-.026-3.795.016A32.135,32.135,0,0,0,10,8.705,32.609,32.609,0,0,0,0,32.793V324.851c0,6.252,1.041,12.315,4.2,17.834,5.9,10.3,16.863,16.057,28.579,16.057h117.2C153.07,358.742,153.076,353.942,149.982,353.942Z"/>
  <path d="M59.391,344.307l21.815,0,32.262-.006,8.981,0c3.089,0,3.094-4.8,0-4.8q-11.031,0-22.063,0l-32.193.006-8.8,0c-3.089,0-3.094,4.8,0,4.8Z"/>
  <path d="M34.956,267.48a2.769,2.769,0,0,0-2.517,3.032c0,1.892.974,3.089,2.517,3.089,1.58,0,2.518-1.2,2.518-3.089A2.767,2.767,0,0,0,34.956,267.48Z"/>
  <path d="M41.548,267.48a2.768,2.768,0,0,0-2.517,3.032c0,1.892.973,3.089,2.517,3.089,1.579,0,2.517-1.2,2.517-3.089A2.766,2.766,0,0,0,41.548,267.48Z"/>
  <path d="M48.139,267.48a2.769,2.769,0,0,0-2.517,3.032c0,1.892.974,3.089,2.517,3.089,1.58,0,2.518-1.2,2.518-3.089A2.766,2.766,0,0,0,48.139,267.48Z"/>
  <path d="M54.731,267.48a2.768,2.768,0,0,0-2.517,3.032c0,1.892.973,3.089,2.517,3.089,1.58,0,2.517-1.2,2.517-3.089A2.766,2.766,0,0,0,54.731,267.48Z"/>
  <path d="M65.674,267.48a2.768,2.768,0,0,0-2.517,3.032c0,1.892.973,3.089,2.517,3.089,1.579,0,2.517-1.2,2.517-3.089A2.766,2.766,0,0,0,65.674,267.48Z"/>
  <path d="M72.265,267.48a2.769,2.769,0,0,0-2.517,3.032c0,1.892.974,3.089,2.517,3.089,1.58,0,2.518-1.2,2.518-3.089A2.766,2.766,0,0,0,72.265,267.48Z"/>
  <path d="M78.857,267.48a2.769,2.769,0,0,0-2.517,3.032c0,1.892.973,3.089,2.517,3.089,1.58,0,2.517-1.2,2.517-3.089A2.766,2.766,0,0,0,78.857,267.48Z"/>
  <path d="M85.448,267.48a2.769,2.769,0,0,0-2.517,3.032c0,1.892.974,3.089,2.518,3.089,1.579,0,2.517-1.2,2.517-3.089A2.766,2.766,0,0,0,85.448,267.48Z"/>
  <path d="M96.391,267.48a2.769,2.769,0,0,0-2.517,3.032c0,1.892.974,3.089,2.517,3.089,1.58,0,2.518-1.2,2.518-3.089A2.766,2.766,0,0,0,96.391,267.48Z"/>
  <path d="M102.983,267.48a2.769,2.769,0,0,0-2.517,3.032c0,1.892.973,3.089,2.517,3.089,1.58,0,2.517-1.2,2.517-3.089A2.766,2.766,0,0,0,102.983,267.48Z"/>
  <path d="M109.574,267.48a2.769,2.769,0,0,0-2.517,3.032c0,1.892.974,3.089,2.518,3.089,1.579,0,2.517-1.2,2.517-3.089A2.766,2.766,0,0,0,109.574,267.48Z"/>
  <path d="M116.166,267.48a2.769,2.769,0,0,0-2.517,3.032c0,1.892.973,3.089,2.517,3.089,1.58,0,2.517-1.2,2.517-3.089A2.766,2.766,0,0,0,116.166,267.48Z"/>
  <path d="M127.109,267.48a2.769,2.769,0,0,0-2.517,3.032c0,1.892.973,3.089,2.517,3.089,1.58,0,2.517-1.2,2.517-3.089A2.766,2.766,0,0,0,127.109,267.48Z"/>
  <path d="M133.7,267.48a2.769,2.769,0,0,0-2.517,3.032c0,1.892.974,3.089,2.518,3.089,1.579,0,2.517-1.2,2.517-3.089A2.766,2.766,0,0,0,133.7,267.48Z"/>
  <path d="M140.292,267.48a2.769,2.769,0,0,0-2.517,3.032c0,1.892.973,3.089,2.517,3.089,1.58,0,2.517-1.2,2.517-3.089A2.766,2.766,0,0,0,140.292,267.48Z"/>
  <path d="M146.884,267.48a2.769,2.769,0,0,0-2.518,3.032c0,1.892.974,3.089,2.518,3.089,1.579,0,2.517-1.2,2.517-3.089A2.766,2.766,0,0,0,146.884,267.48Z"/>
</g>
<g fill="#4d4544">
  <path d="M72.589,15.583q11.6,0,23.2-.012c3.088,0,3.093-4.8,0-4.8q-11.6,0-23.2.012c-3.089,0-3.094,4.8,0,4.8Z"/>
  <path d="M109.251,15.983c3.6,0,3.61-5.6,0-5.6s-3.609,5.6,0,5.6Z"/>
</g>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── S4. Corner Brackets Frame ──────────────────────────────────────────
  {
    id: 'showcase-corner-brackets-frame',
    name: 'Corner Brackets',
    category: 'showcase',
    qrViewBox: { x: 48, y: 48, width: 416, height: 416 },
    textViewBox: { x: 48, y: 470, width: 416, height: 40 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="showcase-corner-brackets-frame" xmlns="http://www.w3.org/2000/svg" x="0px" y="0px" viewBox="0 0 512 512" style="enable-background:new 0 0 512 512;" xml:space="preserve">
<style type="text/css">
.frame-color{fill:#000000;}
.background-color{fill:#FFFFFF;}
.text-color{fill:#FFFFFF;}
</style>
<g fill="#000000">
  <polygon points="48 48 176 48 176 16 16 16 16 176 48 176 48 48"/>
  <polygon points="328 48 464 48 464 176 496 176 496 16 328 16 328 48"/>
  <polygon points="176 464 48 464 48 336 16 336 16 496 176 496 176 464"/>
  <polygon points="464 464 328 464 328 496 496 496 496 336 464 336 464 464"/>
</g>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── S5. Bracket Pill Frame (baked "SCAN ME") ───────────────────────────
  {
    id: 'showcase-bracket-pill-frame',
    name: 'Bracket Pill',
    category: 'showcase',
    hasBakedText: true,
    qrViewBox: { x: 65, y: 65, width: 270, height: 270 },
    textViewBox: { x: 90, y: 390, width: 220, height: 50 },
    svgTemplate: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 460" width="100%" height="100%">
<style type="text/css">
.frame-color{fill:#000000;}
.background-color{fill:#FFFFFF;}
.text-color{fill:#FFFFFF;}
.cta-text { font-family: 'Helvetica Neue', Arial, sans-serif; font-weight: bold; fill: #FFFFFF; font-size: 18px; text-anchor: middle; letter-spacing: 1px; }
.frame-accent { stroke: #0066FF; stroke-width: 6; stroke-linecap: round; fill: none; }
</style>
<rect class="background-color" x="10" y="10" width="380" height="380" rx="24" stroke="#E2E8F0" stroke-width="4" />
<path d="M 40 70 L 40 40 A 10 10 0 0 1 50 30 L 80 30" class="frame-accent" />
<path d="M 360 70 L 360 40 A 10 10 0 0 0 350 30 L 320 30" class="frame-accent" />
<path d="M 40 330 L 40 360 A 10 10 0 0 0 50 370 L 80 370" class="frame-accent" />
<path d="M 360 330 L 360 360 A 10 10 0 0 1 350 370 L 320 370" class="frame-accent" />
<g transform="translate(200, 415)">
  <rect x="-110" y="-25" width="220" height="50" rx="25" fill="#0066FF" />
  <text x="0" y="6" class="cta-text" data-baked="cta">SCAN ME</text>
</g>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── S6. Tech Badge Frame (baked "SCAN") ────────────────────────────────
  {
    id: 'showcase-tech-badge-frame',
    name: 'Tech Badge',
    category: 'showcase',
    hasBakedText: true,
    qrViewBox: { x: 50, y: 50, width: 300, height: 300 },
    textViewBox: { x: 80, y: 394, width: 240, height: 52 },
    svgTemplate: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 480" width="100%" height="100%">
<style type="text/css">
.frame-color{fill:#000000;}
.background-color{fill:#FFFFFF;}
.text-color{fill:#FFFFFF;}
</style>
<rect class="background-color" x="10" y="10" width="380" height="460" rx="32" stroke="#E2E8F0" stroke-width="2"/>
<path d="M 40 80 L 40 50 A 12 12 0 0 1 52 38 L 80 38" fill="none" stroke="#0F172A" stroke-width="8" stroke-linecap="round" />
<path d="M 360 80 L 360 50 A 12 12 0 0 0 348 38 L 320 38" fill="none" stroke="#0F172A" stroke-width="8" stroke-linecap="round" />
<path d="M 40 320 L 40 350 A 12 12 0 0 0 52 362 L 80 362" fill="none" stroke="#0F172A" stroke-width="8" stroke-linecap="round" />
<path d="M 360 320 L 360 350 A 12 12 0 0 1 348 362 L 320 362" fill="none" stroke="#0F172A" stroke-width="8" stroke-linecap="round" />
<g transform="translate(200, 420)">
  <rect x="-120" y="-26" width="240" height="52" rx="14" fill="#0F172A" />
  <path d="M -85 -6 h 8 l 3 -4 h 10 l 3 4 h 8 a 3 3 0 0 1 3 3 v 14 a 3 3 0 0 1 -3 3 h -32 a 3 3 0 0 1 -3 -3 v -14 a 3 3 0 0 1 3 -3 z" fill="#38BDF8" />
  <circle cx="-69" cy="4" r="5" fill="#0F172A" />
  <text x="1" y="7" font-family="system-ui, sans-serif" font-weight="800" fill="#FFFFFF" font-size="16" letter-spacing="1.5" data-baked="cta">SCAN </text>
</g>
<g transform="translate(50, 50)">
  <rect width="300" height="300" rx="16" fill="#FFFFFF" />
</g>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── S7. Gradient Bubble Frame (baked "CONNECT WITH US") ───────────────
  {
    id: 'showcase-gradient-bubble-frame',
    name: 'Gradient Bubble',
    category: 'showcase',
    hasBakedText: true,
    qrViewBox: { x: 40, y: 40, width: 320, height: 320 },
    textViewBox: { x: 60, y: 455, width: 280, height: 30 },
    svgTemplate: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500" width="100%" height="100%">
<style type="text/css">
.frame-color{fill:#000000;}
.background-color{fill:#FFFFFF;}
.text-color{fill:#FFFFFF;}
</style>
<defs>
  <linearGradient id="gradientBg" x1="0%" y1="0%" x2="100%" y2="100%">
    <stop offset="0%" stop-color="#FF416C" />
    <stop offset="100%" stop-color="#FF4B2B" />
  </linearGradient>
</defs>
<path d="M 30 30 H 370 A 24 24 0 0 1 394 54 V 374 A 24 24 0 0 1 370 398 H 230 L 200 424 L 170 398 H 30 A 24 24 0 0 1 6 374 V 54 A 24 24 0 0 1 30 30 Z" fill="url(#gradientBg)" />
<rect class="background-color" x="40" y="40" width="320" height="320" rx="16" />
<text x="200" y="470" font-family="system-ui, sans-serif" font-weight="900" fill="#FF416C" font-size="24" text-anchor="middle" letter-spacing="0.5" data-baked="cta">CONNECT WITH US</text>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── S8. Pay Here Frame (baked "PAY HERE") ──────────────────────────────
  {
    id: 'showcase-pay-here-frame',
    name: 'Pay Here',
    category: 'showcase',
    hasBakedText: true,
    qrViewBox: { x: 54, y: 134, width: 292, height: 292 },
    textViewBox: { x: 64, y: 78, width: 272, height: 36 },
    svgTemplate: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 480" width="100%" height="100%">
<style type="text/css">
.frame-color{fill:#000000;}
.background-color{fill:#FFFFFF;}
.text-color{fill:#FFFFFF;}
</style>
<path d="M 80 60 H 320 A 16 16 0 0 1 336 76 V 110 H 64 V 76 A 16 16 0 0 1 80 60 Z" fill="#10B981" />
<text x="200" y="94" font-family="system-ui, sans-serif" font-weight="700" fill="#FFFFFF" font-size="15" text-anchor="middle" letter-spacing="2" data-baked="cta">PAY HERE</text>
<rect x="30" y="110" width="340" height="340" rx="24" fill="#FFFFFF" stroke="#10B981" stroke-width="4" />
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── S9. Dark Scan Frame (baked "SCAN ME") ──────────────────────────────
  {
    id: 'showcase-dark-scan-frame',
    name: 'Dark Scan',
    category: 'showcase',
    hasBakedText: true,
    qrViewBox: { x: 57, y: 272, width: 286, height: 286 },
    textViewBox: { x: 80, y: 120, width: 240, height: 60 },
    svgTemplate: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 600" width="100%" height="100%">
<style type="text/css">
.frame-color{fill:#000000;}
.background-color{fill:#FFFFFF;}
.text-color{fill:#FFFFFF;}
</style>
<rect x="20" y="20" width="360" height="560" rx="40" fill="#1E2229" />
<g transform="translate(200, 110)">
  <path d="M -70 -20 H -90 V 0" fill="none" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round"/>
  <path d="M 70 -20 H 90 V 0" fill="none" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round"/>
  <text x="0" y="-10" font-family="'Helvetica Neue', Arial, sans-serif" font-weight="700" fill="#FFFFFF" font-size="28" text-anchor="middle" letter-spacing="3" data-baked="cta">SCAN</text>
  <text x="0" y="32" font-family="'Helvetica Neue', Arial, sans-serif" font-weight="900" fill="#FFFFFF" font-size="54" text-anchor="middle" letter-spacing="1" data-baked="cta">ME</text>
  <path d="M -70 50 H -90 V 30" fill="none" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round"/>
  <path d="M 70 50 H 90 V 30" fill="none" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round"/>
</g>
<path d="M 50 240 H 175 L 200 215 L 225 240 H 350 A 24 24 0 0 1 374 264 V 516 A 24 24 0 0 1 350 540 H 50 A 24 24 0 0 1 26 516 V 264 A 24 24 0 0 1 50 240 Z" fill="#FFFFFF" />
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── S10. Ribbon Banner Frame (baked "SCAN ME") ─────────────────────────
  {
    id: 'showcase-ribbon-banner-frame',
    name: 'Ribbon Banner',
    category: 'showcase',
    hasBakedText: true,
    qrViewBox: { x: 90, y: 85, width: 220, height: 220 },
    textViewBox: { x: 70, y: 395, width: 260, height: 54 },
    svgTemplate: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500" width="100%" height="100%">
<style type="text/css">
.frame-color{fill:#000000;}
.background-color{fill:#FFFFFF;}
.text-color{fill:#FFFFFF;}
</style>
<rect class="background-color" x="20" y="20" width="360" height="460" rx="24" />
<path d="M 70 120 V 75 A 12 12 0 0 1 82 63 H 130" fill="none" stroke="#1E2229" stroke-width="6" stroke-linecap="round" />
<path d="M 330 120 V 75 A 12 12 0 0 0 318 63 H 270" fill="none" stroke="#1E2229" stroke-width="6" stroke-linecap="round" />
<path d="M 70 300 V 345 A 12 12 0 0 0 82 357 H 130" fill="none" stroke="#1E2229" stroke-width="6" stroke-linecap="round" />
<path d="M 330 300 V 345 A 12 12 0 0 1 318 357 H 270" fill="none" stroke="#1E2229" stroke-width="6" stroke-linecap="round" />
<g transform="translate(200, 410)">
  <path d="M -15 -10 L 0 -22 L 15 -10 Z" fill="#1E2229" />
  <rect x="-130" y="-10" width="260" height="54" rx="14" fill="#1E2229" />
  <text x="0" y="24" font-family="'Helvetica Neue', Arial, sans-serif" font-weight="800" fill="#FFFFFF" font-size="20" text-anchor="middle" letter-spacing="3" data-baked="cta">SCAN ME</text>
</g>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── S11. Nested Square Frame ───────────────────────────────────────────
  {
    id: 'showcase-nested-square-frame',
    name: 'Nested Square',
    category: 'showcase',
    qrViewBox: { x: 145, y: 145, width: 210, height: 210 },
    textViewBox: { x: 50, y: 470, width: 400, height: 30 },
    svgTemplate: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 500" width="100%" height="100%">
<style type="text/css">
.frame-color{fill:#000000;}
.background-color{fill:#FFFFFF;}
.text-color{fill:#FFFFFF;}
</style>
<path d="M 50 140 V 68 A 18 18 0 0 1 68 50 H 140" fill="none" stroke="#000000" stroke-width="26" stroke-linecap="square" />
<path d="M 360 50 H 432 A 18 18 0 0 1 450 68 V 140" fill="none" stroke="#000000" stroke-width="26" stroke-linecap="square" />
<path d="M 50 360 V 432 A 18 18 0 0 0 68 450 H 140" fill="none" stroke="#000000" stroke-width="26" stroke-linecap="square" />
<path d="M 360 450 H 432 A 18 18 0 0 0 450 432 V 360" fill="none" stroke="#000000" stroke-width="26" stroke-linecap="square" />
<rect x="115" y="115" width="270" height="270" rx="42" fill="none" stroke="#000000" stroke-width="22" />
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── S12. Swallowtail Banner Frame (baked "SCAN ME") ────────────────────
  {
    id: 'showcase-swallowtail-frame',
    name: 'Swallowtail Banner',
    category: 'showcase',
    hasBakedText: true,
    qrViewBox: { x: 115, y: 85, width: 270, height: 270 },
    textViewBox: { x: 60, y: 395, width: 380, height: 54 },
    svgTemplate: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 550" width="100%" height="100%">
<style type="text/css">
.frame-color{fill:#000000;}
.background-color{fill:#FFFFFF;}
.text-color{fill:#FFFFFF;}
</style>
<rect class="background-color" x="75" y="45" width="350" height="350" rx="40" stroke="#000000" stroke-width="20" />
<g transform="translate(250, 420)">
  <path d="M -210 15 L -175 -25 L -175 35 Z" fill="#000000" />
  <path d="M 210 15 L 175 -25 L 175 35 Z" fill="#000000" />
  <path d="M -190 -25 H 190 L 175 15 L 190 55 H -190 L -175 15 Z" fill="#000000" />
  <text x="0" y="24" font-family="'Arial Black', Impact, sans-serif" font-weight="900" fill="#FFFFFF" font-size="34" text-anchor="middle" letter-spacing="2" data-baked="cta">SCAN ME</text>
</g>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── S13. Capsule Split Frame (baked "SCAN ME!") ────────────────────────
  {
    id: 'showcase-capsule-frame',
    name: 'Capsule Split',
    category: 'showcase',
    hasBakedText: true,
    qrViewBox: { x: 395, y: 60, width: 200, height: 200 },
    textViewBox: { x: 75, y: 110, width: 240, height: 120 },
    svgTemplate: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 700 320" width="100%" height="100%">
<style type="text/css">
.frame-color{fill:#000000;}
.background-color{fill:#FFFFFF;}
.text-color{fill:#FFFFFF;}
</style>
<rect class="background-color" x="20" y="20" width="660" height="280" rx="55" stroke="#000000" stroke-width="16" />
<path d="M 75 20 H 330 V 300 H 75 A 140 140 0 0 1 75 20 Z" fill="#000000" />
<g transform="translate(195, 110)">
  <text x="0" y="0" font-family="'Arial Black', Impact, sans-serif" font-weight="900" fill="#FFFFFF" font-size="44" text-anchor="middle" letter-spacing="1" data-baked="cta">SCAN</text>
  <text x="0" y="55" font-family="'Arial Black', Impact, sans-serif" font-weight="900" fill="#FFFFFF" font-size="64" text-anchor="middle" letter-spacing="0" data-baked="cta">ME!</text>
</g>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── S14. Arrow Curve Frame (baked "SCAN ME!") ──────────────────────────
  {
    id: 'showcase-arrow-curve-frame',
    name: 'Arrow Curve',
    category: 'showcase',
    hasBakedText: true,
    qrViewBox: { x: 74, y: 74, width: 272, height: 272 },
    textViewBox: { x: 60, y: 450, width: 250, height: 120 },
    svgTemplate: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 620" width="100%" height="100%">
<style type="text/css">
.frame-color{fill:#000000;}
.background-color{fill:#FFFFFF;}
.text-color{fill:#FFFFFF;}
</style>
<rect x="30" y="30" width="360" height="360" rx="60" fill="none" stroke="#1E2229" stroke-width="28" />
<path d="M 120 540 C 240 540, 360 480, 410 330 L 380 340 L 450 240 L 465 365 L 434 352 C 390 480, 270 572, 120 572 Z" fill="#1E2229" />
<text x="185" y="475" font-family="'Arial Black', Impact, sans-serif" font-weight="900" fill="#1E2229" font-size="62" text-anchor="middle" letter-spacing="-1" data-baked="cta">SCAN</text>
<text x="185" y="555" font-family="'Arial Black', Impact, sans-serif" font-weight="900" fill="#1E2229" font-size="94" text-anchor="middle" letter-spacing="-3" data-baked="cta">ME!</text>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── S15. Deep Rounded Frame (baked "SCAN ME") ──────────────────────────
  {
    id: 'showcase-deep-rounded-frame',
    name: 'Deep Rounded',
    category: 'showcase',
    hasBakedText: true,
    qrViewBox: { x: 75, y: 195, width: 250, height: 250 },
    textViewBox: { x: 100, y: 78, width: 200, height: 50 },
    svgTemplate: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 580" width="100%" height="100%">
<style type="text/css">
.frame-color{fill:#000000;}
.background-color{fill:#FFFFFF;}
.text-color{fill:#FFFFFF;}
</style>
<rect x="20" y="20" width="360" height="540" rx="75" fill="none" stroke="#1E2229" stroke-width="20" />
<rect x="42" y="42" width="316" height="496" rx="53" fill="none" stroke="#1E2229" stroke-width="6" />
<rect x="100" y="70" width="200" height="64" rx="32" fill="#1E2229" />
<text x="200" y="112" font-family="'Helvetica Neue', Arial, sans-serif" font-weight="900" fill="#FFFFFF" font-size="22" text-anchor="middle" letter-spacing="2" data-baked="cta">SCAN ME</text>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── S16. Chevron Pocket Frame (baked "SCAN ME") ────────────────────────
  {
    id: 'showcase-chevron-pocket-frame',
    name: 'Chevron Pocket',
    category: 'showcase',
    hasBakedText: true,
    qrViewBox: { x: 85, y: 70, width: 280, height: 280 },
    textViewBox: { x: 60, y: 425, width: 330, height: 40 },
    svgTemplate: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 450 540" width="100%" height="100%">
<style type="text/css">
.frame-color{fill:#000000;}
.background-color{fill:#FFFFFF;}
.text-color{fill:#FFFFFF;}
</style>
<path d="M 40 40 H 410 V 380 L 225 490 L 40 380 Z" fill="none" stroke="#1E2229" stroke-width="22" stroke-linejoin="round" />
<path d="M 40 370 L 225 480 L 410 370 V 485 L 225 490 L 40 485 Z" fill="#1E2229" stroke="#1E2229" stroke-width="12" stroke-linejoin="round" />
<text x="225" y="445" font-family="'Arial Black', Impact, sans-serif" font-weight="900" fill="#FFFFFF" font-size="32" text-anchor="middle" letter-spacing="1" data-baked="cta">SCAN ME</text>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── S17. Dark Plaque Frame (baked "SCAN ME") ───────────────────────────
  {
    id: 'showcase-dark-plaque-frame',
    name: 'Dark Plaque',
    category: 'showcase',
    hasBakedText: true,
    qrViewBox: { x: 80, y: 200, width: 240, height: 240 },
    textViewBox: { x: 60, y: 68, width: 280, height: 40 },
    svgTemplate: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 550" width="100%" height="100%">
<style type="text/css">
.frame-color{fill:#000000;}
.background-color{fill:#FFFFFF;}
.text-color{fill:#FFFFFF;}
</style>
<rect x="20" y="20" width="360" height="510" rx="55" fill="#1E2229" />
<text x="200" y="85" font-family="'Arial Black', Impact, sans-serif" font-weight="900" fill="#FFFFFF" font-size="32" text-anchor="middle" letter-spacing="1" data-baked="cta">SCAN ME</text>
<path d="M 175 115 L 225 115 L 200 145 Z" fill="#FFFFFF" />
<rect class="background-color" x="55" y="175" width="290" height="290" rx="36" />
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── S18. Hand Gesture Frame ────────────────────────────────────────────
  {
    id: 'showcase-hand-gesture-frame',
    name: 'Hand Gesture',
    category: 'showcase',
    qrViewBox: { x: 165, y: 165, width: 170, height: 170 },
    textViewBox: { x: 80, y: 470, width: 340, height: 30 },
    svgTemplate: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 500" width="100%" height="100%">
<style type="text/css">
.frame-color{fill:#000000;}
.background-color{fill:#FFFFFF;}
.text-color{fill:#FFFFFF;}
.hand-body { fill: #F4A63A; stroke: #000000; stroke-width: 4.5; stroke-linejoin: round; stroke-linecap: round; }
.bg-plate { fill: #FFFFFF; }
.corner-accent { fill: #F4A63A; stroke: #000000; stroke-width: 3.5; stroke-linejoin: round; }
</style>
<rect x="145" y="145" width="210" height="210" class="bg-plate" />
<polygon points="146,146 182,146 146,182" class="corner-accent" />
<polygon points="354,146 318,146 354,182" class="corner-accent" />
<polygon points="146,354 182,354 146,318" class="corner-accent" />
<polygon points="354,354 318,354 354,318" class="corner-accent" />
<path d="M 144,195 C 144,165 158,144 195,144 H 275 C 298,144 318,138 318,115 C 318,92 292,92 265,92 H 150 C 105,92 88,112 88,155 V 232 C 88,252 98,258 108,258 C 118,258 127,250 127,232 V 166 C 127,152 135,144 144,144" class="hand-body" />
<path d="M 356,305 C 356,335 342,356 305,356 H 215 C 192,356 172,362 172,385 C 172,408 198,408 230,408 H 350 C 395,408 412,388 412,345 V 268 C 412,248 402,242 392,242 C 382,242 373,250 373,268 V 334 C 373,348 365,356 356,356" class="hand-body" />
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ════════════════════════════════════════════════════════════════════════
  // ─── SHOWCASE V2 CATEGORY (21 new designer frames) ───────────────────────
  // Each frame preserves the user's original SVG visuals (paths, gradients,
  // baked text) and adds the standard <style> CSS classes + QR/TEXT
  // placeholder comments so the renderer can inject the QR image and
  // (optionally) dynamic CTA text. hasBakedText:true on 19 frames prevents
  // duplicate text injection; 2 frames have no baked text.
  // ════════════════════════════════════════════════════════════════════════

  // ─── V1. Chat Bubble Frame (baked "QR CODE") ────────────────────────────
  {
    id: 'showcase2-chat-bubble-frame',
    name: 'Chat Bubble',
    category: 'showcase2',
    hasBakedText: true,
    qrViewBox: { x: 85, y: 85, width: 230, height: 230 },
    textViewBox: { x: 100, y: 320, width: 200, height: 30 },
    svgTemplate: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 440" width="100%" height="100%">
<style type="text/css">
.frame-color{fill:#000000;}
.background-color{fill:#FFFFFF;}
.text-color{fill:#FFFFFF;}
</style>
<path d="M 80 40 H 320 A 40 40 0 0 1 360 80 V 320 A 40 40 0 0 1 320 360 H 140 L 80 410 V 360 H 80 A 40 40 0 0 1 40 320 V 80 A 40 40 0 0 1 80 40 Z" fill="#FFFFFF" stroke="#000000" stroke-width="14" stroke-linejoin="round" />
<text x="200" y="335" font-family="system-ui, -apple-system, sans-serif" font-weight="800" fill="#000000" font-size="14" text-anchor="middle" letter-spacing="1" data-baked="cta">QR CODE</text>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── V2. Phone Chassis Frame (baked "SCAN") ─────────────────────────────
  {
    id: 'showcase2-phone-chassis-frame',
    name: 'Phone Chassis',
    category: 'showcase2',
    hasBakedText: true,
    qrViewBox: { x: 75, y: 140, width: 250, height: 250 },
    textViewBox: { x: 130, y: 505, width: 140, height: 42 },
    svgTemplate: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 640" width="100%" height="100%">
<style type="text/css">
.frame-color{fill:#000000;}
.background-color{fill:#FFFFFF;}
.text-color{fill:#FFFFFF;}
</style>
<rect x="30" y="20" width="340" height="600" rx="48" fill="#FFFFFF" stroke="#000000" stroke-width="16" />
<rect x="140" y="42" width="120" height="14" rx="7" fill="#000000" />
<rect x="135" y="594" width="130" height="8" rx="4" fill="#000000" />
<rect x="54" y="80" width="292" height="485" rx="24" fill="none" stroke="#000000" stroke-width="4" />
<rect x="130" y="505" width="140" height="42" rx="12" fill="#000000" />
<text x="200" y="532" font-family="'Arial Black', Impact, sans-serif" font-weight="900" fill="#FFFFFF" font-size="18" text-anchor="middle" letter-spacing="2" data-baked="cta">SCAN</text>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── V3. Stadium Split Frame (baked "SCAN ME") ──────────────────────────
  {
    id: 'showcase2-stadium-split-frame',
    name: 'Stadium Split',
    category: 'showcase2',
    hasBakedText: true,
    qrViewBox: { x: 390, y: 50, width: 240, height: 240 },
    textViewBox: { x: 170, y: 100, width: 170, height: 140 },
    svgTemplate: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 680 340" width="100%" height="100%">
<style type="text/css">
.frame-color{fill:#000000;}
.background-color{fill:#FFFFFF;}
.text-color{fill:#FFFFFF;}
</style>
<rect x="20" y="20" width="640" height="300" rx="150" fill="#FFFFFF" stroke="#000000" stroke-width="16" />
<path d="M 170 20 H 340 V 320 H 170 A 150 150 0 0 1 170 20 Z" fill="#000000" />
<g transform="translate(190, 140)">
<text x="0" y="0" font-family="'Arial Black', Impact, sans-serif" font-weight="900" fill="#FFFFFF" font-size="42" text-anchor="middle" letter-spacing="1" data-baked="cta">SCAN</text>
<text x="0" y="55" font-family="'Arial Black', Impact, sans-serif" font-weight="900" fill="#FFFFFF" font-size="64" text-anchor="middle" letter-spacing="0" data-baked="cta">ME</text>
<circle cx="-25" cy="90" r="6" fill="#FFFFFF" />
<circle cx="0" cy="90" r="6" fill="#FFFFFF" />
<circle cx="25" cy="90" r="6" fill="#FFFFFF" />
</g>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── V4. Phone Fingers Frame ────────────────────────────────────────────
  {
    id: 'showcase2-phone-fingers-frame',
    name: 'Phone Fingers',
    category: 'showcase2',
    qrViewBox: { x: 85, y: 115, width: 230, height: 230 },
    textViewBox: { x: 60, y: 480, width: 330, height: 40 },
    svgTemplate: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 450 550" width="100%" height="100%">
<style type="text/css">
.frame-color{fill:#000000;}
.background-color{fill:#FFFFFF;}
.text-color{fill:#FFFFFF;}
</style>
<rect x="60" y="40" width="280" height="460" rx="28" fill="#FFFFFF" stroke="#000000" stroke-width="12" />
<line x1="160" y1="62" x2="240" y2="62" stroke="#000000" stroke-width="8" stroke-linecap="round" />
<path d="M 340,195 C 340,195 315,200 315,220 C 315,240 340,245 340,245 M 340,250 C 340,250 305,255 305,275 C 305,295 340,300 340,300 M 340,305 C 340,305 295,310 295,335 C 295,360 340,365 340,365 M 340,370 C 340,370 290,375 290,400 C 290,425 340,430 340,430 V 460 C 340,510 380,530 420,500 V 210 C 420,180 375,150 340,195 Z" fill="#000000" stroke="#000000" stroke-width="4" stroke-linejoin="round" />
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── V5. Pointer Bracket Frame ──────────────────────────────────────────
  {
    id: 'showcase2-pointer-bracket-frame',
    name: 'Pointer Bracket',
    category: 'showcase2',
    qrViewBox: { x: 115, y: 105, width: 170, height: 170 },
    textViewBox: { x: 80, y: 360, width: 240, height: 40 },
    svgTemplate: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 440" width="100%" height="100%">
<style type="text/css">
.frame-color{fill:#000000;}
.background-color{fill:#FFFFFF;}
.text-color{fill:#FFFFFF;}
</style>
<path d="M 115,70 H 285 A 35 35 0 0 1 320,105 V 275 A 35 35 0 0 1 285,310 H 225 L 200,345 L 175,310 H 115 A 35 35 0 0 1 80,275 V 105 A 35 35 0 0 1 115,70 Z" fill="none" stroke="#1E2229" stroke-width="12" stroke-linejoin="round" />
<g fill="none" stroke="#1E2229" stroke-width="5" stroke-linecap="round">
<path d="M 125,120 V 105 H 140" />
<path d="M 275,120 V 105 H 260" />
<path d="M 125,260 V 275 H 140" />
<path d="M 275,260 V 275 H 260" />
</g>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── V6. Shield Card Frame ──────────────────────────────────────────────
  {
    id: 'showcase2-shield-card-frame',
    name: 'Shield Card',
    category: 'showcase2',
    qrViewBox: { x: 90, y: 75, width: 220, height: 190 },
    textViewBox: { x: 50, y: 380, width: 300, height: 40 },
    svgTemplate: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 440" width="100%" height="100%">
<style type="text/css">
.frame-color{fill:#000000;}
.background-color{fill:#FFFFFF;}
.text-color{fill:#FFFFFF;}
</style>
<path d="M 40,230 V 360 H 150 L 200,405 L 250,360 H 360 V 230 Z" fill="#1E2229" stroke="#1E2229" stroke-width="8" stroke-linejoin="round" />
<rect x="52" y="40" width="296" height="260" rx="42" fill="#FFFFFF" stroke="#1E2229" stroke-width="12" />
<g fill="none" stroke="#1E2229" stroke-width="4" stroke-linecap="round">
<path d="M 85,110 V 85 H 110" />
<path d="M 315,110 V 85 H 290" />
<path d="M 85,230 V 255 H 110" />
<path d="M 315,230 V 255 H 290" />
</g>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── V7. Smartphone Pro Frame (baked "SCAN HERE") ───────────────────────
  {
    id: 'showcase2-smartphone-pro-frame',
    name: 'Smartphone Pro',
    category: 'showcase2',
    hasBakedText: true,
    qrViewBox: { x: 162, y: 200, width: 125, height: 160 },
    textViewBox: { x: 100, y: 510, width: 250, height: 40 },
    svgTemplate: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 450 550" width="100%" height="100%">
<style type="text/css">
.frame-color{fill:#000000;}
.background-color{fill:#FFFFFF;}
.text-color{fill:#FFFFFF;}
</style>
<rect x="82" y="30" width="286" height="466" rx="42" fill="#FFFFFF" stroke="#232323" stroke-width="12.5" />
<rect x="75" y="102" width="7.5" height="24" rx="3.5" fill="#232323" />
<rect x="75" y="185" width="7.5" height="34" rx="3.5" fill="#232323" />
<rect x="75" y="232" width="7.5" height="34" rx="3.5" fill="#232323" />
<rect x="367.5" y="142" width="7.5" height="42" rx="3.5" fill="#232323" />
<rect x="177" y="50" width="96" height="15" rx="7.5" fill="#232323" />
<g fill="none" stroke="#232323" stroke-width="6.5" stroke-linecap="square">
<path d="M 148 208 V 186 H 170" />
<path d="M 302 208 V 186 H 280" />
<path d="M 148 354 V 376 H 170" />
<path d="M 302 354 V 376 H 280" />
</g>
<path d="M 210 460 L 225 442 L 240 460 Z" fill="#232323" />
<g font-family="'Arial Black', Impact, sans-serif" font-weight="900" fill="#232323" font-size="34" letter-spacing="1">
<text x="225" y="535" text-anchor="middle" data-baked="cta">SCAN HERE</text>
</g>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── V8. Crosshair Card Frame (baked "SCAN TO OPEN") ────────────────────
  {
    id: 'showcase2-crosshair-card-frame',
    name: 'Crosshair Card',
    category: 'showcase2',
    hasBakedText: true,
    qrViewBox: { x: 90, y: 90, width: 270, height: 270 },
    textViewBox: { x: 85, y: 443, width: 280, height: 54 },
    svgTemplate: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 450 550" width="100%" height="100%">
<style type="text/css">
.frame-color{fill:#000000;}
.background-color{fill:#FFFFFF;}
.text-color{fill:#FFFFFF;}
</style>
<rect x="20" y="20" width="410" height="510" rx="36" fill="#F8FAFC" stroke="#0F172A" stroke-width="4"/>
<path d="M 225 10 V 30 M 225 520 V 540 M 10 275 H 30 M 420 275 H 440" stroke="#0F172A" stroke-width="4" stroke-linecap="round"/>
<rect x="50" y="50" width="350" height="350" rx="24" fill="#FFFFFF" stroke="#0F172A" stroke-width="12" />
<circle cx="85" cy="85" r="8" fill="#0F172A" />
<circle cx="365" cy="85" r="8" fill="#0F172A" />
<circle cx="85" cy="365" r="8" fill="#0F172A" />
<circle cx="365" cy="365" r="8" fill="#0F172A" />
<g transform="translate(225, 455)">
<path d="M -15 -12 L 0 -24 L 15 -12 Z" fill="#0F172A" />
<rect x="-140" y="-12" width="280" height="54" rx="16" fill="#0F172A" />
<text x="0" y="23" font-family="'Arial Black', Impact, sans-serif" font-weight="900" fill="#FFFFFF" font-size="24" text-anchor="middle" letter-spacing="3" data-baked="cta">SCAN TO OPEN</text>
</g>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── V9. Angled Plate Frame (baked "SCAN ME") ───────────────────────────
  {
    id: 'showcase2-angled-plate-frame',
    name: 'Angled Plate',
    category: 'showcase2',
    hasBakedText: true,
    qrViewBox: { x: 100, y: 100, width: 250, height: 250 },
    textViewBox: { x: 130, y: 425, width: 190, height: 40 },
    svgTemplate: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 450 550" width="100%" height="100%">
<style type="text/css">
.frame-color{fill:#000000;}
.background-color{fill:#FFFFFF;}
.text-color{fill:#FFFFFF;}
</style>
<path d="M 70 30 H 380 L 420 70 V 420 L 370 470 H 260 L 225 505 L 190 470 H 80 L 30 420 V 70 Z" fill="#FFFFFF" stroke="#1E1E24" stroke-width="10" stroke-linejoin="round" />
<path d="M 65 110 V 65 H 110 M 385 110 V 65 H 340 M 65 340 V 385 H 110 M 385 340 V 385 H 340" fill="none" stroke="#1E1E24" stroke-width="6" stroke-linecap="square"/>
<rect x="85" y="85" width="280" height="280" rx="12" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="2" />
<g transform="translate(225, 440)">
<text x="0" y="0" font-family="'Arial Black', Impact, sans-serif" font-weight="900" fill="#1E1E24" font-size="28" text-anchor="middle" letter-spacing="1" data-baked="cta">SCAN ME</text>
<line x1="-60" y1="12" x2="60" y2="12" stroke="#1E1E24" stroke-width="4" stroke-linecap="round" />
</g>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── V10. Hangtag Pull Frame (baked "PULL CODE") ────────────────────────
  {
    id: 'showcase2-hangtag-pull-frame',
    name: 'Hangtag Pull',
    category: 'showcase2',
    hasBakedText: true,
    qrViewBox: { x: 85, y: 140, width: 250, height: 280 },
    textViewBox: { x: 36, y: 470, width: 348, height: 93 },
    svgTemplate: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 600" width="100%" height="100%">
<style type="text/css">
.frame-color{fill:#000000;}
.background-color{fill:#FFFFFF;}
.text-color{fill:#FFFFFF;}
</style>
<path d="M 90 20 H 330 L 390 80 V 550 A 24 24 0 0 1 366 574 H 54 A 24 24 0 0 1 30 550 V 80 Z" fill="#FFFFFF" stroke="#111827" stroke-width="12" stroke-linejoin="round"/>
<circle cx="210" cy="55" r="14" fill="none" stroke="#111827" stroke-width="8" />
<line x1="55" y1="150" x2="55" y2="400" stroke="#111827" stroke-width="12" stroke-linecap="round"/>
<line x1="365" y1="150" x2="365" y2="400" stroke="#111827" stroke-width="12" stroke-linecap="round"/>
<path d="M 36 470 H 384 V 545 A 18 18 0 0 1 366 563 H 54 A 18 18 0 0 1 36 545 Z" fill="#111827" />
<text x="210" y="525" font-family="'Arial Black', Impact, sans-serif" font-weight="900" fill="#FFFFFF" font-size="38" text-anchor="middle" letter-spacing="2" data-baked="cta">PULL CODE</text>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── V11. Arch Boutique Frame (baked "DISCOVER MORE") ───────────────────
  {
    id: 'showcase2-arch-boutique-frame',
    name: 'Arch Boutique',
    category: 'showcase2',
    hasBakedText: true,
    qrViewBox: { x: 75, y: 130, width: 250, height: 250 },
    textViewBox: { x: 100, y: 430, width: 200, height: 70 },
    svgTemplate: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 560" width="100%" height="100%">
<style type="text/css">
.frame-color{fill:#000000;}
.background-color{fill:#FFFFFF;}
.text-color{fill:#FFFFFF;}
</style>
<path d="M 40 500 V 200 A 160 160 0 0 1 360 200 V 500 Z" fill="none" stroke="#1A1A1A" stroke-width="10" stroke-linecap="round"/>
<line x1="25" y1="525" x2="375" y2="525" stroke="#1A1A1A" stroke-width="10" stroke-linecap="round" />
<path d="M 200 65 L 210 75 L 200 85 L 190 75 Z" fill="#1A1A1A" />
<g font-family="'Helvetica Neue', Arial, sans-serif" font-weight="700" fill="#1A1A1A" letter-spacing="5">
<text x="204" y="450" font-size="20" text-anchor="middle" data-baked="cta">DISCOVER</text>
<text x="204" y="485" font-size="28" font-weight="900" text-anchor="middle" data-baked="cta">MORE</text>
</g>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── V12. Blue Wave Frame (baked "SCAN HERE") ───────────────────────────
  {
    id: 'showcase2-blue-wave-frame',
    name: 'Blue Wave',
    category: 'showcase2',
    hasBakedText: true,
    qrViewBox: { x: 95, y: 80, width: 260, height: 300 },
    textViewBox: { x: 60, y: 461, width: 220, height: 50 },
    svgTemplate: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 450 550" width="100%" height="100%">
<style type="text/css">
.frame-color{fill:#000000;}
.background-color{fill:#FFFFFF;}
.text-color{fill:#FFFFFF;}
</style>
<rect x="30" y="30" width="390" height="490" rx="48" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="4" />
<path d="M 60 140 V 85 A 45 45 0 0 1 105 40 H 345 A 45 45 0 0 1 390 85 V 380 A 45 45 0 0 1 345 425 H 60" fill="none" stroke="#2563EB" stroke-width="20" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M 60 220 V 300" stroke="#2563EB" stroke-width="10" stroke-linecap="round" />
<g transform="translate(60, 475)">
<path d="M 25 -14 L 35 -24 L 45 -14 Z" fill="#2563EB" />
<rect x="0" y="-14" width="220" height="50" rx="14" fill="#2563EB" />
<text x="110" y="18" font-family="'Arial Black', Impact, sans-serif" font-weight="900" fill="#FFFFFF" font-size="20" text-anchor="middle" letter-spacing="1" data-baked="cta">SCAN HERE</text>
</g>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── V13. Neon Slate Frame (baked "SCAN TO UNLOCK") ─────────────────────
  {
    id: 'showcase2-neon-slate-frame',
    name: 'Neon Slate',
    category: 'showcase2',
    hasBakedText: true,
    qrViewBox: { x: 100, y: 100, width: 250, height: 250 },
    textViewBox: { x: 65, y: 430, width: 320, height: 54 },
    svgTemplate: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 450 560" width="100%" height="100%">
<style type="text/css">
.frame-color{fill:#000000;}
.background-color{fill:#FFFFFF;}
.text-color{fill:#FFFFFF;}
</style>
<rect x="20" y="20" width="410" height="520" rx="44" fill="#0F172A" />
<path d="M 65 110 V 70 A 10 10 0 0 1 75 60 H 115" fill="none" stroke="#38BDF8" stroke-width="6" stroke-linecap="round" />
<path d="M 385 110 V 70 A 10 10 0 0 0 375 60 H 335" fill="none" stroke="#38BDF8" stroke-width="6" stroke-linecap="round" />
<path d="M 65 340 V 380 A 10 10 0 0 0 75 390 H 115" fill="none" stroke="#38BDF8" stroke-width="6" stroke-linecap="round" />
<path d="M 385 340 V 380 A 10 10 0 0 1 375 390 H 335" fill="none" stroke="#38BDF8" stroke-width="6" stroke-linecap="round" />
<rect x="75" y="75" width="300" height="300" rx="20" fill="#FFFFFF" />
<g transform="translate(225, 455)">
<rect x="-160" y="-25" width="320" height="54" rx="27" fill="#1E293B" stroke="#38BDF8" stroke-width="3" />
<circle cx="-125" cy="2" r="18" fill="#38BDF8" />
<path d="M -130 -4 L -121 2 L -130 8 M -124 -4 L -115 2 L -124 8" fill="none" stroke="#0F172A" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />
<text x="25" y="10" font-family="system-ui, -apple-system, sans-serif" font-weight="800" fill="#FFFFFF" font-size="18" text-anchor="middle" letter-spacing="1.5" data-baked="cta">SCAN TO UNLOCK</text>
</g>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── V14. Insta Gradient Frame (baked "SCAN ME") ────────────────────────
  {
    id: 'showcase2-insta-gradient-frame',
    name: 'Insta Gradient',
    category: 'showcase2',
    hasBakedText: true,
    qrViewBox: { x: 100, y: 100, width: 250, height: 250 },
    textViewBox: { x: 95, y: 457, width: 260, height: 56 },
    svgTemplate: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 450 560" width="100%" height="100%">
<style type="text/css">
.frame-color{fill:#000000;}
.background-color{fill:#FFFFFF;}
.text-color{fill:#FFFFFF;}
</style>
<defs>
<linearGradient id="instaCatchyGrad" x1="0%" y1="100%" x2="100%" y2="0%">
<stop offset="0%" stop-color="#F97316" />
<stop offset="50%" stop-color="#EC4899" />
<stop offset="100%" stop-color="#8B5CF6" />
</linearGradient>
</defs>
<rect x="25" y="25" width="400" height="400" rx="100" fill="none" stroke="url(#instaCatchyGrad)" stroke-width="12" />
<rect x="65" y="65" width="320" height="320" rx="72" fill="#FFFFFF" />
<circle cx="225" cy="225" r="135" fill="none" stroke="#F1F5F9" stroke-width="3" stroke-dasharray="10, 8" />
<g transform="translate(225, 485)">
<rect x="-130" y="-28" width="260" height="56" rx="28" fill="url(#instaCatchyGrad)" />
<path d="M -85 -6 H -75 L -72 -11 H -58 L -55 -6 H -45 A 5 5 0 0 1 -40 -1 V 11 A 5 5 0 0 1 -45 16 H -85 A 5 5 0 0 1 -90 11 V -1 A 5 5 0 0 1 -85 -6 Z" fill="#FFFFFF" />
<circle cx="-65" cy="5" r="6" fill="none" stroke="url(#instaCatchyGrad)" stroke-width="3" />
<text x="25" y="8" font-family="system-ui, -apple-system, sans-serif" font-weight="900" fill="#FFFFFF" font-size="20" text-anchor="middle" letter-spacing="1" data-baked="cta">SCAN ME</text>
</g>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── V15. Tap Scan Frame (baked "TAP / SCAN") ───────────────────────────
  {
    id: 'showcase2-tap-scan-frame',
    name: 'Tap Scan',
    category: 'showcase2',
    hasBakedText: true,
    qrViewBox: { x: 95, y: 95, width: 250, height: 250 },
    textViewBox: { x: 70, y: 430, width: 300, height: 50 },
    svgTemplate: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 440 600" width="100%" height="100%">
<style type="text/css">
.frame-color{fill:#000000;}
.background-color{fill:#FFFFFF;}
.text-color{fill:#FFFFFF;}
</style>
<path d="M 30 30 H 410 V 430 L 330 510 H 30 Z" fill="#000000" stroke="#000000" stroke-width="8" stroke-linejoin="round" />
<path d="M 45 45 H 395 V 420 L 320 495 H 45 Z" fill="#E1FF01" />
<rect x="70" y="70" width="300" height="300" rx="8" fill="#FFFFFF" stroke="#000000" stroke-width="4" />
<g transform="translate(70, 445)">
<rect x="0" y="-15" width="45" height="8" fill="#000000" />
<text x="0" y="24" font-family="'Arial Black', Impact, sans-serif" font-weight="900" fill="#000000" font-size="36" text-anchor="start" letter-spacing="-1" data-baked="cta">TAP / SCAN</text>
</g>
<line x1="395" y1="70" x2="375" y2="70" stroke="#000000" stroke-width="4" />
<line x1="395" y1="70" x2="395" y2="90" stroke="#000000" stroke-width="4" />
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── V16. Organic Fluid Frame (baked "YUM! SCAN") ───────────────────────
  {
    id: 'showcase2-organic-fluid-frame',
    name: 'Organic Fluid',
    category: 'showcase2',
    hasBakedText: true,
    qrViewBox: { x: 95, y: 95, width: 250, height: 250 },
    textViewBox: { x: 100, y: 455, width: 240, height: 54 },
    svgTemplate: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 440 560" width="100%" height="100%">
<style type="text/css">
.frame-color{fill:#000000;}
.background-color{fill:#FFFFFF;}
.text-color{fill:#FFFFFF;}
</style>
<path d="M 80 40 C 160 25, 280 25, 360 40 C 420 75, 425 180, 410 270 C 395 360, 370 410, 330 430 C 280 445, 160 445, 110 430 C 65 410, 40 350, 30 270 C 20 180, 35 75, 80 40 Z" fill="#FFFFFF" stroke="#6366F1" stroke-width="14" stroke-linejoin="round" />
<circle cx="55" cy="95" r="14" fill="#6366F1" />
<circle cx="375" cy="70" r="8" fill="#4F46E5" />
<circle cx="395" cy="340" r="18" fill="#818CF8" />
<g transform="translate(220, 480)">
<rect x="-120" y="-20" width="240" height="54" rx="27" fill="#4F46E5" />
<rect x="-120" y="-25" width="240" height="54" rx="27" fill="#6366F1" stroke="#FFFFFF" stroke-width="3" />
<text x="0" y="10" font-family="'Arial Black', Impact, sans-serif" font-weight="900" fill="#FFFFFF" font-size="22" text-anchor="middle" letter-spacing="1" data-baked="cta">YUM! SCAN</text>
</g>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── V17. Cyber Hex Frame (baked "LINK DETECTED") ───────────────────────
  {
    id: 'showcase2-cyber-hex-frame',
    name: 'Cyber Hex',
    category: 'showcase2',
    hasBakedText: true,
    qrViewBox: { x: 100, y: 95, width: 250, height: 250 },
    textViewBox: { x: 65, y: 440, width: 320, height: 50 },
    svgTemplate: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 450 560" width="100%" height="100%">
<style type="text/css">
.frame-color{fill:#000000;}
.background-color{fill:#FFFFFF;}
.text-color{fill:#FFFFFF;}
</style>
<rect x="25" y="25" width="400" height="510" rx="32" fill="#05050A" stroke="#1F2937" stroke-width="2" />
<rect x="64" y="74" width="310" height="310" rx="24" fill="none" stroke="#06B6D4" stroke-width="4" opacity="0.6" />
<rect x="70" y="65" width="310" height="310" rx="24" fill="#FFFFFF" stroke="#EC4899" stroke-width="12" />
<circle cx="70" cy="65" r="10" fill="#06B6D4" />
<circle cx="380" cy="65" r="10" fill="#06B6D4" />
<circle cx="70" cy="375" r="10" fill="#06B6D4" />
<circle cx="380" cy="375" r="10" fill="#06B6D4" />
<g transform="translate(225, 465)">
<path d="M -140 -25 H 140 L 160 25 H -160 Z" fill="#EC4899" />
<text x="0" y="8" font-family="'Arial Black', Impact, sans-serif" font-weight="900" fill="#000000" font-size="24" text-anchor="middle" letter-spacing="3" data-baked="cta">LINK DETECTED</text>
</g>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── V18. Verified Slate Frame (baked "SCAN TO ACCESS") ─────────────────
  {
    id: 'showcase2-verified-slate-frame',
    name: 'Verified Slate',
    category: 'showcase2',
    hasBakedText: true,
    qrViewBox: { x: 95, y: 175, width: 260, height: 260 },
    textViewBox: { x: 100, y: 488, width: 250, height: 30 },
    svgTemplate: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 450 560" width="100%" height="100%">
<style type="text/css">
.frame-color{fill:#000000;}
.background-color{fill:#FFFFFF;}
.text-color{fill:#FFFFFF;}
</style>
<rect x="25" y="25" width="400" height="510" rx="36" fill="#111827" stroke="#1F2937" stroke-width="4" />
<line x1="25" y1="110" x2="425" y2="110" stroke="#1F2937" stroke-width="3" />
<g transform="translate(65, 68)">
<circle cx="0" cy="0" r="16" fill="#10B981" />
<path d="M -7 -1 L -2 4 L 7 -5" fill="none" stroke="#FFFFFF" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" />
</g>
<text x="96" y="74" font-family="system-ui, -apple-system, sans-serif" font-weight="700" fill="#9CA3AF" font-size="15" letter-spacing="1" data-baked="cta">SECURE VERIFIED CONNECTION</text>
<rect x="65" y="145" width="320" height="320" rx="24" fill="#FFFFFF" />
<text x="225" y="508" font-family="system-ui, -apple-system, sans-serif" font-weight="800" fill="#F9FAFB" font-size="20" text-anchor="middle" letter-spacing="2" data-baked="cta">SCAN TO ACCESS</text>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── V19. Arch Ribbon Frame (baked "Scan to Explore") ───────────────────
  {
    id: 'showcase2-arch-ribbon-frame',
    name: 'Arch Ribbon',
    category: 'showcase2',
    hasBakedText: true,
    qrViewBox: { x: 100, y: 180, width: 250, height: 250 },
    textViewBox: { x: 130, y: 455, width: 190, height: 50 },
    svgTemplate: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 450 580" width="100%" height="100%">
<style type="text/css">
.frame-color{fill:#000000;}
.background-color{fill:#FFFFFF;}
.text-color{fill:#FFFFFF;}
</style>
<path d="M 55 530 V 220 A 170 170 0 0 1 395 220 V 530 Z" fill="#FFFFFF" stroke="#0F172A" stroke-width="8" stroke-linejoin="round"/>
<path d="M 95 30 H 165 V 150 L 130 125 L 95 150 Z" fill="#0F172A" />
<path d="M 130 60 L 133 68 L 141 68 L 135 73 L 137 81 L 130 76 L 123 81 L 125 73 L 119 68 L 127 68 Z" fill="#FFFFFF" />
<g font-family="'Times New Roman', Times, serif" font-style="italic" fill="#0F172A">
<text x="225" y="475" font-size="22" font-weight="bold" text-anchor="middle" letter-spacing="1" data-baked="cta">Scan to Explore</text>
<line x1="165" y1="495" x2="285" y2="495" stroke="#0F172A" stroke-width="2" />
</g>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── V20. Ticket Play Frame (baked "TAP TO PLAY") ───────────────────────
  {
    id: 'showcase2-ticket-play-frame',
    name: 'Ticket Play',
    category: 'showcase2',
    hasBakedText: true,
    qrViewBox: { x: 95, y: 95, width: 250, height: 250 },
    textViewBox: { x: 75, y: 480, width: 290, height: 40 },
    svgTemplate: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 440 580" width="100%" height="100%">
<style type="text/css">
.frame-color{fill:#000000;}
.background-color{fill:#FFFFFF;}
.text-color{fill:#FFFFFF;}
</style>
<path d="M 40 30 H 400 A 15 15 0 0 1 415 45 V 400 A 20 20 0 0 0 395 420 A 20 20 0 0 0 415 440 V 535 A 15 15 0 0 1 400 550 H 40 A 15 15 0 0 1 25 535 V 440 A 20 20 0 0 0 45 420 A 20 20 0 0 0 25 400 V 45 A 15 15 0 0 1 40 30 Z" fill="#0D0D12" stroke="#1F2937" stroke-width="4" />
<rect x="65" y="65" width="310" height="310" rx="16" fill="#FFFFFF" stroke="#F43F5E" stroke-width="12" />
<line x1="55" y1="420" x2="385" y2="420" stroke="#374151" stroke-width="4" stroke-dasharray="12, 10" />
<g transform="translate(220, 500)">
<path d="M -130 -20 H 130 L 145 15 H -145 Z" fill="#F43F5E" />
<text x="0" y="5" font-family="'Arial Black', Impact, sans-serif" font-weight="900" fill="#000000" font-size="24" text-anchor="middle" letter-spacing="3" data-baked="cta">TAP TO PLAY</text>
</g>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── V21. Dashboard Online Frame (baked "SCAN QUICK LINK") ──────────────
  {
    id: 'showcase2-dashboard-online-frame',
    name: 'Dashboard Online',
    category: 'showcase2',
    hasBakedText: true,
    qrViewBox: { x: 95, y: 165, width: 250, height: 250 },
    textViewBox: { x: 95, y: 482, width: 250, height: 30 },
    svgTemplate: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 440 560" width="100%" height="100%">
<style type="text/css">
.frame-color{fill:#000000;}
.background-color{fill:#FFFFFF;}
.text-color{fill:#FFFFFF;}
</style>
<rect x="25" y="25" width="390" height="510" rx="32" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="4" />
<g transform="translate(60, 65)">
<rect x="0" y="0" width="115" height="34" rx="17" fill="#DCFCE7" />
<circle cx="22" cy="17" r="5" fill="#22C55E" />
<text x="42" y="22" font-family="system-ui, -apple-system, sans-serif" font-weight="700" fill="#15803D" font-size="13" letter-spacing="1">ONLINE</text>
</g>
<text x="375" y="87" font-family="system-ui, -apple-system, sans-serif" font-weight="800" fill="#94A3B8" font-size="14" text-anchor="end" letter-spacing="1">CONNECTED.1</text>
<rect x="60" y="130" width="320" height="320" rx="24" fill="none" stroke="#0F172A" stroke-width="12" />
<text x="220" y="502" font-family="system-ui, -apple-system, sans-serif" font-weight="900" fill="#0F172A" font-size="22" text-anchor="middle" letter-spacing="0.5" data-baked="cta">SCAN QUICK LINK</text>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── Showcase V3: 4 new general-purpose frames (user-provided SVGs) ──────────
  // Each frame preserves the user's original visuals + baked CTA text.
  // hasBakedText: true → baked text acts as default; user can type to replace it.

  // S3-1. Check In (yellow panel, 400×400)
  {
    id: 'showcase3-check-in-frame',
    name: 'Check In',
    category: 'showcase3',
    hasBakedText: true,
    qrViewBox: { x: 50, y: 170, width: 180, height: 180 },
    textViewBox: { x: 0, y: 0, width: 400, height: 100 },
    svgTemplate: `<svg width="400" height="400" viewBox="0 0 400 400" fill="none" xmlns="http://www.w3.org/2000/svg">
<style>.frame-color{fill:#FFCC00;}.background-color{fill:#FFFFFF;}.text-color{fill:#FFFFFF;}</style>
<rect width="400" height="400" rx="40" fill="#FFFFFF" class="background-color"/>
<path d="M160 0H360C382.091 0 400 17.9086 400 40V360C400 382.091 382.091 400 360 400H260C320 340 260 280 320 220C260 160 320 100 260 40C250 20 240 0 160 0Z" fill="#FFCC00" class="frame-color"/>
<path d="M0 40C0 17.9086 17.9086 0 40 0H200V120H0V40Z" fill="#FFCC00" class="frame-color"/>
<circle cx="340" cy="80" r="25" fill="#FFFFFF" class="background-color"/>
<circle cx="350" cy="180" r="12" fill="#FFFFFF" class="background-color"/>
<text x="35" y="75" fill="#FFFFFF" font-family="Arial, sans-serif" font-size="26" font-weight="bold" letter-spacing="1" data-baked="cta">CHECK IN</text>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // S3-2. QR Code Column (black left column, 400×400)
  {
    id: 'showcase3-qr-column-frame',
    name: 'QR Code Column',
    category: 'showcase3',
    hasBakedText: true,
    qrViewBox: { x: 180, y: 50, width: 170, height: 170 },
    textViewBox: { x: 180, y: 300, width: 200, height: 80 },
    svgTemplate: `<svg width="400" height="400" viewBox="0 0 400 400" fill="none" xmlns="http://www.w3.org/2000/svg">
<style>.frame-color{fill:#242424;}.background-color{fill:#FFFFFF;}.text-color{fill:#FFFFFF;}</style>
<rect width="400" height="400" rx="40" fill="#FFFFFF" class="background-color"/>
<path d="M0 40C0 17.9086 17.9086 0 40 0H160V400H40C17.9086 400 0 382.091 0 360V400V40Z" fill="#242424" class="frame-color"/>
<path d="M0 360C0 382.091 17.9086 400 40 400H360C382.091 400 400 382.091 400 360V260C360 280 320 240 280 260C240 280 200 240 160 260C120 280 80 240 40 260C20 270 0 260 0 260V360Z" fill="#242424" class="frame-color"/>
<path d="M30 330L45 345M45 330L30 345" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round"/>
<text x="210" y="340" fill="#FFFFFF" font-family="Arial, sans-serif" font-size="28" font-weight="bold" letter-spacing="2" data-baked="cta">QR CODE</text>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // S3-3. Scan Me Blue (blue wavy with white card, 400×400)
  {
    id: 'showcase3-scan-blue-frame',
    name: 'Scan Me Blue',
    category: 'showcase3',
    hasBakedText: true,
    qrViewBox: { x: 100, y: 130, width: 200, height: 200 },
    textViewBox: { x: 0, y: 0, width: 400, height: 100 },
    svgTemplate: `<svg width="400" height="400" viewBox="0 0 400 400" fill="none" xmlns="http://www.w3.org/2000/svg">
<style>.frame-color{fill:#3B71CA;}.background-color{fill:#FFFFFF;}.text-color{fill:#FFFFFF;}</style>
<rect width="400" height="400" rx="40" fill="#3B71CA" class="frame-color"/>
<path d="M0 250C100 220 200 280 300 230C360 200 400 220 400 220V400H0V250Z" fill="#2A5C91" fill-opacity="0.5"/>
<path d="M0 120C120 160 240 80 400 140V0H0V120Z" fill="#4B81DA" fill-opacity="0.4"/>
<path d="M330 90C340 85 350 95 360 90M330 100C340 95 350 105 360 100" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round"/>
<path d="M70 120H330V320C265 300 200 340 135 320C100 310 70 320 70 320V120Z" fill="#FFFFFF" class="background-color"/>
<text x="135" y="85" fill="#FFFFFF" font-family="Arial, sans-serif" font-size="26" font-weight="bold" letter-spacing="1" data-baked="cta">SCAN ME</text>
<text x="145" y="360" fill="#FFFFFF" font-family="Arial, sans-serif" font-size="20" font-weight="bold" letter-spacing="1" data-baked="cta">QR CODE</text>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // S3-4. Attention Please (pink frame, QR bottom-right, 400×400)
  {
    id: 'showcase3-attention-frame',
    name: 'Attention Please',
    category: 'showcase3',
    hasBakedText: true,
    qrViewBox: { x: 250, y: 250, width: 120, height: 120 },
    textViewBox: { x: 40, y: 80, width: 180, height: 80 },
    svgTemplate: `<svg width="400" height="400" viewBox="0 0 400 400" fill="none" xmlns="http://www.w3.org/2000/svg">
<style>.frame-color{fill:#E74694;}.background-color{fill:#FFFFFF;}.text-color{fill:#FFFFFF;}</style>
<rect width="400" height="400" rx="40" fill="#FFFFFF" class="background-color"/>
<path d="M0 40C0 17.9086 17.9086 0 40 0H360C382.091 0 400 17.9086 400 40V220H260C240 220 220 240 220 260V400H40C17.9086 400 0 382.091 0 360V40Z" fill="#E74694" class="frame-color"/>
<circle cx="310" cy="110" r="35" stroke="#FFFFFF" stroke-width="16" fill="none"/>
<circle cx="90" cy="310" r="18" fill="#FFFFFF" class="background-color"/>
<text x="40" y="105" fill="#FFFFFF" font-family="Arial, sans-serif" font-size="24" font-weight="bold" data-baked="cta">ATTENTION</text>
<text x="40" y="135" fill="#FFFFFF" font-family="Arial, sans-serif" font-size="22" font-weight="bold" data-baked="cta">PLEASE</text>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── WiFi Special: 7 WiFi-themed frames (user-provided SVGs) ─────────────────
  // Each frame has WiFi-themed baked text (SSID/password hints, "SCAN TO CONNECT", etc.)
  // hasBakedText: true → baked text acts as default; user can type to replace it.

  // W-1. Instant WiFi (gradient top banner, 400×500)
  {
    id: 'wifi-instant-frame',
    name: 'Instant WiFi',
    category: 'wifi',
    hasBakedText: true,
    qrViewBox: { x: 75, y: 170, width: 250, height: 250 },
    textViewBox: { x: 40, y: 40, width: 320, height: 60 },
    svgTemplate: `<svg width="400" height="500" viewBox="0 0 400 500" fill="none" xmlns="http://www.w3.org/2000/svg">
<defs>
<linearGradient id="premiumGrad" x1="0%" y1="0%" x2="100%" y2="100%">
<stop offset="0%" stop-color="#FF416C"/>
<stop offset="100%" stop-color="#FF4B2B"/>
</linearGradient>
</defs>
<style>.frame-color{fill:#FF416C;}.background-color{fill:#FFFFFF;}.text-color{fill:#FFFFFF;}</style>
<rect width="400" height="500" rx="30" fill="#FFFFFF" class="background-color"/>
<rect x="2" y="2" width="396" height="496" rx="28" stroke="#F3F4F6" stroke-width="4"/>
<path d="M0 0H400V120C320 150 240 90 0 130V0Z" fill="url(#premiumGrad)"/>
<text x="40" y="55" fill="#FFFFFF" font-family="'Montserrat', sans-serif" font-size="26" font-weight="800" data-baked="cta">INSTANT WI-FI</text>
<text x="40" y="80" fill="#FFFFFF" font-family="sans-serif" font-size="14" opacity="0.85" data-baked="cta">Scan camera to match connection</text>
<path d="M340 0L370 40H400V0H340Z" fill="#FFFFFF" opacity="0.2"/>
<rect x="75" y="170" width="250" height="250" rx="20" fill="#FFFFFF" class="background-color" stroke="#F3F4F6" stroke-width="3"/>
<path d="M95 200H105M95 200V210" stroke="url(#premiumGrad)" stroke-width="3" stroke-linecap="round"/>
<path d="M305 200H295M305 200V210" stroke="url(#premiumGrad)" stroke-width="3" stroke-linecap="round"/>
<path d="M95 390H105M95 390V380" stroke="url(#premiumGrad)" stroke-width="3" stroke-linecap="round"/>
<path d="M305 390H295M305 390V380" stroke="url(#premiumGrad)" stroke-width="3" stroke-linecap="round"/>
<circle cx="200" cy="450" r="18" fill="url(#premiumGrad)" fill-opacity="0.1"/>
<path d="M194 448C197 445 203 445 206 448M191 445C196 440 204 440 209 445" stroke="url(#premiumGrad)" stroke-width="2" stroke-linecap="round"/>
<circle cx="200" cy="452" r="2" fill="url(#premiumGrad)"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // W-2. Be Our Guest (dark top, earthy base, 400×500)
  {
    id: 'wifi-guest-frame',
    name: 'Be Our Guest',
    category: 'wifi',
    hasBakedText: true,
    qrViewBox: { x: 75, y: 200, width: 250, height: 250 },
    textViewBox: { x: 40, y: 40, width: 320, height: 120 },
    svgTemplate: `<svg width="400" height="500" viewBox="0 0 400 500" fill="none" xmlns="http://www.w3.org/2000/svg">
<style>.frame-color{fill:#2D3748;}.background-color{fill:#EFECE7;}.text-color{fill:#FFFFFF;}</style>
<rect width="400" height="500" rx="32" fill="#EFECE7" class="background-color"/>
<path d="M0 32C0 14.3137 14.3137 0 32 0H368C385.686 0 400 14.3137 400 32V180H0V32Z" fill="#2D3748" class="frame-color"/>
<text x="40" y="65" fill="#D6CFC7" font-family="sans-serif" font-size="13" font-weight="600" letter-spacing="4" data-baked="cta">HELLO THERE,</text>
<text x="40" y="105" fill="#FFFFFF" font-family="'Helvetica Neue', sans-serif" font-size="32" font-weight="bold" data-baked="cta">Be Our Guest.</text>
<text x="40" y="140" fill="#A0AEC0" font-family="sans-serif" font-size="14" data-baked="cta">Scan the frame below to auto-connect</text>
<rect x="75" y="200" width="250" height="250" rx="24" fill="#FFFFFF" class="background-color"/>
<text x="65" y="480" fill="#4A5568" font-family="sans-serif" font-size="13" font-weight="bold" data-baked="cta">Network: <tspan font-weight="normal" fill="#718096">Nordic_Stay_2G</tspan></text>
<text x="335" y="480" fill="#4A5568" font-family="sans-serif" font-size="13" font-weight="bold" text-anchor="end" data-baked="cta">Password: <tspan font-weight="normal" fill="#718096">quietplace32</tspan></text>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // W-3. Scan To Connect (minimal bordered, 400×520)
  {
    id: 'wifi-connect-frame',
    name: 'Scan To Connect',
    category: 'wifi',
    hasBakedText: true,
    qrViewBox: { x: 80, y: 155, width: 240, height: 240 },
    textViewBox: { x: 0, y: 60, width: 400, height: 60 },
    svgTemplate: `<svg width="400" height="520" viewBox="0 0 400 520" fill="none" xmlns="http://www.w3.org/2000/svg">
<style>.frame-color{fill:#111111;}.background-color{fill:#FFFFFF;}.text-color{fill:#111111;}</style>
<rect width="400" height="520" rx="0" fill="#FFFFFF" class="background-color"/>
<rect x="25" y="25" width="350" height="470" rx="0" stroke="#111111" stroke-width="2"/>
<text x="200" y="85" fill="#111111" font-family="Arial, sans-serif" font-size="16" font-weight="bold" text-anchor="middle" letter-spacing="6" data-baked="cta">SCAN TO CONNECT</text>
<path d="M170 110H230" stroke="#111111" stroke-width="1"/>
<rect x="80" y="155" width="240" height="240" rx="0" fill="#FFFFFF" class="background-color" stroke="#111111" stroke-width="1"/>
<text x="200" y="445" fill="#111111" font-family="Arial, sans-serif" font-size="13" text-anchor="middle" font-weight="bold" letter-spacing="1" data-baked="cta">NETWORK: <tspan font-weight="normal">Executive_Suite</tspan></text>
<text x="200" y="470" fill="#111111" font-family="Arial, sans-serif" font-size="13" text-anchor="middle" font-weight="bold" letter-spacing="1" data-baked="cta">PASSWORD: <tspan font-weight="normal">privatenet88</tspan></text>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // W-4. The Key To The Net (arch portal, 450×600)
  {
    id: 'wifi-key-frame',
    name: 'The Key To The Net',
    category: 'wifi',
    hasBakedText: true,
    qrViewBox: { x: 155, y: 200, width: 140, height: 140 },
    textViewBox: { x: 50, y: 30, width: 350, height: 60 },
    svgTemplate: `<svg width="450" height="600" viewBox="0 0 450 600" fill="none" xmlns="http://www.w3.org/2000/svg">
<style>.frame-color{fill:#222222;}.background-color{fill:#FFFFFF;}.text-color{fill:#222222;}</style>
<rect width="450" height="600" fill="#FFFFFF" class="background-color"/>
<path d="M135 240V370H315V240C315 190.294 274.706 150 225 150C175.294 150 135 190.294 135 240Z" stroke="#222222" stroke-width="2" stroke-linecap="round"/>
<circle cx="225" cy="115" r="3" fill="#222222" class="frame-color"/>
<path d="M217 107C221 103 229 103 233 107" stroke="#222222" stroke-width="1.5" stroke-linecap="round"/>
<text x="225" y="65" fill="#222222" font-family="'Times New Roman', serif" font-size="20" font-weight="normal" text-anchor="middle" letter-spacing="6" data-baked="cta">THE KEY TO THE NET</text>
<rect x="155" y="200" width="140" height="140" rx="0" fill="#FBFBFB" stroke="#EAEAEA" stroke-width="1"/>
<text x="225" y="430" fill="#222222" font-family="Arial, sans-serif" font-size="13" font-weight="bold" text-anchor="middle" letter-spacing="2" data-baked="cta">SCAN TO UNLOCK</text>
<line x1="100" y1="480" x2="350" y2="480" stroke="#222222" stroke-width="0.5" opacity="0.3"/>
<text x="100" y="510" fill="#777777" font-family="Arial, sans-serif" font-size="11" data-baked="cta">SSID: <tspan fill="#222222" font-weight="bold">Residence_Private</tspan></text>
<text x="350" y="510" fill="#777777" font-family="Arial, sans-serif" font-size="11" text-anchor="end" data-baked="cta">PASS: <tspan fill="#222222" font-weight="bold">stayconnected</tspan></text>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // W-5. Please Log In (minimal italic, 450×600)
  {
    id: 'wifi-login-frame',
    name: 'Please Log In',
    category: 'wifi',
    hasBakedText: true,
    qrViewBox: { x: 150, y: 195, width: 150, height: 195 },
    textViewBox: { x: 50, y: 80, width: 350, height: 80 },
    svgTemplate: `<svg width="450" height="600" viewBox="0 0 450 600" fill="none" xmlns="http://www.w3.org/2000/svg">
<style>.frame-color{fill:#111111;}.background-color{fill:#FAF9F6;}.text-color{fill:#111111;}</style>
<rect width="450" height="600" fill="#FAF9F6" class="background-color"/>
<line x1="60" y1="300" x2="110" y2="300" stroke="#111111" stroke-width="1.5"/>
<line x1="340" y1="300" x2="390" y2="300" stroke="#111111" stroke-width="1.5"/>
<path d="M140 185H155V200" stroke="#111111" stroke-width="1.5"/>
<path d="M310 185H295V200" stroke="#111111" stroke-width="1.5"/>
<path d="M140 400H155V385" stroke="#111111" stroke-width="1.5"/>
<path d="M310 400H295V385" stroke="#111111" stroke-width="1.5"/>
<rect x="150" y="195" width="150" height="195" fill="#FFFFFF" class="background-color" opacity="0.4"/>
<text x="225" y="110" fill="#111111" font-family="'Helvetica Neue', Arial, sans-serif" font-size="14" font-weight="300" text-anchor="middle" letter-spacing="5" data-baked="cta">PLEASE, LOG IN</text>
<text x="225" y="135" fill="#111111" font-family="'Playfair Display', serif" font-size="22" font-style="italic" text-anchor="middle" data-baked="cta">Make Yourself At Home</text>
<text x="225" y="460" fill="#111111" font-family="'Helvetica Neue', Arial, sans-serif" font-size="12" font-weight="bold" text-anchor="middle" letter-spacing="1" data-baked="cta">NETWORK: <tspan font-weight="300">Atelier_Guest</tspan></text>
<text x="225" y="485" fill="#111111" font-family="'Helvetica Neue', Arial, sans-serif" font-size="12" font-weight="bold" text-anchor="middle" letter-spacing="1" data-baked="cta">PASSWORD: <tspan font-weight="300">coffeeandwifi</tspan></text>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // W-6. Wireless Access (bracket frame, 450×600)
  {
    id: 'wifi-access-frame',
    name: 'Wireless Access',
    category: 'wifi',
    hasBakedText: true,
    qrViewBox: { x: 135, y: 210, width: 180, height: 180 },
    textViewBox: { x: 50, y: 80, width: 350, height: 60 },
    svgTemplate: `<svg width="450" height="600" viewBox="0 0 450 600" fill="none" xmlns="http://www.w3.org/2000/svg">
<style>.frame-color{fill:#111111;}.background-color{fill:#FFFFFF;}.text-color{fill:#111111;}</style>
<rect width="450" height="600" fill="#FFFFFF" class="background-color"/>
<path d="M90 220V150H360V220" stroke="#111111" stroke-width="2"/>
<path d="M90 380V450H360V380" stroke="#111111" stroke-width="2"/>
<text x="225" y="110" fill="#111111" font-family="Arial, sans-serif" font-size="12" font-weight="900" text-anchor="middle" letter-spacing="6" data-baked="cta">WIRELESS ACCESS</text>
<rect x="135" y="210" width="180" height="180" fill="#FFFFFF" class="background-color" stroke="#EAEAEA" stroke-width="1"/>
<text x="225" y="495" fill="#111111" font-family="Georgia, serif" font-size="20" font-style="italic" text-anchor="middle" data-baked="cta">Network details on back</text>
<text x="225" y="525" fill="#888888" font-family="Arial, sans-serif" font-size="11" text-anchor="middle" letter-spacing="2" data-baked="cta">SSID: Lounge5G  /  KEY: fastconnection</text>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // W-7. WiFi On The House (house illustration, 450×570)
  {
    id: 'wifi-house-frame',
    name: 'WiFi On The House',
    category: 'wifi',
    hasBakedText: true,
    qrViewBox: { x: 165, y: 200, width: 120, height: 120 },
    textViewBox: { x: 50, y: 350, width: 350, height: 60 },
    svgTemplate: `<svg width="450" height="570" viewBox="0 0 450 570" fill="none" xmlns="http://www.w3.org/2000/svg">
<style>.frame-color{fill:#D3B899;}.background-color{fill:#FAF9F6;}.text-color{fill:#000000;}</style>
<rect x="5" y="5" width="440" height="560" rx="4" fill="#FFFFFF" stroke="#D3B899" stroke-width="10"/>
<rect x="15" y="15" width="420" height="540" fill="none" stroke="#BA9E7E" stroke-width="1.5"/>
<rect x="16" y="16" width="418" height="538" fill="#FAF9F6" class="background-color"/>
<path d="M125 186L225 102L325 186" stroke="#000000" stroke-width="5.5" stroke-linecap="square" stroke-linejoin="miter"/>
<line x1="146" y1="194" x2="146" y2="340" stroke="#000000" stroke-width="4.5" stroke-linecap="square"/>
<line x1="304" y1="194" x2="304" y2="340" stroke="#000000" stroke-width="4.5" stroke-linecap="square"/>
<circle cx="225" cy="143" r="3.5" fill="#000000"/>
<path d="M213 134C220 128 230 128 237 134" stroke="#000000" stroke-width="3.5" stroke-linecap="round"/>
<path d="M203 124C215 114 235 114 247 124" stroke="#000000" stroke-width="3.5" stroke-linecap="round"/>
<text x="225" y="180" fill="#000000" font-family="'Arial Black', 'Impact', sans-serif" font-size="44" font-weight="900" text-anchor="middle" letter-spacing="-1" data-baked="cta">WiFi</text>
<rect x="165" y="200" width="120" height="120" fill="none" stroke="#000000" stroke-width="1" stroke-opacity="0.1" stroke-dasharray="4 4"/>
<text x="225" y="388" fill="#000000" font-family="'Caveat', 'Brush Script MT', 'Playfair Display', cursive, serif" font-size="34" font-style="italic" text-anchor="middle" letter-spacing="0.5" data-baked="cta">is on the house</text>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── Social Media: 10 brand frames (user-provided SVGs) ──────────────────────
  // Each frame preserves the brand's official color + vector logo/wordmark.
  // Brand colors use inline fill (not .frame-color class) so the color picker
  // cannot recolor them — brand identity stays fixed. hasBakedText: false so
  // the brand wordmark always shows; optional custom CTA can be typed and
  // renders in a slim strip below the QR code inside the white card.

  // SM-1. Facebook (brand frame, 400×400)
  {
    id: 'social-facebook-frame',
    name: 'Facebook',
    category: 'social',
    qrViewBox: { x: 125, y: 150, width: 150, height: 150 },
    textViewBox: { x: 82, y: 304, width: 236, height: 22 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg width="400" height="400" viewBox="0 0 400 400" fill="none" xmlns="http://www.w3.org/2000/svg">
<style>.frame-color{fill:#1877F2;}.background-color{fill:#FFFFFF;}.text-color{fill:#FFFFFF;}</style>
<rect width="400" height="400" rx="20" fill="#FFFFFF" stroke="#EAEAEA" stroke-width="2"/>
<rect x="70" y="60" width="260" height="280" rx="14" fill="#1877F2"/>
<rect x="82" y="145" width="236" height="183" rx="10" fill="#FFFFFF"/>
<g transform="translate(100, 85) scale(0.32)">
<path d="M57.9 0C25.9 0 0 25.9 0 57.9c0 28.9 21.1 52.8 48.9 57.1V74.6H34.3V57.9h14.6V45.1c0-14.4 8.6-22.4 21.7-22.4 6.3 0 12.8 1.1 12.8 1.1v14.1h-7.2c-7.1 0-9.4 4.4-9.4 9v10.9h15.9l-2.5 16.7H66.8v40.4c27.7-4.3 48.9-28.2 48.9-57.1C115.7 25.9 89.8 0 57.9 0z" fill="#FFFFFF"/>
<text x="130" y="85" fill="#FFFFFF" font-family="'Helvetica Neue', Arial, sans-serif" font-size="76" font-weight="bold">facebook</text>
</g>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // SM-2. Instagram (gradient brand frame, 400×400)
  {
    id: 'social-instagram-frame',
    name: 'Instagram',
    category: 'social',
    qrViewBox: { x: 125, y: 150, width: 150, height: 150 },
    textViewBox: { x: 82, y: 304, width: 236, height: 22 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg width="400" height="400" viewBox="0 0 400 400" fill="none" xmlns="http://www.w3.org/2000/svg">
<defs>
<linearGradient id="instaGrad" x1="0%" y1="100%" x2="100%" y2="0%">
<stop offset="0%" stop-color="#FED373"/>
<stop offset="25%" stop-color="#F15245"/>
<stop offset="50%" stop-color="#D92E7F"/>
<stop offset="100%" stop-color="#9B36B7"/>
</linearGradient>
</defs>
<style>.frame-color{fill:#D92E7F;}.background-color{fill:#FFFFFF;}.text-color{fill:#FFFFFF;}</style>
<rect width="400" height="400" rx="20" fill="#FFFFFF" stroke="#EAEAEA" stroke-width="2"/>
<rect x="70" y="60" width="260" height="280" rx="14" fill="url(#instaGrad)"/>
<rect x="82" y="145" width="236" height="183" rx="10" fill="#FFFFFF"/>
<g transform="translate(100, 88) scale(0.35)">
<path d="M24 0H76C89.2548 0 100 10.7452 100 24V76C100 89.2548 89.2548 100 76 100H24C10.7452 100 0 89.2548 0 76V24C0 10.7452 10.7452 0 24 0ZM50 25C36.215 25 25 36.215 25 50C25 63.785 36.215 75 50 75C63.785 75 75 63.785 75 50C75 36.215 63.785 25 50 25ZM50 34C58.823 34 66 41.177 66 50C66 58.823 58.823 66 50 66C41.177 66 34 58.823 34 50C34 41.177 41.177 34 50 34ZM77 17C73.686 17 71 19.686 71 23C71 26.314 73.686 29 77 29C80.314 29 83 26.314 83 23C83 19.686 80.314 17 77 17Z" fill="#FFFFFF"/>
<text x="120" y="78" fill="#FFFFFF" font-family="'Billabong', 'Segoe Script', cursive" font-size="78">Instagram</text>
</g>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // SM-3. X / Twitter (black brand frame with X logo, 400×400)
  {
    id: 'social-x-frame',
    name: 'X (Twitter)',
    category: 'social',
    qrViewBox: { x: 125, y: 150, width: 150, height: 150 },
    textViewBox: { x: 82, y: 304, width: 236, height: 22 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg width="400" height="400" viewBox="0 0 400 400" fill="none" xmlns="http://www.w3.org/2000/svg">
<style>.frame-color{fill:#000000;}.background-color{fill:#FFFFFF;}.text-color{fill:#FFFFFF;}</style>
<rect width="400" height="400" rx="20" fill="#FFFFFF" stroke="#EAEAEA" stroke-width="2"/>
<rect x="70" y="60" width="260" height="280" rx="14" fill="#000000"/>
<rect x="82" y="145" width="236" height="183" rx="10" fill="#FFFFFF"/>
<path d="M165 85L188.3 116.1L165 141H170.2L190.7 119.2L207.2 141H225L200.5 108.3L222.3 85H217.1L198 105.3L182.8 85H165ZM172.6 88.8H180.8L217.4 137.2H209.2L172.6 88.8Z" fill="#FFFFFF"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // SM-4. LinkedIn (blue brand frame, 400×400)
  {
    id: 'social-linkedin-frame',
    name: 'LinkedIn',
    category: 'social',
    qrViewBox: { x: 125, y: 150, width: 150, height: 150 },
    textViewBox: { x: 82, y: 304, width: 236, height: 22 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg width="400" height="400" viewBox="0 0 400 400" fill="none" xmlns="http://www.w3.org/2000/svg">
<style>.frame-color{fill:#0A66C2;}.background-color{fill:#FFFFFF;}.text-color{fill:#FFFFFF;}</style>
<rect width="400" height="400" rx="20" fill="#FFFFFF" stroke="#EAEAEA" stroke-width="2"/>
<rect x="70" y="60" width="260" height="280" rx="14" fill="#0A66C2"/>
<rect x="82" y="145" width="236" height="183" rx="10" fill="#FFFFFF"/>
<g transform="translate(100, 85) scale(0.35)">
<text x="0" y="80" fill="#FFFFFF" font-family="'Helvetica Neue', Arial, sans-serif" font-size="78" font-weight="bold" letter-spacing="-2">Linked</text>
<rect x="250" y="6" width="86" height="86" rx="12" fill="#FFFFFF"/>
<text x="264" y="76" fill="#0A66C2" font-family="'Helvetica Neue', Arial, sans-serif" font-size="76" font-weight="bold">in</text>
</g>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // SM-5. TikTok (black brand frame, 400×400)
  {
    id: 'social-tiktok-frame',
    name: 'TikTok',
    category: 'social',
    qrViewBox: { x: 125, y: 150, width: 150, height: 150 },
    textViewBox: { x: 82, y: 304, width: 236, height: 22 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg width="400" height="400" viewBox="0 0 400 400" fill="none" xmlns="http://www.w3.org/2000/svg">
<style>.frame-color{fill:#010101;}.background-color{fill:#FFFFFF;}.text-color{fill:#FFFFFF;}</style>
<rect width="400" height="400" rx="20" fill="#FFFFFF" stroke="#EAEAEA" stroke-width="2"/>
<rect x="70" y="60" width="260" height="280" rx="14" fill="#010101"/>
<rect x="82" y="145" width="236" height="183" rx="10" fill="#FFFFFF"/>
<g transform="translate(125, 82) scale(0.38)">
<path d="M49.03 0v68.32c0 10.12-8.2 18.32-18.32 18.32s-18.32-8.2-18.32-18.32 8.2-18.32 18.32-18.32c2.19 0 4.27.39 6.2 1.09V31.62c-2.02-.34-4.09-.53-6.2-.53C13.72 31.09 0 44.81 0 61.82S13.72 92.55 30.71 92.55s30.71-13.72 30.71-30.71V26.4c5.07 3.65 11.27 5.82 17.98 5.82v-19.4c-8.64 0-15.93-5.28-19.01-12.82H49.03z" fill="#FFFFFF"/>
<text x="95" y="68" fill="#FFFFFF" font-family="'Helvetica Neue', Arial, sans-serif" font-size="64" font-weight="bold">TikTok</text>
</g>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // SM-6. Pinterest (red brand frame, 400×400)
  {
    id: 'social-pinterest-frame',
    name: 'Pinterest',
    category: 'social',
    qrViewBox: { x: 125, y: 150, width: 150, height: 150 },
    textViewBox: { x: 82, y: 304, width: 236, height: 22 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg width="400" height="400" viewBox="0 0 400 400" fill="none" xmlns="http://www.w3.org/2000/svg">
<style>.frame-color{fill:#BD081C;}.background-color{fill:#FFFFFF;}.text-color{fill:#FFFFFF;}</style>
<rect width="400" height="400" rx="20" fill="#FFFFFF" stroke="#EAEAEA" stroke-width="2"/>
<rect x="70" y="60" width="260" height="280" rx="14" fill="#BD081C"/>
<rect x="82" y="145" width="236" height="183" rx="10" fill="#FFFFFF"/>
<g transform="translate(110, 85) scale(0.4)">
<path d="M26.7 0C11.9 0 0 11.9 0 26.7c0 11.3 7 21 17.1 24.9-.2-2.1-.5-5.3.1-7.6l4.4-18.5s-1.1-2.2-1.1-5.5c0-5.1 3-9 6.7-9 3.2 0 4.7 2.4 4.7 5.3 0 3.2-2 8-3.1 12.5-.9 3.7 1.8 6.8 5.5 6.8 6.6 0 11.7-7 11.7-17.1 0-8.9-6.4-15.2-15.6-15.2-10.7 0-16.9 8-16.9 16.3 0 3.2 1.2 6.7 2.8 8.6.3.4.4.7.2 1.3l-1 4.2c-.2.7-.6.9-1.3.6-4.9-2.3-8-9.4-8-15.2C10 11.9 22.3 1.8 38.6 1.8c13.1 0 23.3 9.3 23.3 21.8 0 13-8.2 23.5-19.6 23.5-3.8 0-7.4-2-8.6-4.3l-2.3 8.9c-.8 3.2-3.1 7.2-4.6 9.7 3.5 1.1 7.2 1.7 11.1 1.7 14.8 0 26.7-11.9 26.7-26.7C64.7 11.9 52.8 0 26.7 0z" fill="#FFFFFF"/>
<text x="75" y="48" fill="#FFFFFF" font-family="'Helvetica Neue', Arial, sans-serif" font-size="46" font-weight="bold">Pinterest</text>
</g>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // SM-7. Spotify (green brand frame, 400×400)
  {
    id: 'social-spotify-frame',
    name: 'Spotify',
    category: 'social',
    qrViewBox: { x: 125, y: 150, width: 150, height: 150 },
    textViewBox: { x: 82, y: 304, width: 236, height: 22 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg width="400" height="400" viewBox="0 0 400 400" fill="none" xmlns="http://www.w3.org/2000/svg">
<style>.frame-color{fill:#1DB954;}.background-color{fill:#FFFFFF;}.text-color{fill:#FFFFFF;}</style>
<rect width="400" height="400" rx="20" fill="#FFFFFF" stroke="#EAEAEA" stroke-width="2"/>
<rect x="70" y="60" width="260" height="280" rx="14" fill="#1DB954"/>
<rect x="82" y="145" width="236" height="183" rx="10" fill="#FFFFFF"/>
<g transform="translate(105, 85) scale(0.42)">
<path d="M41.7 0C18.7 0 0 18.7 0 41.7 0 64.7 18.7 83.3 41.7 83.3c23 0 41.7-18.7 41.7-41.7C83.3 18.7 64.7 0 41.7 0zm19.1 60.1c-.8 1.2-2.3 1.6-3.5.8-9.6-5.9-21.7-7.2-35.9-4-1.4.3-2.8-.6-3.1-2-.3-1.4.6-2.8 2-3.1 15.6-3.6 29-2.1 39.7 4.5 1.2.7 1.6 2.3.8 3.8zm5.1-11.3c-1 1.5-3 2-4.5 1-11-6.8-27.7-8.7-40.7-4.8-1.7.5-3.5-.5-4-2.2-.5-1.7.5-3.5 2.2-4 14.8-4.5 33.2-2.4 45.6 5.2 1.5.9 2 2.9 1.4 4.8z" fill="#FFFFFF"/>
<text x="96" y="62" fill="#FFFFFF" font-family="'Helvetica Neue', Arial, sans-serif" font-size="54" font-weight="bold" letter-spacing="-1">Spotify</text>
</g>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // SM-8. Medium (black brand frame, 400×400)
  {
    id: 'social-medium-frame',
    name: 'Medium',
    category: 'social',
    qrViewBox: { x: 125, y: 150, width: 150, height: 150 },
    textViewBox: { x: 82, y: 304, width: 236, height: 22 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg width="400" height="400" viewBox="0 0 400 400" fill="none" xmlns="http://www.w3.org/2000/svg">
<style>.frame-color{fill:#000000;}.background-color{fill:#FFFFFF;}.text-color{fill:#FFFFFF;}</style>
<rect width="400" height="400" rx="20" fill="#FFFFFF" stroke="#EAEAEA" stroke-width="2"/>
<rect x="70" y="60" width="260" height="280" rx="14" fill="#000000"/>
<rect x="82" y="145" width="236" height="183" rx="10" fill="#FFFFFF"/>
<text x="200" y="115" fill="#FFFFFF" font-family="'Times New Roman', Georgia, serif" font-size="44" font-weight="bold" text-anchor="middle" letter-spacing="-1">Medium</text>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // SM-9. YouTube (red brand frame, 400×400)
  {
    id: 'social-youtube-frame',
    name: 'YouTube',
    category: 'social',
    qrViewBox: { x: 135, y: 150, width: 130, height: 130 },
    textViewBox: { x: 105, y: 282, width: 190, height: 28 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg width="400" height="400" viewBox="0 0 400 400" fill="none" xmlns="http://www.w3.org/2000/svg">
<style>.frame-color{fill:#FF0000;}.background-color{fill:#FFFFFF;}.text-color{fill:#FFFFFF;}</style>
<rect x="10" y="10" width="380" height="380" rx="16" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="1"/>
<rect x="90" y="70" width="220" height="260" rx="12" fill="#FF0000"/>
<g transform="translate(108, 86)">
<g transform="translate(0, 0) scale(0.55)">
<path d="M30.8,53.06a146.19,146.19,0,0,1-15.94-.83A13,13,0,0,1,3.39,40.62a83.16,83.16,0,0,1,.12-17.28A13.07,13.07,0,0,1,15.23,11.91a160.72,160.72,0,0,1,33.6,0A13.07,13.07,0,0,1,60.6,23.64a82.79,82.79,0,0,1-.07,16.95A12.85,12.85,0,0,1,49,52.24h0C42.42,52.79,36.41,53.06,30.8,53.06Zm1.29-40a164.28,164.28,0,0,0-16.65.85A11.06,11.06,0,0,0,5.5,23.56a81.11,81.11,0,0,0-.12,16.87,11,11,0,0,0,9.69,9.82,175.5,175.5,0,0,0,33.79,0h0a10.85,10.85,0,0,0,9.67-9.87,80.8,80.8,0,0,0,.07-16.54,11.09,11.09,0,0,0-10-9.91A153,153,0,0,0,32.09,13Z" fill="#FFFFFF"/>
<path d="M26,41.5a1,1,0,0,1-1-1v-17a1,1,0,0,1,1.54-.84l14,9a1,1,0,0,1,0,1.71l-14,8A1,1,0,0,1,26,41.5Zm1-16.17V38.78l11.07-6.33Z" fill="#FFFFFF"/>
</g>
<text x="42" y="24" fill="#FFFFFF" font-family="'Arial Black', 'Impact', sans-serif" font-size="21" font-weight="900" letter-spacing="-1">YouTube</text>
</g>
<rect x="105" y="138" width="190" height="174" rx="6" fill="#FFFFFF"/>
<rect x="117" y="150" width="166" height="150" rx="4" fill="none" stroke="#F1F5F9" stroke-width="2" stroke-dasharray="4 4"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // SM-10. Reddit (orange brand frame, 400×400)
  {
    id: 'social-reddit-frame',
    name: 'Reddit',
    category: 'social',
    qrViewBox: { x: 135, y: 150, width: 130, height: 130 },
    textViewBox: { x: 105, y: 282, width: 190, height: 28 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg width="400" height="400" viewBox="0 0 400 400" fill="none" xmlns="http://www.w3.org/2000/svg">
<style>.frame-color{fill:#FF4500;}.background-color{fill:#FFFFFF;}.text-color{fill:#FFFFFF;}</style>
<rect x="10" y="10" width="380" height="380" rx="16" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="1"/>
<rect x="90" y="70" width="220" height="260" rx="12" fill="#FF4500"/>
<g transform="translate(112, 86)">
<g transform="translate(0, 0) scale(1.05)">
<path d="M16 2C8.27812 2 2 8.27812 2 16C2 23.7219 8.27812 30 16 30C23.7219 30 30 23.7219 30 16C30 8.27812 23.7219 2 16 2Z" fill="#FC471E"/>
<path fill-rule="evenodd" clip-rule="evenodd" d="M20.0193 8.90951C20.0066 8.98984 20 9.07226 20 9.15626C20 10.0043 20.6716 10.6918 21.5 10.6918C22.3284 10.6918 23 10.0043 23 9.15626C23 8.30819 22.3284 7.6207 21.5 7.6207C21.1309 7.6207 20.7929 7.7572 20.5315 7.98359L16.6362 7L15.2283 12.7651C13.3554 12.8913 11.671 13.4719 10.4003 14.3485C10.0395 13.9863 9.54524 13.7629 9 13.7629C7.89543 13.7629 7 14.6796 7 15.8103C7 16.5973 7.43366 17.2805 8.06967 17.6232C8.02372 17.8674 8 18.1166 8 18.3696C8 21.4792 11.5817 24 16 24C20.4183 24 24 21.4792 24 18.3696C24 18.1166 23.9763 17.8674 23.9303 17.6232C24.5663 17.2805 25 16.5973 25 15.8103C25 14.6796 24.1046 13.7629 23 13.7629C22.4548 13.7629 21.9605 13.9863 21.5997 14.3485C20.2153 13.3935 18.3399 12.7897 16.2647 12.7423L17.3638 8.24143L20.0193 8.90951ZM12.5 18.8815C13.3284 18.8815 14 18.194 14 17.3459C14 16.4978 13.3284 15.8103 12.5 15.8103C11.6716 15.8103 11 16.4978 11 17.3459C11 18.194 11.6716 18.8815 12.5 18.8815ZM19.5 18.8815C20.3284 18.8815 21 18.194 21 17.3459C21 16.4978 20.3284 15.8103 19.5 15.8103C18.6716 15.8103 18 16.4978 18 17.3459C18 18.194 18.6716 18.8815 19.5 18.8815ZM12.7773 20.503C12.5476 20.3462 12.2372 20.4097 12.084 20.6449C11.9308 20.8802 11.9929 21.198 12.2226 21.3548C13.3107 22.0973 14.6554 22.4686 16 22.4686C17.3446 22.4686 18.6893 22.0973 19.7773 21.3548C20.0071 21.198 20.0692 20.8802 19.916 20.6449C19.7628 20.4097 19.4524 20.3462 19.2226 20.503C18.3025 21.1309 17.1513 21.4449 16 21.4449C15.3173 21.4449 14.6345 21.3345 14 21.1137C13.5646 20.9621 13.1518 20.7585 12.7773 20.503Z" fill="white"/>
</g>
<text x="42" y="24" fill="#FFFFFF" font-family="'Arial Black', 'Impact', sans-serif" font-size="21" font-weight="900" letter-spacing="-0.5">reddit</text>
</g>
<rect x="105" y="138" width="190" height="174" rx="6" fill="#FFFFFF"/>
<rect x="117" y="150" width="166" height="150" rx="4" fill="none" stroke="#F1F5F9" stroke-width="2" stroke-dasharray="4 4"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── Payment: 3 brand frames (user-provided SVGs) ────────────────────────────
  // Each frame preserves the brand's official color + vector logo/wordmark.
  // Brand colors use inline fill (not .frame-color class) so the color picker
  // cannot recolor them — brand identity stays fixed. hasBakedText: false so
  // the brand wordmark always shows; optional custom CTA can be typed and
  // renders in a slim strip below the QR code inside the white card.

  // PM-1. PayPal (corporate blue brand frame, 400×400)
  {
    id: 'payment-paypal-frame',
    name: 'PayPal',
    category: 'payment',
    qrViewBox: { x: 135, y: 150, width: 130, height: 130 },
    textViewBox: { x: 105, y: 282, width: 190, height: 28 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg width="400" height="400" viewBox="0 0 400 400" fill="none" xmlns="http://www.w3.org/2000/svg">
<style>.frame-color{fill:#003087;}.background-color{fill:#FFFFFF;}.text-color{fill:#FFFFFF;}</style>
<rect x="10" y="10" width="380" height="380" rx="16" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="1"/>
<rect x="90" y="70" width="220" height="260" rx="12" fill="#003087"/>
<g transform="translate(108, 86)">
<g transform="translate(0, 3) scale(0.042, 0.042)">
<path fill="#FFFFFF" d="M168.379,169.853c-8.399-5.774-19.359-8.668-32.88-8.668H83.153c-4.145,0-6.435,2.073-6.87,6.215 L55.018,300.883c-0.221,1.311,0.107,2.51,0.981,3.6c0.869,1.092,1.962,1.635,3.271,1.635h24.864c4.361,0,6.758-2.068,7.198-6.215 l5.888-35.986c0.215-1.744,0.982-3.162,2.291-4.254c1.308-1.09,2.944-1.803,4.907-2.13c1.963-0.324,3.814-0.487,5.562-0.487 c1.743,0,3.814,0.11,6.217,0.327c2.397,0.218,3.925,0.324,4.58,0.324c18.756,0,33.478-5.285,44.167-15.866 c10.684-10.577,16.032-25.243,16.032-44.004C180.976,184.96,176.774,175.636,168.379,169.853z M141.389,209.933 c-1.094,7.635-3.926,12.649-8.506,15.049c-4.581,2.403-11.124,3.598-19.629,3.598l-10.797,0.327l5.563-35.007 c0.434-2.397,1.851-3.597,4.252-3.597h6.218c8.72,0,15.049,1.257,18.975,3.761C141.389,196.574,142.698,201.865,141.389,209.933z"/>
<path fill="#009CDE" d="M720.794,161.185h-24.208c-2.405,0-3.821,1.2-4.253,3.6l-21.267,136.099l-0.328,0.654 c0,1.096,0.437,2.127,1.311,3.109c0.868,0.98,1.963,1.471,3.27,1.471h21.595c4.138,0,6.429-2.068,6.871-6.215l21.265-133.813 v-0.325C725.049,162.712,723.627,161.185,720.794,161.185z"/>
<path fill="#FFFFFF" d="M428.31,213.856c0-1.088-0.439-2.126-1.306-3.106c-0.875-0.981-1.858-1.474-2.945-1.474h-25.192 c-2.404,0-4.366,1.096-5.889,3.271l-34.679,51.04l-14.395-49.075c-1.095-3.487-3.492-5.236-7.197-5.236h-24.541 c-1.093,0-2.074,0.492-2.941,1.474c-0.875,0.98-1.309,2.019-1.309,3.106c0,0.44,2.127,6.871,6.379,19.303 c4.252,12.435,8.832,25.849,13.74,40.245c4.908,14.393,7.469,22.031,7.688,22.898c-17.886,24.43-26.826,37.517-26.826,39.259 c0,2.838,1.416,4.254,4.253,4.254h25.192c2.398,0,4.36-1.088,5.889-3.27l83.427-120.399 C428.092,215.713,428.31,214.953,428.31,213.856z"/>
<path fill="#009CDE" d="M662.887,209.276h-24.866c-3.055,0-4.904,3.6-5.558,10.798c-5.677-8.721-16.031-13.088-31.083-13.088 c-15.704,0-29.066,5.89-40.077,17.668c-11.016,11.778-16.521,25.631-16.521,41.551c0,12.871,3.761,23.121,11.285,30.752 c7.525,7.639,17.612,11.451,30.266,11.451c6.323,0,12.757-1.311,19.3-3.926c6.544-2.617,11.665-6.105,15.379-10.469 c0,0.219-0.222,1.199-0.655,2.943c-0.44,1.748-0.655,3.059-0.655,3.926c0,3.494,1.414,5.234,4.254,5.234h22.576 c4.138,0,6.541-2.068,7.194-6.215l13.415-85.39c0.215-1.309-0.112-2.507-0.982-3.599 C665.284,209.823,664.196,209.276,662.887,209.276z M620.193,273.729c-5.562,5.453-12.268,8.178-20.12,8.178 c-6.328,0-11.449-1.742-15.377-5.234c-3.927-3.484-5.89-8.283-5.89-14.395c0-8.065,2.726-14.886,8.18-20.447 c5.447-5.562,12.214-8.343,20.285-8.343c6.101,0,11.173,1.8,15.212,5.397c4.032,3.6,6.054,8.563,6.054,14.889 C628.536,261.625,625.754,268.279,620.193,273.729z"/>
<path fill="#FFFFFF" d="M291.231,209.276h-24.865c-3.058,0-4.908,3.6-5.563,10.798c-5.889-8.721-16.25-13.088-31.081-13.088 c-15.704,0-29.065,5.89-40.078,17.668c-11.016,11.778-16.521,25.631-16.521,41.551c0,12.871,3.763,23.121,11.288,30.752 c7.525,7.639,17.61,11.451,30.262,11.451c6.104,0,12.433-1.311,18.975-3.926c6.543-2.617,11.778-6.105,15.704-10.469 c-0.875,2.617-1.309,4.908-1.309,6.869c0,3.494,1.417,5.234,4.253,5.234h22.574c4.141,0,6.543-2.068,7.198-6.215l13.413-85.39 c0.215-1.309-0.111-2.507-0.981-3.599C293.627,209.823,292.537,209.276,291.231,209.276z M248.535,273.891 c-5.563,5.35-12.382,8.016-20.447,8.016c-6.329,0-11.4-1.742-15.214-5.234c-3.819-3.484-5.726-8.283-5.726-14.395 c0-8.065,2.725-14.886,8.18-20.447c5.449-5.562,12.211-8.343,20.284-8.343c6.104,0,11.175,1.8,15.214,5.397 c4.032,3.6,6.052,8.563,6.052,14.889C256.878,261.844,254.097,268.553,248.535,273.891z"/>
<path fill="#009CDE" d="M540.036,169.853c-8.398-5.774-19.356-8.668-32.879-8.668h-52.019c-4.365,0-6.765,2.073-7.198,6.215 l-21.265,133.483c-0.221,1.311,0.106,2.51,0.981,3.6c0.866,1.092,1.962,1.635,3.271,1.635h26.826c2.617,0,4.361-1.416,5.235-4.252 l5.89-37.949c0.216-1.744,0.98-3.162,2.29-4.254c1.309-1.09,2.943-1.803,4.908-2.13c1.962-0.324,3.813-0.487,5.562-0.487 c1.743,0,3.814,0.11,6.214,0.327c2.399,0.218,3.93,0.324,4.58,0.324c18.759,0,33.479-5.285,44.168-15.866 c10.687-10.577,16.031-25.243,16.031-44.004C552.632,184.96,548.431,175.636,540.036,169.853z M506.502,223.673 c-4.799,3.271-11.997,4.906-21.592,4.906l-10.47,0.327l5.563-35.007c0.432-2.397,1.849-3.597,4.252-3.597h5.887 c4.797,0,8.614,0.218,11.454,0.653c2.831,0.439,5.561,1.799,8.178,4.089c2.619,2.29,3.926,5.618,3.926,9.979 C513.7,214.185,511.298,220.399,506.502,223.673z"/>
</g>
<text x="36" y="22" fill="#FFFFFF" font-family="'Arial Black', 'Impact', sans-serif" font-size="20" font-weight="900" letter-spacing="-0.5">PayPal</text>
</g>
<rect x="105" y="138" width="190" height="174" rx="6" fill="#FFFFFF"/>
<rect x="117" y="150" width="166" height="150" rx="4" fill="none" stroke="#F1F5F9" stroke-width="2" stroke-dasharray="4 4"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // PM-2. Bank Transfer (dark slate brand frame, 400×400)
  {
    id: 'payment-bank-transfer-frame',
    name: 'Bank Transfer',
    category: 'payment',
    qrViewBox: { x: 135, y: 150, width: 130, height: 130 },
    textViewBox: { x: 105, y: 282, width: 190, height: 28 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg width="400" height="400" viewBox="0 0 400 400" fill="none" xmlns="http://www.w3.org/2000/svg">
<style>.frame-color{fill:#1A202C;}.background-color{fill:#FFFFFF;}.text-color{fill:#FFFFFF;}</style>
<rect x="10" y="10" width="380" height="380" rx="16" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="1"/>
<rect x="90" y="70" width="220" height="260" rx="12" fill="#1A202C"/>
<g transform="translate(102, 87)">
<g transform="translate(0, 1) scale(0.038)" fill="#FFFFFF">
<path d="M0 432h512V288H0v144zm16-128h480v112H16V304zM24 160h56v96H24v-96zm120 0h56v96h-56v-96zm120 0h56v96h-56v-96zm120 0h56v96h-56v-96zM0 128h512v16H0v-16zm256-112L0 112h512L256 16z"/>
</g>
<text x="28" y="17" fill="#FFFFFF" font-family="'Arial Black', 'Impact', sans-serif" font-size="15" font-weight="900" letter-spacing="0.5">BANK TRANSFER</text>
</g>
<rect x="105" y="138" width="190" height="174" rx="6" fill="#FFFFFF"/>
<rect x="117" y="150" width="166" height="150" rx="4" fill="none" stroke="#F1F5F9" stroke-width="2" stroke-dasharray="4 4"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // PM-3. Apple Pay (matte black brand frame, 400×400)
  {
    id: 'payment-apple-frame',
    name: 'Apple Pay',
    category: 'payment',
    qrViewBox: { x: 135, y: 150, width: 130, height: 130 },
    textViewBox: { x: 105, y: 282, width: 190, height: 28 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg width="400" height="400" viewBox="0 0 400 400" fill="none" xmlns="http://www.w3.org/2000/svg">
<style>.frame-color{fill:#111111;}.background-color{fill:#FFFFFF;}.text-color{fill:#FFFFFF;}</style>
<rect x="10" y="10" width="380" height="380" rx="16" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="1"/>
<rect x="90" y="70" width="220" height="260" rx="12" fill="#111111"/>
<g transform="translate(116, 85)">
<g transform="translate(0, 1) scale(1.65)">
<path d="M7.87456 2.93707C7.66756 2.93707 7.49956 2.77259 7.49956 2.56993C7.49956 1.1506 8.67554 0 10.1245 0C10.3323 0 10.4995 0.164476 10.4995 0.367133C10.4995 1.78647 9.32429 2.93707 7.87456 2.93707Z" fill="#FFFFFF"/>
<path d="M13.3498 10.6678C13.4946 10.7743 13.5418 10.9674 13.4601 11.126C12.1401 13.7121 11.0871 15 10.1249 15C9.67713 15 9.23689 14.8583 8.8079 14.5822C8.18316 14.1791 7.37692 14.1622 6.73493 14.5381C6.21518 14.8429 5.72019 15 5.24995 15C3.83472 15 1.5 10.7332 1.5 8.3916C1.5 5.89216 2.83873 3.986 4.87495 3.986C5.83269 3.986 6.65993 4.12405 7.35442 4.40454C7.64916 4.52349 7.98216 4.51468 8.2694 4.37957C8.8334 4.1145 9.57664 3.986 10.4999 3.986C11.6264 3.986 12.6081 4.53524 13.4248 5.60139C13.5486 5.76366 13.5156 5.99349 13.3498 6.11538C12.4386 6.78429 11.9999 7.53618 11.9999 8.3916C11.9999 9.24702 12.4386 9.99891 13.3498 10.6678Z" fill="#FFFFFF"/>
</g>
<text x="32" y="22" fill="#FFFFFF" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" font-size="20" font-weight="700" letter-spacing="-0.5">Apple</text>
</g>
<rect x="105" y="138" width="190" height="174" rx="6" fill="#FFFFFF"/>
<rect x="117" y="150" width="166" height="150" rx="4" fill="none" stroke="#F1F5F9" stroke-width="2" stroke-dasharray="4 4"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },
];

export function getFrameTemplateById(id: string): QRFrameTemplate | undefined {
  return QR_FRAME_TEMPLATES.find(t => t.id === id);
}

/**
 * Generate a properly-scaled SVG preview HTML string for a frame template.
 *
 * This fixes the "dots/dashed type preview" issue: the raw svgTemplate has a
 * viewBox but no explicit width/height, so when injected into a small preview
 * tile the SVG renders at its default intrinsic size (often clipping or
 * rendering far too small for dotted/dashed patterns to be visible).
 *
 * This helper:
 *  1. Strips the <?xml ...?> declaration (can break innerHTML parsing).
 *  2. Removes the QR and TEXT placeholder comments.
 *  3. Injects width="100%" height="100%" preserveAspectRatio="xMidYMid meet"
 *     into the <svg> tag so the artwork scales to fill any container while
 *     keeping its aspect ratio — making every frame (especially dotted/dashed
 *     ones) clearly visible at any tile size.
 */
export function framePreviewHtml(template: QRFrameTemplate): string {
  let svg = template.svgTemplate;
  // 1. Strip XML declaration
  svg = svg.replace(/<\?xml[^>]*\?>/g, '');
  // 2. Remove placeholder comments
  svg = svg.replace(/<!--\s*QR_PLACEHOLDER\s*-->/g, '').replace(/<!--\s*TEXT_PLACEHOLDER\s*-->/g, '');
  // 3. Inject sizing + preserveAspectRatio into the opening <svg ...> tag.
  //    If width/height already exist, replace them; otherwise add them.
  svg = svg.replace(/<svg\b([^>]*)>/, (match, attrs: string) => {
    let a = attrs;
    // Remove existing width / height / preserveAspectRatio attributes
    a = a.replace(/\s+width=(?:"[^"]*"|'[^']*')/gi, '');
    a = a.replace(/\s+height=(?:"[^"]*"|'[^']*')/gi, '');
    a = a.replace(/\s+preserveAspectRatio=(?:"[^"]*"|'[^']*')/gi, '');
    return `<svg${a} width="100%" height="100%" preserveAspectRatio="xMidYMid meet">`;
  });
  return svg.trim();
}
