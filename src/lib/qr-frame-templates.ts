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
];

export function getFrameTemplateById(id: string): QRFrameTemplate | undefined {
  return QR_FRAME_TEMPLATES.find(t => t.id === id);
}
