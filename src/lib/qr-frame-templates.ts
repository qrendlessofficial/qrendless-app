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
  category?: 'modern' | 'themed' | 'professional' | 'premium';
}

// ─── Frame Font Catalog (25 latest fonts + 1 signature font) ──────────────────
// Each entry: key (display name) → CSS font-family stack.
// Google Fonts are loaded dynamically by CustomizeQRApp via a <link> tag.
export const FRAME_FONTS: { key: string; family: string; category: 'sans' | 'serif' | 'display' | 'script' | 'signature' }[] = [
  // ── Modern Sans-Serif (10) ──
  { key: 'Inter', family: "'Inter', system-ui, sans-serif", category: 'sans' },
  { key: 'Poppins', family: "'Poppins', sans-serif", category: 'sans' },
  { key: 'Montserrat', family: "'Montserrat', sans-serif", category: 'sans' },
  { key: 'Roboto', family: "'Roboto', system-ui, sans-serif", category: 'sans' },
  { key: 'Open Sans', family: "'Open Sans', sans-serif", category: 'sans' },
  { key: 'Lato', family: "'Lato', sans-serif", category: 'sans' },
  { key: 'Raleway', family: "'Raleway', sans-serif", category: 'sans' },
  { key: 'Nunito', family: "'Nunito', sans-serif", category: 'sans' },
  { key: 'Quicksand', family: "'Quicksand', sans-serif", category: 'sans' },
  { key: 'Archivo', family: "'Archivo', sans-serif", category: 'sans' },
  // ── Elegant Serif (5) ──
  { key: 'Playfair Display', family: "'Playfair Display', Georgia, serif", category: 'serif' },
  { key: 'Merriweather', family: "'Merriweather', Georgia, serif", category: 'serif' },
  { key: 'Lora', family: "'Lora', Georgia, serif", category: 'serif' },
  { key: 'Cormorant', family: "'Cormorant', Georgia, serif", category: 'serif' },
  { key: 'Source Serif', family: "'Source Serif 4', Georgia, serif", category: 'serif' },
  // ── Condensed / Display (4) ──
  { key: 'Oswald', family: "'Oswald', sans-serif", category: 'display' },
  { key: 'Bebas Neue', family: "'Bebas Neue', sans-serif", category: 'display' },
  { key: 'Barlow Condensed', family: "'Barlow Condensed', sans-serif", category: 'display' },
  { key: 'Righteous', family: "'Righteous', sans-serif", category: 'display' },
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
];

export function getFrameTemplateById(id: string): QRFrameTemplate | undefined {
  return QR_FRAME_TEMPLATES.find(t => t.id === id);
}
