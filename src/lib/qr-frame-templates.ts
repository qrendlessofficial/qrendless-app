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
    qrViewBox: { x: 10.6, y: 17.9, width: 258, height: 258 },
    textViewBox: { x: 0, y: 280, width: 279.1, height: 66 },
    svgTemplate: `<svg version="1.1" id="bottom-frame" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" x="0px"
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

  // ─── 17. Bubble Frame ──────────────────────────────────────────────────────
  {
    id: 'bubble-frame',
    name: 'Speech Bubble',
    qrViewBox: { x: 10.5, y: 132.6, width: 258, height: 258 },
    textViewBox: { x: 0, y: 5, width: 279, height: 105 },
    svgTemplate: `<svg version="1.1" id="bubble-frame" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" x="0px"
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
    L152,46.5h0.1V21.2h5.4v35.6h-5.1l-16.1-25.3h-0.1v25.3h-5.4L130.8,21.2,L130.8,21.2z M177,21.2h5.1l10.2,23.2l10-23.2h5.1v35.6H202
    V34.6h-0.1l-7.4,17.1H190l-7.4-17.1h-0.1v22.2H177V21.2z M214.9,21.2h22.7v5.1h-17.3v10.2h14.8v4.8h-14.8v10.4h17.3v5.1h-22.7V21.2z
    "/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 18. Bottom Tooltip Frame ──────────────────────────────────────────────
  {
    id: 'bottom-tooltip-frame',
    name: 'Bottom Tooltip',
    qrViewBox: { x: 10.6, y: 17.9, width: 258, height: 258 },
    textViewBox: { x: 0, y: 318, width: 279, height: 80 },
    svgTemplate: `<svg version="1.1" id="bottom-tooltip-frame" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"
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
    c0.6,0.7,1.3,1.3,2.2,1.8s2,0.8,3.3,0.8c3,0,5.3-1.6,6.8-4.9C91.7,371.2,97.4,371.2,97.4,371.2z M119.4,373.2h-13.5l-2.7,8
    h-5.7l12.9-35.6h4.5l13,35.5h-5.7L119.4,373.2z M117.9,368.4l-5.2-15.6h-0.1l-5.2,15.6H117.9z M131.7,345.5h5.1l16.1,25.3h0.1v-25.3
    h5.4v35.6h-5.1l-16.1-25.3h-0.1v25.3h-5.4V345.5L131.7,345.5z M177.9,345.5h5.1l10.2,23.2l10-23.2h5.1v35.6h-5.4v-22.2h-0.1
    l-7.4,17.1h-4.5l-7.4-17.1h-0.1v22.2h-5.5L177.9,345.5,L177.9,345.5z M215.8,345.5h22.7v5.1h-17.3v10.2H236v4.8h-14.8V376h17.3v5.1
    h-22.7V345.5z"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 19. Video Frame ────────────────────────────────────────────────────────
  {
    id: 'video-frame',
    name: 'Video Play',
    qrViewBox: { x: 10.5, y: 10.5, width: 258, height: 258 },
    textViewBox: { x: 65, y: 296, width: 207, height: 60 },
    svgTemplate: `<svg version="1.1" id="video-frame" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" x="0px"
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

  // ─── 20. Letter Frame ────────────────────────────────────────────────────────
  {
    id: 'letter-frame',
    name: 'Envelope',
    qrViewBox: { x: 42, y: 22, width: 253, height: 238 },
    textViewBox: { x: 30, y: 370, width: 277, height: 65 },
    svgTemplate: `<svg version="1.1" id="letter-frame" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" x="0px"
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
<path id="CallToAction" class="text-color" d="M83.9,406.1c4.6-0.1,7-1.7,7-5c0-2.7-1.5-4.2-4.6-4.8c-1.4-0.2-3-0.4-4.7-0.7
    c-3.1-0.5-5.4-1.6-7-3.4s-2.5-4-2.5-6.6c0-3.1,1-5.6,3.1-7.5c2-1.9,4.8-2.8,8.5-2.9c4.4,0.1,8.3,1.3,11.5,3.7l-3,4.4
    c-2.7-1.8-5.6-2.7-8.8-2.7c-1.7,0-3,0.4-4.2,1.2c-1.2,0.9-1.8,2.1-1.8,3.9c0,1,0.4,2,1.2,2.8c0.8,0.8,2.1,1.4,3.8,1.8
    c1,0.2,2.3,0.4,4,0.6c3.3,0.5,5.8,1.7,7.4,3.6s2.4,4.1,2.4,6.6c-0.2,6.8-4.3,10.3-12.5,10.4c-5.3,0-9.8-1.6-13.6-4.9l3.5-4.1
    C76.6,405,79.9,406.1,83.9,406.1z M125.9,401.4c-0.8,3.3-2.3,5.8-4.5,7.6c-2.3,1.8-4.9,2.6-8,2.6c-2.8-0.1-5.1-0.7-7-2.1
    c-1.9-1.3-3.3-2.7-4.2-4.3c-0.3-0.5-0.5-1-0.7-1.5s-0.4-1.1-0.5-1.9c-0.2-1.4-0.4-4.2-0.4-8.3c0-4.1,0.1-6.9,0.4-8.3
    s0.7-2.5,1.2-3.4c0.9-1.6,2.2-3.1,4.2-4.4c1.9-1.3,4.2-2,7-2c3.4,0,6.2,1,8.4,3.1c2.2,2,3.5,4.5,4.1,7.5h-5.7
    c-0.4-1.4-1.2-2.7-2.4-3.7c-1.2-1-2.7-1.5-4.4-1.5c-1.3,0-2.4,0.3-3.3,0.8s-1.7,1.1-2.2,1.8c-0.7,0.8-1.2,1.8-1.4,3
    c-0.3,1.3-0.4,3.7-0.4,7.2s0.1,5.9,0.4,7.1c0.2,1.2,0.7,2.2,1.4,3c0.6,0.7,1.3,1.3,2.2,1.8s2,0.8,3.3,0.8c3,0,5.3-1.6,6.8-4.9
    L125.9,401.4L125.9,401.4z M148.1,403.4h-13.5l-2.7,8h-5.7l12.9-35.6h4.5l12.9,35.6h-5.7L148.1,403.4z M146.4,398.5l-5.2-15.6h-0.1
    l-5.2,15.6H146.4z M160.2,375.6h5.1l16.1,25.3h0.1v-25.3h5.4v35.6h-5.1l-16-25.2h-0.1v25.3h-5.4v-35.7H160.2z M206.4,375.6h5.1
    l10.2,23.2l10-23.2h5.1v35.6h-5.4V389h-0.1l-7.4,17.1h-4.5L212,389h-0.1v22.2h-5.4v-35.6H206.4z M244.4,375.6H267v5.1h-17.3V391
    h14.8v4.8h-14.8v10.4H267v5.1h-22.7L244.4,375.6,L244.4,375.6z"/>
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
    qrViewBox: { x: 132, y: 92, width: 258, height: 258 },
    textViewBox: { x: 132, y: 368, width: 265, height: 58 },
    svgTemplate: `<svg version="1.1" id="takeaway-frame-01" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" x="0px"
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
];

export function getFrameTemplateById(id: string): QRFrameTemplate | undefined {
  return QR_FRAME_TEMPLATES.find(t => t.id === id);
}
