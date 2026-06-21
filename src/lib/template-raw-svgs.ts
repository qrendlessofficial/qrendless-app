/**
 * Raw SVG Template Presets — preserved EXACTLY ("same to same, doesn't change")
 * ─────────────────────────────────────────────────────────────────────────────
 * Each constant below is the COMPLETE, UNMODIFIED SVG provided by the user.
 * No characters are changed, no whitespace is normalised, no paths are
 * rewritten. These are the canonical source-of-truth for the matching style
 * template presets in qr-custom-renderer.ts → applyStyleTemplate().
 *
 * The visual DNA of each raw SVG (gradient stops, finder/inner-eye shapes,
 * dot shapes, embedded brand logo base64, text logo) is mirrored by the
 * dynamic option preset returned from applyStyleTemplate() so the live QR
 * engine reproduces the same look for ANY user URL, while this file keeps
 * the original design verbatim for reference / showcase / download.
 */

import type { StyleTemplate } from './customize-store';

// ─── Template 1 — "Follow Grad" ──────────────────────────────────────────────
// Instagram-inspired purple→orange linear-gradient QR with mixed-shape data
// modules (circles + half-circle capsule caps + connector rects = connected
// capsule look), rounded-square outer finder rings, rounded-square inner eyes,
// a white "Fallow" wordmark below the QR, and the Instagram-style gradient
// camera logo embedded at the centre.
//
// Preserved verbatim from the user-provided SVG — DO NOT MODIFY.
export const FOLLOW_GRAD_RAW_SVG = `<?xml version="1.0" encoding="utf-8"?>
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" xml:space="preserve" width="630" height="787.5" viewBox="0 0 630 787.5"><defs><linearGradient id="pattern-gradient" x1="0%" y1="0%" x2="12%" y2="100%" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#9220a6"/><stop offset="100%" stop-color="#d67e44"/></linearGradient>
<mask id="qrmask"><g fill="#ffffff"><g transform="scale(26.25)"><path d="M1.3,24l21.3,0c0.7,0,1.3-0.6,1.3-1.3l0-21.3C24,0.6,23.4,0,22.7,0L1.3,0C0.6,0,0,0.6,0,1.3l0,21.3 C0,23.4,0.6,24,1.3,24z M1,2c0-0.6,0.5-1,1-1l20,0c0.6,0,1,0.5,1,1v20c0,0.6-0.5,1-1,1L2,23c-0.6,0-1-0.5-1-1V2z"/><path d="M1,30h22c0.5,0,1-0.4,1-1v-3c0-0.5-0.4-1-1-1H13l-1-1l-1,1H1c-0.5,0-1,0.4-1,1v3C0,29.6,0.4,30,1,30z"/></g>
<g>
<g transform="translate(255,63) scale(4.12)"><circle cx="3" cy="3" r="2.5"/></g>
<g transform="translate(303,63) scale(4.12)"><circle cx="3" cy="3" r="2.5"/></g>
<g transform="translate(255,87) scale(4.12)"><path d="M6,5.5H3C1.6,5.5,0.5,4.4,0.5,3v0c0-1.4,1.1-2.5,2.5-2.5h3V5.5z"/></g>
<g transform="translate(279,87) scale(4.12)"><rect y="0.5" width="6" height="5"/></g>
<g transform="translate(303,87) scale(4.12)"><rect y="0.5" width="6" height="5"/></g>
<g transform="translate(327,87) scale(4.12)"><path d="M3,5.5H0v-5h3c1.4,0,2.5,1.1,2.5,2.5v0C5.5,4.4,4.4,5.5,3,5.5z"/></g>
<g transform="translate(255,111) scale(4.12)"><path d="M6,5.5H3C1.6,5.5,0.5,4.4,0.5,3v0c0-1.4,1.1-2.5,2.5-2.5h3V5.5z"/></g>
<g transform="translate(279,111) scale(4.12)"><path d="M3,5.5H0v-5h3c1.4,0,2.5,1.1,2.5,2.5v0C5.5,4.4,4.4,5.5,3,5.5z"/></g>
<g transform="translate(327,111) scale(4.12)"><circle cx="3" cy="3" r="2.5"/></g>
<g transform="translate(351,135) scale(4.12)"><circle cx="3" cy="3" r="2.5"/></g>
<g transform="translate(279,159) scale(4.12)"><path d="M6,5.5H3C1.6,5.5,0.5,4.4,0.5,3v0c0-1.4,1.1-2.5,2.5-2.5h3V5.5z"/></g>
<g transform="translate(303,159) scale(4.12)"><path d="M3,5.5H0v-5h3c1.4,0,2.5,1.1,2.5,2.5v0C5.5,4.4,4.4,5.5,3,5.5z"/></g>
<g transform="translate(255,183) scale(4.12)"><path d="M6,5.5H3C1.6,5.5,0.5,4.4,0.5,3v0c0-1.4,1.1-2.5,2.5-2.5h3V5.5z"/></g>
<g transform="translate(279,183) scale(4.12)"><rect y="0.5" width="6" height="5"/></g>
<g transform="translate(303,183) scale(4.12)"><path d="M3,5.5H0v-5h3c1.4,0,2.5,1.1,2.5,2.5v0C5.5,4.4,4.4,5.5,3,5.5z"/></g>
<g transform="translate(351,183) scale(4.12)"><circle cx="3" cy="3" r="2.5"/></g>
<g transform="translate(255,207) scale(4.12)"><circle cx="3" cy="3" r="2.5"/></g>
<g transform="translate(303,207) scale(4.12)"><circle cx="3" cy="3" r="2.5"/></g>
<g transform="translate(351,207) scale(4.12)"><circle cx="3" cy="3" r="2.5"/></g>
<g transform="translate(255,231) scale(4.12)"><circle cx="3" cy="3" r="2.5"/></g>
<g transform="translate(327,231) scale(4.12)"><path d="M6,5.5H3C1.6,5.5,0.5,4.4,0.5,3v0c0-1.4,1.1-2.5,2.5-2.5h3V5.5z"/></g>
<g transform="translate(351,231) scale(4.12)"><path d="M3,5.5H0v-5h3c1.4,0,2.5,1.1,2.5,2.5v0C5.5,4.4,4.4,5.5,3,5.5z"/></g>
<g transform="translate(111,255) scale(4.12)"><path d="M6,5.5H3C1.6,5.5,0.5,4.4,0.5,3v0c0-1.4,1.1-2.5,2.5-2.5h3V5.5z"/></g>
<g transform="translate(135,255) scale(4.12)"><rect y="0.5" width="6" height="5"/></g>
<g transform="translate(159,255) scale(4.12)"><path d="M3,5.5H0v-5h3c1.4,0,2.5,1.1,2.5,2.5v0C5.5,4.4,4.4,5.5,3,5.5z"/></g>
<g transform="translate(207,255) scale(4.12)"><circle cx="3" cy="3" r="2.5"/></g>
<g transform="translate(375,255) scale(4.12)"><path d="M6,5.5H3C1.6,5.5,0.5,4.4,0.5,3v0c0-1.4,1.1-2.5,2.5-2.5h3V5.5z"/></g>
<g transform="translate(399,255) scale(4.12)"><rect y="0.5" width="6" height="5"/></g>
<g transform="translate(423,255) scale(4.12)"><path d="M3,5.5H0v-5h3c1.4,0,2.5,1.1,2.5,2.5v0C5.5,4.4,4.4,5.5,3,5.5z"/></g>
<g transform="translate(495,255) scale(4.12)"><path d="M6,5.5H3C1.6,5.5,0.5,4.4,0.5,3v0c0-1.4,1.1-2.5,2.5-2.5h3V5.5z"/></g>
<g transform="translate(519,255) scale(4.12)"><rect y="0.5" width="6" height="5"/></g>
<g transform="translate(543,255) scale(4.12)"><path d="M3,5.5H0v-5h3c1.4,0,2.5,1.1,2.5,2.5v0C5.5,4.4,4.4,5.5,3,5.5z"/></g>
<g transform="translate(63,279) scale(4.12)"><circle cx="3" cy="3" r="2.5"/></g>
<g transform="translate(159,279) scale(4.12)"><circle cx="3" cy="3" r="2.5"/></g>
<g transform="translate(231,279) scale(4.12)"><circle cx="3" cy="3" r="2.5"/></g>
<g transform="translate(423,279) scale(4.12)"><circle cx="3" cy="3" r="2.5"/></g>
<g transform="translate(471,279) scale(4.12)"><path d="M6,5.5H3C1.6,5.5,0.5,4.4,0.5,3v0c0-1.4,1.1-2.5,2.5-2.5h3V5.5z"/></g>
<g transform="translate(495,279) scale(4.12)"><path d="M3,5.5H0v-5h3c1.4,0,2.5,1.1,2.5,2.5v0C5.5,4.4,4.4,5.5,3,5.5z"/></g>
<g transform="translate(63,303) scale(4.12)"><path d="M6,5.5H3C1.6,5.5,0.5,4.4,0.5,3v0c0-1.4,1.1-2.5,2.5-2.5h3V5.5z"/></g>
<g transform="translate(87,303) scale(4.12)"><path d="M3,5.5H0v-5h3c1.4,0,2.5,1.1,2.5,2.5v0C5.5,4.4,4.4,5.5,3,5.5z"/></g>
<g transform="translate(135,303) scale(4.12)"><path d="M6,5.5H3C1.6,5.5,0.5,4.4,0.5,3v0c0-1.4,1.1-2.5,2.5-2.5h3V5.5z"/></g>
<g transform="translate(159,303) scale(4.12)"><path d="M3,5.5H0v-5h3c1.4,0,2.5,1.1,2.5,2.5v0C5.5,4.4,4.4,5.5,3,5.5z"/></g>
<g transform="translate(207,303) scale(4.12)"><path d="M6,5.5H3C1.6,5.5,0.5,4.4,0.5,3v0c0-1.4,1.1-2.5,2.5-2.5h3V5.5z"/></g>
<g transform="translate(231,303) scale(4.12)"><path d="M3,5.5H0v-5h3c1.4,0,2.5,1.1,2.5,2.5v0C5.5,4.4,4.4,5.5,3,5.5z"/></g>
<g transform="translate(399,303) scale(4.12)"><circle cx="3" cy="3" r="2.5"/></g>
<g transform="translate(447,303) scale(4.12)"><path d="M6,5.5H3C1.6,5.5,0.5,4.4,0.5,3v0c0-1.4,1.1-2.5,2.5-2.5h3V5.5z"/></g>
<g transform="translate(471,303) scale(4.12)"><rect y="0.5" width="6" height="5"/></g>
<g transform="translate(495,303) scale(4.12)"><rect y="0.5" width="6" height="5"/></g>
<g transform="translate(519,303) scale(4.12)"><path d="M3,5.5H0v-5h3c1.4,0,2.5,1.1,2.5,2.5v0C5.5,4.4,4.4,5.5,3,5.5z"/></g>
<g transform="translate(63,327) scale(4.12)"><circle cx="3" cy="3" r="2.5"/></g>
<g transform="translate(111,327) scale(4.12)"><path d="M6,5.5H3C1.6,5.5,0.5,4.4,0.5,3v0c0-1.4,1.1-2.5,2.5-2.5h3V5.5z"/></g>
<g transform="translate(135,327) scale(4.12)"><path d="M3,5.5H0v-5h3c1.4,0,2.5,1.1,2.5,2.5v0C5.5,4.4,4.4,5.5,3,5.5z"/></g>
<g transform="translate(183,327) scale(4.12)"><circle cx="3" cy="3" r="2.5"/></g>
<g transform="translate(231,327) scale(4.12)"><circle cx="3" cy="3" r="2.5"/></g>
<g transform="translate(399,327) scale(4.12)"><path d="M6,5.5H3C1.6,5.5,0.5,4.4,0.5,3v0c0-1.4,1.1-2.5,2.5-2.5h3V5.5z"/></g>
<g transform="translate(423,327) scale(4.12)"><rect y="0.5" width="6" height="5"/></g>
<g transform="translate(447,327) scale(4.12)"><rect y="0.5" width="6" height="5"/></g>
<g transform="translate(471,327) scale(4.12)"><rect y="0.5" width="6" height="5"/></g>
<g transform="translate(495,327) scale(4.12)"><path d="M3,5.5H0v-5h3c1.4,0,2.5,1.1,2.5,2.5v0C5.5,4.4,4.4,5.5,3,5.5z"/></g>
<g transform="translate(207,351) scale(4.12)"><circle cx="3" cy="3" r="2.5"/></g>
<g transform="translate(375,351) scale(4.12)"><circle cx="3" cy="3" r="2.5"/></g>
<g transform="translate(447,351) scale(4.12)"><path d="M6,5.5H3C1.6,5.5,0.5,4.4,0.5,3v0c0-1.4,1.1-2.5,2.5-2.5h3V5.5z"/></g>
<g transform="translate(471,351) scale(4.12)"><rect y="0.5" width="6" height="5"/></g>
<g transform="translate(495,351) scale(4.12)"><rect y="0.5" width="6" height="5"/></g>
<g transform="translate(519,351) scale(4.12)"><path d="M3,5.5H0v-5h3c1.4,0,2.5,1.1,2.5,2.5v0C5.5,4.4,4.4,5.5,3,5.5z"/></g>
<g transform="translate(255,375) scale(4.12)"><path d="M6,5.5H3C1.6,5.5,0.5,4.4,0.5,3v0c0-1.4,1.1-2.5,2.5-2.5h3V5.5z"/></g>
<g transform="translate(279,375) scale(4.12)"><rect y="0.5" width="6" height="5"/></g>
<g transform="translate(303,375) scale(4.12)"><rect y="0.5" width="6" height="5"/></g>
<g transform="translate(327,375) scale(4.12)"><rect y="0.5" width="6" height="5"/></g>
<g transform="translate(351,375) scale(4.12)"><path d="M3,5.5H0v-5h3c1.4,0,2.5,1.1,2.5,2.5v0C5.5,4.4,4.4,5.5,3,5.5z"/></g>
<g transform="translate(495,375) scale(4.12)"><path d="M6,5.5H3C1.6,5.5,0.5,4.4,0.5,3v0c0-1.4,1.1-2.5,2.5-2.5h3V5.5z"/></g>
<g transform="translate(519,375) scale(4.12)"><path d="M3,5.5H0v-5h3c1.4,0,2.5,1.1,2.5,2.5v0C5.5,4.4,4.4,5.5,3,5.5z"/></g>
<g transform="translate(327,399) scale(4.12)"><path d="M6,5.5H3C1.6,5.5,0.5,4.4,0.5,3v0c0-1.4,1.1-2.5,2.5-2.5h3V5.5z"/></g>
<g transform="translate(351,399) scale(4.12)"><path d="M3,5.5H0v-5h3c1.4,0,2.5,1.1,2.5,2.5v0C5.5,4.4,4.4,5.5,3,5.5z"/></g>
<g transform="translate(399,399) scale(4.12)"><path d="M6,5.5H3C1.6,5.5,0.5,4.4,0.5,3v0c0-1.4,1.1-2.5,2.5-2.5h3V5.5z"/></g>
<g transform="translate(423,399) scale(4.12)"><path d="M3,5.5H0v-5h3c1.4,0,2.5,1.1,2.5,2.5v0C5.5,4.4,4.4,5.5,3,5.5z"/></g>
<g transform="translate(471,399) scale(4.12)"><circle cx="3" cy="3" r="2.5"/></g>
<g transform="translate(519,399) scale(4.12)"><circle cx="3" cy="3" r="2.5"/></g>
<g transform="translate(279,423) scale(4.12)"><path d="M6,5.5H3C1.6,5.5,0.5,4.4,0.5,3v0c0-1.4,1.1-2.5,2.5-2.5h3V5.5z"/></g>
<g transform="translate(303,423) scale(4.12)"><path d="M3,5.5H0v-5h3c1.4,0,2.5,1.1,2.5,2.5v0C5.5,4.4,4.4,5.5,3,5.5z"/></g>
<g transform="translate(399,423) scale(4.12)"><circle cx="3" cy="3" r="2.5"/></g>
<g transform="translate(471,423) scale(4.12)"><path d="M6,5.5H3C1.6,5.5,0.5,4.4,0.5,3v0c0-1.4,1.1-2.5,2.5-2.5h3V5.5z"/></g>
<g transform="translate(495,423) scale(4.12)"><path d="M3,5.5H0v-5h3c1.4,0,2.5,1.1,2.5,2.5v0C5.5,4.4,4.4,5.5,3,5.5z"/></g>
<g transform="translate(255,447) scale(4.12)"><circle cx="3" cy="3" r="2.5"/></g>
<g transform="translate(351,447) scale(4.12)"><circle cx="3" cy="3" r="2.5"/></g>
<g transform="translate(423,447) scale(4.12)"><circle cx="3" cy="3" r="2.5"/></g>
<g transform="translate(471,447) scale(4.12)"><path d="M6,5.5H3C1.6,5.5,0.5,4.4,0.5,3v0c0-1.4,1.1-2.5,2.5-2.5h3V5.5z"/></g>
<g transform="translate(495,447) scale(4.12)"><rect y="0.5" width="6" height="5"/></g>
<g transform="translate(519,447) scale(4.12)"><path d="M3,5.5H0v-5h3c1.4,0,2.5,1.1,2.5,2.5v0C5.5,4.4,4.4,5.5,3,5.5z"/></g>
<g transform="translate(255,471) scale(4.12)"><circle cx="3" cy="3" r="2.5"/></g>
<g transform="translate(375,471) scale(4.12)"><circle cx="3" cy="3" r="2.5"/></g>
<g transform="translate(423,471) scale(4.12)"><circle cx="3" cy="3" r="2.5"/></g>
<g transform="translate(471,471) scale(4.12)"><path d="M6,5.5H3C1.6,5.5,0.5,4.4,0.5,3v0c0-1.4,1.1-2.5,2.5-2.5h3V5.5z"/></g>
<g transform="translate(495,471) scale(4.12)"><path d="M3,5.5H0v-5h3c1.4,0,2.5,1.1,2.5,2.5v0C5.5,4.4,4.4,5.5,3,5.5z"/></g>
<g transform="translate(255,495) scale(4.12)"><path d="M6,5.5H3C1.6,5.5,0.5,4.4,0.5,3v0c0-1.4,1.1-2.5,2.5-2.5h3V5.5z"/></g>
<g transform="translate(279,495) scale(4.12)"><rect y="0.5" width="6" height="5"/></g>
<g transform="translate(303,495) scale(4.12)"><rect y="0.5" width="6" height="5"/></g>
<g transform="translate(327,495) scale(4.12)"><path d="M3,5.5H0v-5h3c1.4,0,2.5,1.1,2.5,2.5v0C5.5,4.4,4.4,5.5,3,5.5z"/></g>
<g transform="translate(375,495) scale(4.12)"><circle cx="3" cy="3" r="2.5"/></g>
<g transform="translate(447,495) scale(4.12)"><circle cx="3" cy="3" r="2.5"/></g>
<g transform="translate(495,495) scale(4.12)"><circle cx="3" cy="3" r="2.5"/></g>
<g transform="translate(279,519) scale(4.12)"><path d="M6,5.5H3C1.6,5.5,0.5,4.4,0.5,3v0c0-1.4,1.1-2.5,2.5-2.5h3V5.5z"/></g>
<g transform="translate(303,519) scale(4.12)"><path d="M3,5.5H0v-5h3c1.4,0,2.5,1.1,2.5,2.5v0C5.5,4.4,4.4,5.5,3,5.5z"/></g>
<g transform="translate(351,519) scale(4.12)"><path d="M6,5.5H3C1.6,5.5,0.5,4.4,0.5,3v0c0-1.4,1.1-2.5,2.5-2.5h3V5.5z"/></g>
<g transform="translate(375,519) scale(4.12)"><rect y="0.5" width="6" height="5"/></g>
<g transform="translate(399,519) scale(4.12)"><rect y="0.5" width="6" height="5"/></g>
<g transform="translate(423,519) scale(4.12)"><rect y="0.5" width="6" height="5"/></g>
<g transform="translate(447,519) scale(4.12)"><path d="M3,5.5H0v-5h3c1.4,0,2.5,1.1,2.5,2.5v0C5.5,4.4,4.4,5.5,3,5.5z"/></g>
<g transform="translate(495,519) scale(4.12)"><circle cx="3" cy="3" r="2.5"/></g>
<g transform="translate(351,543) scale(4.12)"><path d="M6,5.5H3C1.6,5.5,0.5,4.4,0.5,3v0c0-1.4,1.1-2.5,2.5-2.5h3V5.5z"/></g>
<g transform="translate(375,543) scale(4.12)"><rect y="0.5" width="6" height="5"/></g>
<g transform="translate(399,543) scale(4.12)"><path d="M3,5.5H0v-5h3c1.4,0,2.5,1.1,2.5,2.5v0C5.5,4.4,4.4,5.5,3,5.5z"/></g>
<g transform="translate(447,543) scale(4.12)"><circle cx="3" cy="3" r="2.5"/></g>
<g transform="translate(495,543) scale(4.12)"><path d="M6,5.5H3C1.6,5.5,0.5,4.4,0.5,3v0c0-1.4,1.1-2.5,2.5-2.5h3V5.5z"/></g>
<g transform="translate(519,543) scale(4.12)"><path d="M3,5.5H0v-5h3c1.4,0,2.5,1.1,2.5,2.5v0C5.5,4.4,4.4,5.5,3,5.5z"/></g>
<g transform="translate(63,63)"><g transform="scale(12)"><path d="M4.5,14h5.1C12,14,14,12,14,9.6V4.5C14,2,12,0,9.5,0H4.4C2,0,0,2,0,4.4v5.1C0,12,2,14,4.5,14z M12,4.8v4.4 c0,1.5-1.3,2.8-2.8,2.8H4.8C3.2,12,2,10.8,2,9.2V4.8C2,3.3,3.3,2,4.8,2h4.4C10.8,2,12,3.2,12,4.8z"/></g></g>
<g transform="translate(399,63)"><g transform="scale(12)"><path d="M4.5,14h5.1C12,14,14,12,14,9.6V4.5C14,2,12,0,9.5,0H4.4C2,0,0,2,0,4.4v5.1C0,12,2,14,4.5,14z M12,4.8v4.4 c0,1.5-1.3,2.8-2.8,2.8H4.8C3.2,12,2,10.8,2,9.2V4.8C2,3.3,3.3,2,4.8,2h4.4C10.8,2,12,3.2,12,4.8z"/></g></g>
<g transform="translate(63,399)"><g transform="scale(12)"><path d="M4.5,14h5.1C12,14,14,12,14,9.6V4.5C14,2,12,0,9.5,0H4.4C2,0,0,2,0,4.4v5.1C0,12,2,14,4.5,14z M12,4.8v4.4 c0,1.5-1.3,2.8-2.8,2.8H4.8C3.2,12,2,10.8,2,9.2V4.8C2,3.3,3.3,2,4.8,2h4.4C10.8,2,12,3.2,12,4.8z"/></g></g>
<g transform="translate(111,111)"><g transform="scale(12)"><path d="M6,1.7v2.7C6,5.2,5.2,6,4.3,6H1.7C0.7,6,0,5.3,0,4.3V1.7C0,0.8,0.8,0,1.7,0h2.7C5.3,0,6,0.7,6,1.7z"/></g></g>
<g transform="translate(447,111)"><g transform="scale(12)"><path d="M6,1.7v2.7C6,5.2,5.2,6,4.3,6H1.7C0.7,6,0,5.3,0,4.3V1.7C0,0.8,0.8,0,1.7,0h2.7C5.3,0,6,0.7,6,1.7z"/></g></g>
<g transform="translate(111,447)"><g transform="scale(12)"><path d="M6,1.7v2.7C6,5.2,5.2,6,4.3,6H1.7C0.7,6,0,5.3,0,4.3V1.7C0,0.8,0.8,0,1.7,0h2.7C5.3,0,6,0.7,6,1.7z"/></g></g>
</g></g></mask></defs><rect width="583.275" height="583.275" fill="#ffffff" x="26.25" y="26.25"/><rect x="0" y="0" width="630" height="787.5" mask="url(#qrmask)" fill="url(#pattern-gradient)"/><g transform="translate(100.84375,647.5) scale(0.875)"><path fill="#FFFFFF" d="M14.3,120.8q-6.6,0-6.6-6.8l0-57.7q0-6.8,6.8-6.8l34.9,0q5.2,0,5.2,5q0,5.2-5.2,5.2l-28.9,0l0,19.9l26.8,0q5.2,0,5.2,5q0,5.2-5.2,5.2l-26.8,0l0,24.2q0,6.8-6.2,6.8z M85,121q-7.6,0-13.2-3.1t-8.7-8.85t-3.1-13.55t3.1-13.5t8.7-8.8t13.2-3.1t13.2,3.1t8.7,8.8t3.1,13.5t-3.1,13.55t-8.7,8.85t-13.2,3.1z M85,111.5q5.6,0,9-4.05t3.4-11.95q0-8-3.4-11.95t-9-3.95t-9,3.95t-3.4,11.95q0,7.9,3.4,11.95t9,4.05z M137,121q-16.7,0-16.7-18.7l0-47.3q0-6.3,6.2-6.3q6.3,0,6.3,6.3l0,46.7q0,9,7.5,9q0.8,0,1.5-0.05t1.4-0.15q1.4-0.2,1.9,0.75t0.5,3.85q0,2.5-1,3.9t-3.3,1.7q-2.1,0.3-4.3,0.3z M168.9,121q-16.7,0-16.7-18.7l0-47.3q0-6.3,6.2-6.3q6.3,0,6.3,6.3l0,46.7q0,9,7.5,9q0.8,0,1.5-0.05t1.4-0.15q1.4-0.2,1.9,0.75t0.5,3.85q0,2.5-1,3.9t-3.3,1.7q-2.1,0.3-4.3,0.3z M206.4,121q-7.6,0-13.2-3.1t-8.7-8.85t-3.1-13.55t3.1-13.5t8.7-8.8t13.2-3.1t13.2,3.1t8.7,8.8t3.1,13.5t-3.1,13.55t-8.7,8.85t-13.2,3.1z M206.4,111.5q5.6,0,9-4.05t3.4-11.95q0-8-3.4-11.95t-9-3.95t-9,3.95t-3.4,11.95q0,7.9,3.4,11.95t9,4.05z M260.6,120.8q-5.2,0-7.2-5.2l-14.5-37q-1.3-3.5,0.15-5.9t5.15-2.4q2.2,0,3.6,1.05t2.4,3.95l11,30.1l11.3-30.9q1.6-4.2,5.7-4.2q4.2,0,5.7,4.2l11.3,31.2l11.1-30.7q1-2.7,2.55-3.7t3.45-1q3.6,0,4.7,2.55t-0.2,5.75l-14.4,37q-2.1,5.2-7.2,5.2q-5.3,0-7.2-5.2l-10.2-27.1l-10,27q-1.9,5.3-7.2,5.3z  M360.5,120.8q-6.2,0-6.2-6.4l0-37.8q0-6.3,6.1-6.3t6.1,6.3l0,2q2.2-4,6.1-6.25t9-2.25q11,0,14.4,9.6q2.3-4.5,6.6-7.05t9.8-2.55q16.5,0,16.5,20.1l0,24.2q0,6.4-6.3,6.4q-6.2,0-6.2-6.4l0-23.7q0-5.6-1.85-8.2t-6.25-2.6q-4.9,0-7.7,3.45t-2.8,9.55l0,21.5q0,6.4-6.2,6.4q-6.3,0-6.3-6.4l0-23.7q0-5.6-1.85-8.2t-6.15-2.6q-4.9,0-7.7,3.45t-2.8,9.55l0,21.5q0,6.4-6.3,6.4z M465.9,121q-8.3,0-14.3-3.1t-9.25-8.8t-3.25-13.5q0-7.6,3.15-13.3t8.7-8.95t12.65-3.25q10.4,0,16.45,6.6t6.05,18q0,3.7-4.8,3.7l-30.2,0q1.4,13.1,15,13.1q2.6,0,5.85-0.65t6.15-2.25q2.6-1.5,4.4-0.95t2.55,2.15t0.2,3.55t-2.85,3.35q-3.5,2.2-8.05,3.25t-8.45,1.05z M464.1,78.6q-5.5,0-8.9,3.4t-4.1,9.2l24.6,0q-0.4-6.1-3.35-9.35t-8.25-3.25z"/></g><image xlink:href="data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA1NTEuMDM0IDU1MS4wMzQiICB4bWxuczp2PSJodHRwczovL3ZlY3RhLmlvL25hbm8iPjxnIHRyYW5zZm9ybT0ibWF0cml4KC44MzAyMDggMCAwIC44NDYzNzkgNDYuNzgwNDc2IDQyLjMyNTE5MikiPjxsaW5lYXJHcmFkaWVudCBpZD0iQSIgZ3JhZGllbnRVbml0cz0idXNlclNwYWNlT25Vc2UiIHgxPSIyNzUuNTE3IiB5MT0iNTQ5LjQzIiB4Mj0iMjc1LjUxNyIgeTI9IjQuMjgiPjxzdG9wIG9mZnNldD0iMCIgc3RvcC1jb2xvcj0iI2UwOWIzZCIvPjxzdG9wIG9mZnNldD0iLjMiIHN0b3AtY29sb3I9IiNjNzRjNGQiLz48c3RvcCBvZmZzZXQ9Ii42IiBzdG9wLWNvbG9yPSIjYzIxOTc1Ii8+PHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjNzAyNGM0Ii8+PC9saW5lYXJHcmFkaWVudD48cGF0aCBkPSJNMzg2Ljg3OCAwSDE2NC4xNTZDNzMuNjQgMCAwIDczLjY0IDAgMTY0LjE1NnYyMjIuNzIyYzAgOTAuNTE2IDczLjY0IDE2NC4xNTYgMTY0LjE1NiAxNjQuMTU2aDIyMi43MjJjOTAuNTE2IDAgMTY0LjE1Ni03My42NCAxNjQuMTU2LTE2NC4xNTZWMTY0LjE1NkM1NTEuMDMzIDczLjY0IDQ3Ny4zOTMgMCAzODYuODc4IDB6TTQ5NS42IDM4Ni44NzhjMCA2MC4wNDUtNDguNjc3IDEwOC43MjItMTA4LjcyMiAxMDguNzIySDE2NC4xNTZjLTYwLjA0NSAwLTEwOC43MjItNDguNjc3LTEwOC43MjItMTA4LjcyMlYxNjQuMTU2YzAtNjAuMDQ2IDQ4LjY3Ny0xMDguNzIyIDEwOC43MjItMTA4LjcyMmgyMjIuNzIyYzYwLjA0NSAwIDEwOC43MjIgNDguNjc2IDEwOC43MjIgMTA4LjcyMnYyMjIuNzIyeiIgZmlsbD0idXJsKCNBKSIvPjxwYXRoIGQ9Ik0yNzUuNTE3IDEzM0MxOTYuOTMzIDEzMyAxMzMgMTk2LjkzMyAxMzMgMjc1LjUxNnM2My45MzMgMTQyLjUxNyAxNDIuNTE3IDE0Mi41MTdTNDE4LjAzNCAzNTQuMSA0MTguMDM0IDI3NS41MTYgMzU0LjEwMSAxMzMgMjc1LjUxNyAxMzN6bTAgMjI5LjZjLTQ4LjA5NSAwLTg3LjA4My0zOC45ODgtODcuMDgzLTg3LjA4M3MzOC45ODktODcuMDgzIDg3LjA4My04Ny4wODMgODcuMDgzIDM4Ljk4OCA4Ny4wODMgODcuMDgzLTM4Ljk4OSA4Ny4wODMtODcuMDgzIDg3LjA4M3oiIGZpbGw9InVybCgjQSkiLz48bGluZWFyR3JhZGllbnQgaWQ9IkIiIGdyYWRpZW50VW5pdHM9InVzZXJTcGFjZU9uVXNlIiB4MT0iNDE4LjMxIiB5MT0iNTQ5LjQzIiB4Mj0iNDE4LjMxIiB5Mj0iNC4yOCI+PHN0b3Agb2Zmc2V0PSIwIiBzdG9wLWNvbG9yPSIjZTA5YjNkIi8+PHN0b3Agb2Zmc2V0PSIuMyIgc3RvcC1jb2xvcj0iI2M3NGM0ZCIvPjxzdG9wIG9mZnNldD0iLjYiIHN0b3AtY29sb3I9IiNjMjE5NzUiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiM3MDI0YzQiLz48L2xpbmVhckdyYWRpZW50PjxjaXJjbGUgY3g9IjQxOC4zMSIgY3k9IjEzNC4wNyIgcj0iMzQuMTUiIGZpbGw9InVybCgjQikiLz48L2c+PC9zdmc+" width="120" height="120" x="255" y="255"/></svg>`;

