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
  // ─── 1. Bottom Frame ────────────────────────────────────────────────────────
  {
    id: 'bottom-frame',
    name: 'Bottom Frame',
    qrViewBox: { x: 10.6, y: 17.9, width: 258, height: 258 },
    textViewBox: { x: 0, y: 285, width: 279.1, height: 60 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="bottom-frame" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" x="0px"
     y="0px" viewBox="0 0 279.1 346.6" style="enable-background:new 0 0 279.1 346.6;" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
</style>
<path id="FrameBody" class="frame-color" d="M13.7,346.6h251.7c7.6,0,13.7-6.2,13.7-13.7V13.7c0-7.6-6.2-13.7-13.7-13.7H13.8C6.2,0,0.1,6.2,0,13.7 v319.2C0,340.5,6.2,346.6,13.7,346.6z M10.6,17.9c0-4.1,3.3-7.4,7.4-7.4h243.2c4.1,0,7.4,3.3,7.4,7.4v243.3c0,4.1-3.3,7.4-7.4,7.4 H18c-4.1,0-7.4-3.3-7.4-7.4V17.9z"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 2. Bubble Frame ────────────────────────────────────────────────────────
  {
    id: 'bubble-frame',
    name: 'Bubble Frame',
    qrViewBox: { x: 10.6, y: 10.6, width: 258, height: 258 },
    textViewBox: { x: 0, y: 285, width: 279.1, height: 60 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="bubble-frame" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" x="0px"
     y="0px" viewBox="0 0 279.1 368" style="enable-background:new 0 0 279.1 368;" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
</style>
<path class="frame-color" d="M139.5,0C62.5,0,0,57.3,0,128c0,38.5,19.8,73,50.9,96.2L35.2,256l44.8-18.5 C98.9,247.7,118.4,253,139.5,253c77,0,139.5-55.8,139.5-124.6S216.5,0,139.5,0z M18,17.9h243.2c4.1,0,7.4,3.3,7.4,7.4v220.3 c0,4.1-3.3,7.4-7.4,7.4H18c-4.1,0-7.4-3.3-7.4-7.4V25.3C10.6,21.2,13.9,17.9,18,17.9z"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 3. Bottom Tooltip Frame ────────────────────────────────────────────────
  {
    id: 'bottom-tooltip-frame',
    name: 'Tooltip Frame',
    qrViewBox: { x: 10.6, y: 10.6, width: 258, height: 258 },
    textViewBox: { x: 0, y: 295, width: 279.1, height: 50 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="bottom-tooltip-frame" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" x="0px"
     y="0px" viewBox="0 0 279.1 372" style="enable-background:new 0 0 279.1 372;" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
</style>
<path class="frame-color" d="M13.7,279H0l279.1,0h-13.7c7.6,0,13.7-6.2,13.7-13.7V13.7c0-7.6-6.2-13.7-13.7-13.7H13.8 C6.2,0,0.1,6.2,0,13.7v251.6C0,272.9,6.2,279,13.7,279z M10.6,17.9c0-4.1,3.3-7.4,7.4-7.4h243.2c4.1,0,7.4,3.3,7.4,7.4v243.3 c0,4.1-3.3,7.4-7.4,7.4H18c-4.1,0-7.4-3.3-7.4-7.4V17.9z"/>
<polygon class="frame-color" points="125,279 139.5,305 154,279"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 4. Video Frame ─────────────────────────────────────────────────────────
  {
    id: 'video-frame',
    name: 'Video Frame',
    qrViewBox: { x: 10.6, y: 10.6, width: 258, height: 258 },
    textViewBox: { x: 0, y: 285, width: 279.1, height: 55 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="video-frame" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" x="0px"
     y="0px" viewBox="0 0 279.1 348" style="enable-background:new 0 0 279.1 348;" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
</style>
<path class="frame-color" d="M13.7,348h251.7c7.6,0,13.7-6.2,13.7-13.7V13.7c0-7.6-6.2-13.7-13.7-13.7H13.8C6.2,0,0.1,6.2,0,13.7 v320.6C0,341.9,6.2,348,13.7,348z M10.6,17.9c0-4.1,3.3-7.4,7.4-7.4h243.2c4.1,0,7.4,3.3,7.4,7.4v243.3c0,4.1-3.3,7.4-7.4,7.4 H18c-4.1,0-7.4-3.3-7.4-7.4V17.9z"/>
<circle class="frame-color" cx="139.5" cy="139.5" r="30"/>
<polygon class="background-color" points="130,122 130,157 158,139.5"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 5. Letter Frame ────────────────────────────────────────────────────────
  {
    id: 'letter-frame',
    name: 'Letter Frame',
    qrViewBox: { x: 10.6, y: 50, width: 258, height: 230 },
    textViewBox: { x: 0, y: 5, width: 279.1, height: 42 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="letter-frame" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" x="0px"
     y="0px" viewBox="0 0 279.1 340" style="enable-background:new 0 0 279.1 340;" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
</style>
<path class="frame-color" d="M13.7,340h251.7c7.6,0,13.7-6.2,13.7-13.7V13.7c0-7.6-6.2-13.7-13.7-13.7H13.8C6.2,0,0.1,6.2,0,13.7 v312.6C0,333.9,6.2,340,13.7,340z"/>
<path class="background-color" d="M18,8h243.2c4.1,0,7.4,3.3,7.4,7.4v308c0,4.1-3.3,7.4-7.4,7.4H18c-4.1,0-7.4-3.3-7.4-7.4V15.3 C10.6,11.2,13.9,8,18,8z"/>
<path class="frame-color" d="M0,0l139.5,90L279.1,0H0z"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 6. Takeaway Frame 01 ──────────────────────────────────────────────────
  {
    id: 'takeaway-frame-01',
    name: 'Takeaway',
    qrViewBox: { x: 20, y: 20, width: 239, height: 239 },
    textViewBox: { x: 0, y: 278, width: 279, height: 55 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="takeaway-frame-01" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" x="0px"
     y="0px" viewBox="0 0 279 342" style="enable-background:new 0 0 279 342;" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
</style>
<rect class="frame-color" x="0" y="0" width="279" height="342" rx="18" ry="18"/>
<rect class="background-color" x="14" y="14" width="251" height="253" rx="10" ry="10"/>
<rect class="frame-color" x="8" y="275" width="263" height="55" rx="10" ry="10"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 7. Basic Frame ─────────────────────────────────────────────────────────
  {
    id: 'basic-frame',
    name: 'Basic Frame',
    qrViewBox: { x: 15, y: 15, width: 249, height: 249 },
    textViewBox: { x: 0, y: 278, width: 279, height: 50 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="basic-frame" xmlns="http://www.w3.org/2000/svg" x="0px"
     y="0px" viewBox="0 0 279 335" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
</style>
<rect class="frame-color" x="0" y="0" width="279" height="280" rx="4" ry="4"/>
<rect class="background-color" x="8" y="8" width="263" height="264" rx="2" ry="2"/>
<rect class="frame-color" x="0" y="284" width="279" height="51" rx="4" ry="4"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 8. Top Banner Frame ────────────────────────────────────────────────────
  {
    id: 'top-banner',
    name: 'Top Banner',
    qrViewBox: { x: 10.6, y: 65, width: 258, height: 258 },
    textViewBox: { x: 0, y: 5, width: 279.1, height: 55 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="top-banner" xmlns="http://www.w3.org/2000/svg" x="0px"
     y="0px" viewBox="0 0 279.1 335" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
</style>
<rect class="frame-color" x="0" y="0" width="279.1" height="56" rx="6" ry="6"/>
<path class="frame-color" d="M10.6,65h257.9c4.1,0,7.4,3.3,7.4,7.4v255.2c0,4.1-3.3,7.4-7.4,7.4H10.6 c-4.1,0-7.4-3.3-7.4-7.4V72.4C3.2,68.3,6.5,65,10.6,65z"/>
<rect class="background-color" x="10.6" y="65" width="258" height="258" rx="0" ry="0"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 9. Script Frame ────────────────────────────────────────────────────────
  {
    id: 'script-frame',
    name: 'Script Frame',
    qrViewBox: { x: 15, y: 15, width: 249, height: 249 },
    textViewBox: { x: 0, y: 280, width: 279, height: 55 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="script-frame" xmlns="http://www.w3.org/2000/svg" x="0px"
     y="0px" viewBox="0 0 279 342" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
</style>
<path class="frame-color" d="M24,0h231c13.3,0,24,10.7,24,24v278c0,13.3-10.7,24-24,24H24c-13.3,0-24-10.7-24-24V24 C0,10.7,10.7,0,24,0z M15,15h249v249H15V15z"/>
<path class="frame-color" d="M0,280h279v38c0,13.3-10.7,24-24,24H24c-13.3,0-24-10.7-24-24V280z"/>
<line class="frame-color" x1="15" y1="268" x2="264" y2="268" stroke="#FFFFFF" stroke-width="3" stroke-dasharray="8,4"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 10. Arrow Frame ────────────────────────────────────────────────────────
  {
    id: 'arrow-frame',
    name: 'Arrow Frame',
    qrViewBox: { x: 10.6, y: 10.6, width: 258, height: 258 },
    textViewBox: { x: 0, y: 290, width: 279.1, height: 50 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="arrow-frame" xmlns="http://www.w3.org/2000/svg" x="0px"
     y="0px" viewBox="0 0 279.1 350" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
</style>
<path class="frame-color" d="M13.7,279h251.7c7.6,0,13.7-6.2,13.7-13.7V13.7c0-7.6-6.2-13.7-13.7-13.7H13.8C6.2,0,0.1,6.2,0,13.7 v251.6C0,272.9,6.2,279,13.7,279z"/>
<rect class="background-color" x="10.6" y="10.6" width="258" height="258" rx="2" ry="2"/>
<polygon class="frame-color" points="90,279 139.5,350 189,279"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 11. Shopping Bag Frame ─────────────────────────────────────────────────
  {
    id: 'shopping-bag',
    name: 'Shopping Bag',
    qrViewBox: { x: 15, y: 50, width: 249, height: 249 },
    textViewBox: { x: 0, y: 308, width: 279, height: 45 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="shopping-bag" xmlns="http://www.w3.org/2000/svg" x="0px"
     y="0px" viewBox="0 0 279 360" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
</style>
<path class="frame-color" d="M24,40h231c13.3,0,24,10.7,24,24v272c0,13.3-10.7,24-24,24H24c-13.3,0-24-10.7-24-24V64 C0,50.7,10.7,40,24,40z"/>
<rect class="background-color" x="15" y="50" width="249" height="249" rx="4" ry="4"/>
<path class="frame-color" d="M90,40V25c0-13.8,22.4-25,50-25s50,11.2,50,25v15" fill="none" stroke-width="8" stroke-linecap="round"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 12. Scratch Frame ──────────────────────────────────────────────────────
  {
    id: 'scratch-frame',
    name: 'Scratch Card',
    qrViewBox: { x: 12, y: 12, width: 255, height: 255 },
    textViewBox: { x: 0, y: 280, width: 279, height: 55 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="scratch-frame" xmlns="http://www.w3.org/2000/svg" x="0px"
     y="0px" viewBox="0 0 279 342" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
</style>
<rect class="frame-color" x="0" y="0" width="279" height="280" rx="12" ry="12"/>
<rect class="background-color" x="12" y="12" width="255" height="255" rx="6" ry="6"/>
<rect class="frame-color" x="0" y="280" width="279" height="62" rx="0" ry="12"/>
<!-- Decorative scratch lines -->
<line x1="12" y1="268" x2="267" y2="268" stroke="#666" stroke-width="1" stroke-dasharray="4,3"/>
<line x1="12" y1="264" x2="267" y2="264" stroke="#666" stroke-width="1" stroke-dasharray="2,5"/>
<line x1="12" y1="272" x2="267" y2="272" stroke="#666" stroke-width="1" stroke-dasharray="6,2"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 13. Gift Frame ─────────────────────────────────────────────────────────
  {
    id: 'gift-frame',
    name: 'Gift Box',
    qrViewBox: { x: 15, y: 55, width: 249, height: 222 },
    textViewBox: { x: 0, y: 288, width: 279, height: 50 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="gift-frame" xmlns="http://www.w3.org/2000/svg" x="0px"
     y="0px" viewBox="0 0 279 345" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
</style>
<!-- Box body -->
<rect class="frame-color" x="0" y="45" width="279" height="250" rx="6" ry="6"/>
<rect class="background-color" x="15" y="55" width="249" height="222" rx="2" ry="2"/>
<!-- Ribbon vertical -->
<rect class="frame-color" x="120" y="45" width="39" height="250" rx="0" ry="0"/>
<!-- Ribbon horizontal -->
<rect class="frame-color" x="0" y="140" width="279" height="30" rx="0" ry="0"/>
<!-- Bow -->
<ellipse class="frame-color" cx="115" cy="30" rx="30" ry="25"/>
<ellipse class="frame-color" cx="164" cy="30" rx="30" ry="25"/>
<circle class="frame-color" cx="139.5" cy="35" r="12"/>
<!-- Bottom banner -->
<rect class="frame-color" x="0" y="295" width="279" height="50" rx="6" ry="6"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 14. Coffee Frame ───────────────────────────────────────────────────────
  {
    id: 'coffee-frame',
    name: 'Coffee Cup',
    qrViewBox: { x: 20, y: 20, width: 220, height: 220 },
    textViewBox: { x: 0, y: 255, width: 260, height: 50 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="coffee-frame" xmlns="http://www.w3.org/2000/svg" x="0px"
     y="0px" viewBox="0 0 279 345" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
</style>
<!-- Cup body -->
<path class="frame-color" d="M20,10h220c5.5,0,10,4.5,10,10v240c0,5.5-4.5,10-10,10H20c-5.5,0-10-4.5-10-10V20 C10,14.5,14.5,10,20,10z"/>
<rect class="background-color" x="20" y="20" width="220" height="220" rx="4" ry="4"/>
<!-- Handle -->
<path class="frame-color" d="M240,80h15c13.3,0,24,10.7,24,24v60c0,13.3-10.7,24-24,24h-15" fill="none" stroke-width="14"/>
<!-- Steam lines -->
<path d="M80,0 Q85,10 80,20 Q75,30 80,40" fill="none" stroke-width="3" stroke-linecap="round" class="frame-color"/>
<path d="M130,0 Q135,10 130,20 Q125,30 130,40" fill="none" stroke-width="3" stroke-linecap="round" class="frame-color"/>
<path d="M180,0 Q185,10 180,20 Q175,30 180,40" fill="none" stroke-width="3" stroke-linecap="round" class="frame-color"/>
<!-- Sleeve / bottom banner -->
<rect class="frame-color" x="0" y="260" width="260" height="55" rx="4" ry="4"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 15. Takeaway Frame 02 ─────────────────────────────────────────────────
  {
    id: 'takeaway-02',
    name: 'Delivery',
    qrViewBox: { x: 12, y: 12, width: 255, height: 230 },
    textViewBox: { x: 0, y: 255, width: 279, height: 55 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="takeaway-02" xmlns="http://www.w3.org/2000/svg" x="0px"
     y="0px" viewBox="0 0 279 315" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
</style>
<rect class="frame-color" x="0" y="0" width="279" height="252" rx="14" ry="14"/>
<rect class="background-color" x="12" y="12" width="255" height="228" rx="8" ry="8"/>
<rect class="frame-color" x="0" y="252" width="279" height="63" rx="0" ry="14"/>
<!-- Speed lines -->
<line x1="20" y1="248" x2="50" y2="248" stroke="#666" stroke-width="2"/>
<line x1="230" y1="248" x2="259" y2="248" stroke="#666" stroke-width="2"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 16. Chef Frame ─────────────────────────────────────────────────────────
  {
    id: 'chef-frame',
    name: 'Chef Hat',
    qrViewBox: { x: 15, y: 60, width: 249, height: 222 },
    textViewBox: { x: 0, y: 295, width: 279, height: 50 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="chef-frame" xmlns="http://www.w3.org/2000/svg" x="0px"
     y="0px" viewBox="0 0 279 350" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
</style>
<!-- Hat top (puffy) -->
<path class="frame-color" d="M40,60 Q0,60 0,30 Q0,0 40,0 Q70,0 90,15 Q110,0 139.5,0 Q169,0 189,15 Q209,0 239,0 Q279,0 279,30 Q279,60 239,60 Z"/>
<!-- Hat band -->
<rect class="frame-color" x="0" y="55" width="279" height="12"/>
<!-- Body -->
<rect class="frame-color" x="0" y="60" width="279" height="240" rx="4" ry="4"/>
<rect class="background-color" x="15" y="60" width="249" height="222" rx="2" ry="2"/>
<!-- Bottom banner -->
<rect class="frame-color" x="0" y="300" width="279" height="50" rx="4" ry="4"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 17. Bottom Header Frame ────────────────────────────────────────────────
  {
    id: 'bottom-header',
    name: 'Header Banner',
    qrViewBox: { x: 10.6, y: 10.6, width: 258, height: 258 },
    textViewBox: { x: 0, y: 283, width: 279.1, height: 55 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="bottom-header" xmlns="http://www.w3.org/2000/svg" x="0px"
     y="0px" viewBox="0 0 279.1 345" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
</style>
<path class="frame-color" d="M13.7,279h251.7c7.6,0,13.7-6.2,13.7-13.7V13.7c0-7.6-6.2-13.7-13.7-13.7H13.8C6.2,0,0.1,6.2,0,13.7 v251.6C0,272.9,6.2,279,13.7,279z"/>
<rect class="background-color" x="10.6" y="10.6" width="258" height="258" rx="2" ry="2"/>
<!-- Wide banner -->
<path class="frame-color" d="M0,283h279.1v48.3c0,7.6-6.2,13.7-13.7,13.7H13.8c-7.6,0-13.7-6.2-13.7-13.7V283z"/>
<!-- Decorative line -->
<rect x="20" y="279" width="239" height="3" rx="1.5" class="frame-color" opacity="0.4"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 18. Ticket Frame ───────────────────────────────────────────────────────
  {
    id: 'ticket-frame',
    name: 'Ticket',
    qrViewBox: { x: 15, y: 15, width: 249, height: 210 },
    textViewBox: { x: 0, y: 240, width: 279, height: 55 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="ticket-frame" xmlns="http://www.w3.org/2000/svg" x="0px"
     y="0px" viewBox="0 0 279 305" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
</style>
<!-- Main ticket body -->
<rect class="frame-color" x="0" y="0" width="279" height="305" rx="8" ry="8"/>
<rect class="background-color" x="15" y="15" width="249" height="210" rx="4" ry="4"/>
<!-- Perforation line -->
<line x1="10" y1="233" x2="269" y2="233" stroke="#999" stroke-width="1.5" stroke-dasharray="6,4"/>
<!-- Bottom section -->
<rect class="frame-color" x="0" y="237" width="279" height="68" rx="0" ry="0"/>
<!-- Notches -->
<circle cx="0" cy="233" r="8" class="background-color"/>
<circle cx="279" cy="233" r="8" class="background-color"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 19. Badge Frame ────────────────────────────────────────────────────────
  {
    id: 'badge-frame',
    name: 'Badge',
    qrViewBox: { x: 24, y: 24, width: 231, height: 231 },
    textViewBox: { x: 0, y: 270, width: 279, height: 55 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="badge-frame" xmlns="http://www.w3.org/2000/svg" x="0px"
     y="0px" viewBox="0 0 279 330" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
</style>
<!-- Scalloped badge edge (12 scallops) -->
<path class="frame-color" d="M139.5,4 L163.5,4 L172.2,24.6 L195.8,17 L208.5,34.5 L230.5,33.8 L234.6,55.5 L255,62 L250.5,83.5 L268,95.5 L255.5,113 L270,130 L253.5,143.5 L262,163.5 L242.5,170 L244,191 L223,189.5 L217,209.5 L197,203 L184,219 L167,207 L149,219 L137,200 L116,205 L112,184 L90.5,183 L95,162 L74,155 L84,135 L65,123 L82,108 L70,88 L91,82 L87,60.5 L109,62 L115,41 L134,50 Z"/>
<circle class="background-color" cx="139.5" cy="139.5" r="115.5"/>
<!-- Bottom banner -->
<rect class="frame-color" x="0" y="274" width="279" height="56" rx="28" ry="28"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 20. Stamp Frame ────────────────────────────────────────────────────────
  {
    id: 'stamp-frame',
    name: 'Postage Stamp',
    qrViewBox: { x: 20, y: 20, width: 239, height: 239 },
    textViewBox: { x: 0, y: 272, width: 279, height: 50 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="stamp-frame" xmlns="http://www.w3.org/2000/svg" x="0px"
     y="0px" viewBox="0 0 279 328" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
</style>
<!-- Stamp perforated edge -->
<rect class="frame-color" x="0" y="0" width="279" height="278" rx="4" ry="4"/>
<!-- Perforation circles (top) -->
<circle cx="20" cy="0" r="6" class="background-color"/>
<circle cx="46" cy="0" r="6" class="background-color"/>
<circle cx="72" cy="0" r="6" class="background-color"/>
<circle cx="98" cy="0" r="6" class="background-color"/>
<circle cx="124" cy="0" r="6" class="background-color"/>
<circle cx="155" cy="0" r="6" class="background-color"/>
<circle cx="181" cy="0" r="6" class="background-color"/>
<circle cx="207" cy="0" r="6" class="background-color"/>
<circle cx="233" cy="0" r="6" class="background-color"/>
<circle cx="259" cy="0" r="6" class="background-color"/>
<!-- Perforation circles (bottom) -->
<circle cx="20" cy="278" r="6" class="background-color"/>
<circle cx="46" cy="278" r="6" class="background-color"/>
<circle cx="72" cy="278" r="6" class="background-color"/>
<circle cx="98" cy="278" r="6" class="background-color"/>
<circle cx="124" cy="278" r="6" class="background-color"/>
<circle cx="155" cy="278" r="6" class="background-color"/>
<circle cx="181" cy="278" r="6" class="background-color"/>
<circle cx="207" cy="278" r="6" class="background-color"/>
<circle cx="233" cy="278" r="6" class="background-color"/>
<circle cx="259" cy="278" r="6" class="background-color"/>
<!-- Perforation circles (left) -->
<circle cx="0" cy="20" r="6" class="background-color"/>
<circle cx="0" cy="46" r="6" class="background-color"/>
<circle cx="0" cy="72" r="6" class="background-color"/>
<circle cx="0" cy="98" r="6" class="background-color"/>
<circle cx="0" cy="124" r="6" class="background-color"/>
<circle cx="0" cy="155" r="6" class="background-color"/>
<circle cx="0" cy="181" r="6" class="background-color"/>
<circle cx="0" cy="207" r="6" class="background-color"/>
<circle cx="0" cy="233" r="6" class="background-color"/>
<circle cx="0" cy="259" r="6" class="background-color"/>
<!-- Perforation circles (right) -->
<circle cx="279" cy="20" r="6" class="background-color"/>
<circle cx="279" cy="46" r="6" class="background-color"/>
<circle cx="279" cy="72" r="6" class="background-color"/>
<circle cx="279" cy="98" r="6" class="background-color"/>
<circle cx="279" cy="124" r="6" class="background-color"/>
<circle cx="279" cy="155" r="6" class="background-color"/>
<circle cx="279" cy="181" r="6" class="background-color"/>
<circle cx="279" cy="207" r="6" class="background-color"/>
<circle cx="279" cy="233" r="6" class="background-color"/>
<circle cx="279" cy="259" r="6" class="background-color"/>
<!-- Inner white area -->
<rect class="background-color" x="8" y="8" width="263" height="262" rx="2" ry="2"/>
<!-- Bottom banner -->
<rect class="frame-color" x="0" y="282" width="279" height="46" rx="4" ry="4"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 21. Phone Frame ────────────────────────────────────────────────────────
  {
    id: 'phone-frame',
    name: 'Phone',
    qrViewBox: { x: 18, y: 45, width: 243, height: 243 },
    textViewBox: { x: 0, y: 300, width: 279, height: 50 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="phone-frame" xmlns="http://www.w3.org/2000/svg" x="0px"
     y="0px" viewBox="0 0 279 355" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
</style>
<!-- Phone body -->
<rect class="frame-color" x="5" y="0" width="269" height="295" rx="28" ry="28"/>
<!-- Screen -->
<rect class="background-color" x="18" y="45" width="243" height="243" rx="4" ry="4"/>
<!-- Top speaker/notch -->
<rect class="background-color" x="100" y="12" width="79" height="6" rx="3" ry="3"/>
<!-- Top camera -->
<circle class="background-color" cx="85" cy="15" r="5"/>
<!-- Bottom home indicator -->
<rect class="background-color" x="110" y="278" width="59" height="5" rx="2.5" ry="2.5"/>
<!-- Bottom text bar -->
<rect class="frame-color" x="0" y="300" width="279" height="55" rx="10" ry="10"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 22. TV Frame ───────────────────────────────────────────────────────────
  {
    id: 'tv-frame',
    name: 'TV Monitor',
    qrViewBox: { x: 10, y: 25, width: 259, height: 195 },
    textViewBox: { x: 0, y: 235, width: 279, height: 50 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="tv-frame" xmlns="http://www.w3.org/2000/svg" x="0px"
     y="0px" viewBox="0 0 279 320" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
</style>
<!-- TV body -->
<rect class="frame-color" x="0" y="15" width="279" height="215" rx="10" ry="10"/>
<!-- Screen -->
<rect class="background-color" x="10" y="25" width="259" height="195" rx="4" ry="4"/>
<!-- Antennas -->
<line x1="90" y1="15" x2="70" y2="0" stroke-width="4" stroke-linecap="round" class="frame-color"/>
<line x1="189" y1="15" x2="209" y2="0" stroke-width="4" stroke-linecap="round" class="frame-color"/>
<!-- Stand -->
<rect class="frame-color" x="105" y="230" width="69" height="10" rx="2" ry="2"/>
<rect class="frame-color" x="85" y="240" width="109" height="8" rx="4" ry="4"/>
<!-- Bottom text banner -->
<rect class="frame-color" x="0" y="258" width="279" height="55" rx="8" ry="8"/>
<!-- Power LED -->
<circle cx="139.5" cy="218" r="3" class="background-color" opacity="0.6"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 23. Tag Frame ──────────────────────────────────────────────────────────
  {
    id: 'tag-frame',
    name: 'Price Tag',
    qrViewBox: { x: 18, y: 18, width: 225, height: 225 },
    textViewBox: { x: 0, y: 255, width: 261, height: 50 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="tag-frame" xmlns="http://www.w3.org/2000/svg" x="0px"
     y="0px" viewBox="0 0 279 312" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
</style>
<!-- Tag body -->
<path class="frame-color" d="M0,0h243c5.5,0,10,4.5,10,10v243c0,5.5-4.5,10-10,10H0V0z"/>
<rect class="background-color" x="18" y="18" width="225" height="225" rx="4" ry="4"/>
<!-- Tag hole -->
<circle cx="215" cy="25" r="14" class="background-color"/>
<circle cx="215" cy="25" r="8" class="frame-color"/>
<!-- String -->
<path d="M215,17 Q250,0 265,20 Q279,40 260,55" fill="none" stroke-width="3" stroke-linecap="round" class="frame-color"/>
<!-- Bottom banner -->
<rect class="frame-color" x="0" y="258" width="261" height="54" rx="6" ry="6"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 24. Ribbon Frame ───────────────────────────────────────────────────────
  {
    id: 'ribbon-frame',
    name: 'Ribbon',
    qrViewBox: { x: 10.6, y: 10.6, width: 258, height: 258 },
    textViewBox: { x: 0, y: 285, width: 279.1, height: 55 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="ribbon-frame" xmlns="http://www.w3.org/2000/svg" x="0px"
     y="0px" viewBox="0 0 279.1 348" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#FFFFFF;}
</style>
<!-- Main frame -->
<path class="frame-color" d="M13.7,279h251.7c7.6,0,13.7-6.2,13.7-13.7V13.7c0-7.6-6.2-13.7-13.7-13.7H13.8C6.2,0,0.1,6.2,0,13.7 v251.6C0,272.9,6.2,279,13.7,279z"/>
<rect class="background-color" x="10.6" y="10.6" width="258" height="258" rx="2" ry="2"/>
<!-- Ribbon banner -->
<path class="frame-color" d="M0,285h279.1v43c0,7.6-6.2,13.7-13.7,13.7H13.8c-7.6,0-13.7-6.2-13.7-13.7V285z"/>
<!-- Ribbon tails -->
<polygon class="frame-color" points="0,285 0,328 15,306"/>
<polygon class="frame-color" points="279.1,285 279.1,328 264.1,306"/>
<!-- Ribbon fold shadows -->
<path class="frame-color" opacity="0.3" d="M0,285h12v43H0V285z"/>
<path class="frame-color" opacity="0.3" d="M267,285h12v43h-12V285z"/>
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },

  // ─── 25. Polaroid Frame ─────────────────────────────────────────────────────
  {
    id: 'polaroid-frame',
    name: 'Polaroid',
    qrViewBox: { x: 15, y: 15, width: 249, height: 230 },
    textViewBox: { x: 0, y: 260, width: 279, height: 45 },
    svgTemplate: `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" id="polaroid-frame" xmlns="http://www.w3.org/2000/svg" x="0px"
     y="0px" viewBox="0 0 279 318" xml:space="preserve">
<style type="text/css">
    .frame-color{fill:#000000;}
    .background-color{fill:#FFFFFF;}
    .text-color{fill:#000000;}
</style>
<!-- Polaroid outer -->
<rect class="frame-color" x="0" y="0" width="279" height="318" rx="4" ry="4"/>
<!-- White card -->
<rect class="background-color" x="8" y="8" width="263" height="302" rx="2" ry="2"/>
<!-- Photo area (where QR goes) -->
<rect class="frame-color" x="15" y="15" width="249" height="230" rx="2" ry="2"/>
<rect class="background-color" x="15" y="15" width="249" height="230" rx="2" ry="2"/>
<!-- Bottom white space for text -->
<!-- QR_PLACEHOLDER -->
<!-- TEXT_PLACEHOLDER -->
</svg>`,
  },
];

/**
 * Find a template by its ID.
 */
export function getFrameTemplateById(id: string): QRFrameTemplate | undefined {
  return QR_FRAME_TEMPLATES.find(t => t.id === id);
}

/**
 * Get all template IDs.
 */
export function getAllFrameTemplateIds(): string[] {
  return QR_FRAME_TEMPLATES.map(t => t.id);
}