// ─── Template 2 — "Linkus Blue" ──────────────────────────────────────────────
// (Raw SVG to be supplied by the user in a future iteration — the dynamic
//  option preset in qr-custom-renderer.ts already reproduces its visual DNA:
//  solid #1977f2 circular dots, #0866ff rounded-square finder ring + inner
//  eye, white background, embedded Facebook "f" logo, white "Linkus" wordmark
//  below the QR.)
export const LINKUS_BLUE_RAW_SVG: string | null = null;

// ─── Helper: look up the raw SVG for a given style template ───────────────────
// Returns the verbatim source SVG string for showcase / "download original
// SVG" features, or null when no raw SVG is on file for that template.
export function getRawTemplateSvg(template: StyleTemplate): string | null {
  switch (template) {
    case 'follow-grad':
      return FOLLOW_GRAD_RAW_SVG;
    case 'linkus-blue':
      return LINKUS_BLUE_RAW_SVG;
    default:
      return null;
  }
}

// ─── Helper: trigger a browser download of the verbatim source SVG ───────────
// Lets the user save the EXACT, unmodified SVG that the template preset was
// derived from — "same to same, doesn't change". Returns true if a download
// was triggered, false if no raw SVG is on file for the given template.
export function downloadOriginalTemplateSvg(template: StyleTemplate): boolean {
  const svg = getRawTemplateSvg(template);
  if (!svg) return false;

  const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${template}-original.svg`;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  requestAnimationFrame(() => {
    setTimeout(() => {
      try { document.body.removeChild(link); } catch { /* already removed */ }
      URL.revokeObjectURL(url);
    }, 100);
  });
  return true;
}
