/**
 * QR Pattern Preview SVG Generator
 * ─────────────────────────────────────────────────────────────────────────────
 * Produces clean, crisp, high-contrast inline SVG previews for every
 * DotStyle, FinderStyle, and FinderInnerStyle.
 *
 * These previews are used in the CustomizeDownloadPanel selector grids
 * so users can SEE the actual shape they're picking — no more emoji icons.
 *
 * Design rules:
 *  - Black foreground (#0f172a — slate-900, slightly softer than pure black)
 *  - White background (#ffffff)
 *  - 40×40 viewBox for every preview
 *  - shape-rendering="geometricPrecision" on the root <svg>
 *  - Each preview is self-contained (no external CSS / classes)
 *  - Renders faithfully match the actual QR dot/eye/inner-eye rendering
 *    in qr-custom-renderer.ts (same proportions, same shapes)
 */

import type {
  DotStyle,
  FinderStyle,
  FinderInnerStyle,
} from '@/lib/customize-store';

// ─── Shared constants ────────────────────────────────────────────────────────

const FG = '#0f172a';   // slate-900 — soft black
const BG = '#ffffff';   // pure white
const SIZE = 40;        // viewBox size
const M = 4;            // outer margin
const INNER = SIZE - 2 * M; // drawable area = 32

const SVG_OPEN = `<svg viewBox="0 0 ${SIZE} ${SIZE}" width="${SIZE}" height="${SIZE}" xmlns="http://www.w3.org/2000/svg" shape-rendering="geometricPrecision">`;
const SVG_CLOSE = `</svg>`;

// ─── Small math helpers (mirrors qr-custom-renderer.ts) ──────────────────────

function starPoints(cx: number, cy: number, outerR: number, innerR: number, points: number): string {
  const pts: string[] = [];
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / points - Math.PI / 2;
    pts.push(`${(cx + Math.cos(angle) * r).toFixed(2)},${(cy + Math.sin(angle) * r).toFixed(2)}`);
  }
  return pts.join(' ');
}

function hexPoints(cx: number, cy: number, r: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 6; i++) {
    const angle = (i * Math.PI) / 3 - Math.PI / 6;
    pts.push(`${(cx + Math.cos(angle) * r).toFixed(2)},${(cy + Math.sin(angle) * r).toFixed(2)}`);
  }
  return pts.join(' ');
}

function octPoints(cx: number, cy: number, r: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4 - Math.PI / 8;
    pts.push(`${(cx + Math.cos(angle) * r).toFixed(2)},${(cy + Math.sin(angle) * r).toFixed(2)}`);
  }
  return pts.join(' ');
}

function pentPoints(cx: number, cy: number, r: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 5; i++) {
    const angle = (i * 2 * Math.PI) / 5 - Math.PI / 2;
    pts.push(`${(cx + Math.cos(angle) * r).toFixed(2)},${(cy + Math.sin(angle) * r).toFixed(2)}`);
  }
  return pts.join(' ');
}

function heartPath(cx: number, cy: number, size: number): string {
  const s = size;
  return `M${cx},${cy + s * 0.55} ` +
    `C${cx - s * 0.05},${cy + s * 0.35} ${cx - s * 0.65},${cy + s * 0.15} ${cx - s * 0.65},${cy - s * 0.1} ` +
    `C${cx - s * 0.65},${cy - s * 0.45} ${cx - s * 0.25},${cy - s * 0.55} ${cx},${cy - s * 0.25} ` +
    `C${cx + s * 0.25},${cy - s * 0.55} ${cx + s * 0.65},${cy - s * 0.45} ${cx + s * 0.65},${cy - s * 0.1} ` +
    `C${cx + s * 0.65},${cy + s * 0.15} ${cx + s * 0.05},${cy + s * 0.35} ${cx},${cy + s * 0.55} Z`;
}

function leafPath(cx: number, cy: number, radius: number): string {
  return `M${cx},${cy - radius} ` +
    `C${cx + radius * 0.65},${cy - radius} ${cx + radius},${cy - radius * 0.65} ${cx + radius},${cy} ` +
    `C${cx + radius},${cy + radius * 0.65} ${cx + radius * 0.65},${cy + radius} ${cx},${cy + radius} ` +
    `C${cx - radius * 0.65},${cy + radius} ${cx - radius},${cy + radius * 0.65} ${cx - radius},${cy} ` +
    `C${cx - radius},${cy - radius * 0.65} ${cx - radius * 0.65},${cy - radius} ${cx},${cy - radius} Z`;
}

function flowerPath(cx: number, cy: number, r: number, petals: number): string {
  let d = '';
  for (let i = 0; i < petals; i++) {
    const angle = (i * 2 * Math.PI) / petals;
    const nextAngle = ((i + 1) * 2 * Math.PI) / petals;
    const midAngle = (angle + nextAngle) / 2;
    const px1 = cx + Math.cos(angle) * r * 0.4;
    const py1 = cy + Math.sin(angle) * r * 0.4;
    const ox = cx + Math.cos(midAngle) * r;
    const oy = cy + Math.sin(midAngle) * r;
    const px2 = cx + Math.cos(nextAngle) * r * 0.4;
    const py2 = cy + Math.sin(nextAngle) * r * 0.4;
    if (i === 0) d += `M${px1.toFixed(2)},${py1.toFixed(2)} `;
    d += `Q${ox.toFixed(2)},${oy.toFixed(2)} ${px2.toFixed(2)},${py2.toFixed(2)} `;
  }
  d += 'Z';
  return d;
}

function squirclePoints(cx: number, cy: number, r: number): string {
  const n = 0.6;
  const steps = 32;
  const pts: string[] = [];
  for (let i = 0; i <= steps; i++) {
    const angle = (i / steps) * Math.PI * 2;
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);
    const sx = cx + Math.sign(cosA) * Math.pow(Math.abs(cosA), n) * r;
    const sy = cy + Math.sign(sinA) * Math.pow(Math.abs(sinA), n) * r;
    pts.push(`${sx.toFixed(2)},${sy.toFixed(2)}`);
  }
  return pts.join(' ');
}

function crescentPath(cx: number, cy: number, r: number): string {
  const ix = cx + r * 0.4;
  const ir = r * 0.65;
  return `M${(cx + Math.cos(-0.65 * Math.PI) * r).toFixed(2)},${(cy + Math.sin(-0.65 * Math.PI) * r).toFixed(2)} ` +
    `A${r},${r} 0 1 1 ${(cx + Math.cos(0.65 * Math.PI) * r).toFixed(2)},${(cy + Math.sin(0.65 * Math.PI) * r).toFixed(2)} ` +
    `A${ir},${ir} 0 1 0 ${(ix + Math.cos(-0.65 * Math.PI) * ir).toFixed(2)},${(cy + Math.sin(-0.65 * Math.PI) * ir).toFixed(2)} Z`;
}

function blobPath(cx: number, cy: number, outerR: number): string {
  const blobPoints = 8;
  let d = '';
  for (let i = 0; i < blobPoints; i++) {
    const angle = (i / blobPoints) * Math.PI * 2;
    const nextAngle = ((i + 1) / blobPoints) * Math.PI * 2;
    const midAngle = (angle + nextAngle) / 2;
    const variation = 0.92 + (((i * 7 + 3) % 5) / 5) * 0.16;
    const r1 = outerR * variation;
    const r2 = outerR * (0.92 + ((((i + 1) * 7 + 3) % 5) / 5) * 0.16);
    const cpR = outerR * 1.05;
    if (i === 0) {
      d += `M${(cx + Math.cos(angle) * r1).toFixed(2)},${(cy + Math.sin(angle) * r1).toFixed(2)} `;
    }
    d += `Q${(cx + Math.cos(midAngle) * cpR).toFixed(2)},${(cy + Math.sin(midAngle) * cpR).toFixed(2)} ${(cx + Math.cos(nextAngle) * r2).toFixed(2)},${(cy + Math.sin(nextAngle) * r2).toFixed(2)} `;
  }
  d += 'Z';
  return d;
}

function gemPoints(cx: number, cy: number, r: number): string {
  // 6-point elongated hexagon (crystal/gem shape)
  const pts: string[] = [
    `${cx},${cy - r}`,
    `${(cx + r * 0.6).toFixed(2)},${(cy - r * 0.3).toFixed(2)}`,
    `${(cx + r * 0.6).toFixed(2)},${(cy + r * 0.3).toFixed(2)}`,
    `${cx},${cy + r}`,
    `${(cx - r * 0.6).toFixed(2)},${(cy + r * 0.3).toFixed(2)}`,
    `${(cx - r * 0.6).toFixed(2)},${(cy - r * 0.3).toFixed(2)}`,
  ];
  return pts.join(' ');
}

function hexagramPath(cx: number, cy: number, r: number): string {
  // Star of David — two overlapping triangles
  const t1: string[] = [];
  const t2: string[] = [];
  for (let i = 0; i < 3; i++) {
    const a1 = (i * 2 * Math.PI) / 3 - Math.PI / 2;
    const a2 = a1 + Math.PI;
    t1.push(`${(cx + Math.cos(a1) * r).toFixed(2)},${(cy + Math.sin(a1) * r).toFixed(2)}`);
    t2.push(`${(cx + Math.cos(a2) * r).toFixed(2)},${(cy + Math.sin(a2) * r).toFixed(2)}`);
  }
  return `M${t1.join(' L')} Z M${t2.join(' L')} Z`;
}

function beveledSquarePath(x: number, y: number, s: number, bevel: number): string {
  return `M${x + bevel},${y} L${x + s - bevel},${y} L${x + s},${y + bevel} L${x + s},${y + s - bevel} L${x + s - bevel},${y + s} L${x + bevel},${y + s} L${x},${y + s - bevel} L${x},${y + bevel} Z`;
}

function shieldPath(x: number, y: number, s: number): string {
  const cx = x + s / 2;
  return `M${x + s * 0.15},${y} ` +
    `L${x + s * 0.85},${y} ` +
    `L${x + s},${y + s * 0.2} ` +
    `L${x + s},${y + s * 0.6} ` +
    `Q${cx},${y + s * 1.1} ${x},${y + s * 0.6} ` +
    `L${x},${y + s * 0.2} Z`;
}

function crossPath(x: number, y: number, s: number, t: number): string {
  const off = (s - t) / 2;
  return `M${x + off},${y} ` +
    `L${x + off + t},${y} ` +
    `L${x + off + t},${y + off} ` +
    `L${x + s},${y + off} ` +
    `L${x + s},${y + off + t} ` +
    `L${x + off + t},${y + off + t} ` +
    `L${x + off + t},${y + s} ` +
    `L${x + off},${y + s} ` +
    `L${x + off},${y + off + t} ` +
    `L${x},${y + off + t} ` +
    `L${x},${y + off} ` +
    `L${x + off},${y + off} Z`;
}

function dropPath(cx: number, cy: number, sz: number): string {
  return `M${cx},${cy - sz} ` +
    `C${cx + sz * 0.6},${cy - sz * 0.3} ${cx + sz * 0.7},${cy + sz * 0.3} ${cx},${cy + sz * 0.8} ` +
    `C${cx - sz * 0.7},${cy + sz * 0.3} ${cx - sz * 0.6},${cy - sz * 0.3} ${cx},${cy - sz} Z`;
}

function wavePath(cx: number, cy: number, r: number, leftX: number, rightX: number): string {
  return `M${leftX},${cy} Q${cx},${cy - r} ${rightX},${cy} Q${cx},${cy + r} ${leftX},${cy} Z`;
}

function gearPoints(cx: number, cy: number, outerR: number, innerR: number): string {
  const teeth = 6;
  const pts: string[] = [];
  for (let i = 0; i < teeth; i++) {
    const a1 = (i * 2 * Math.PI) / teeth;
    const a2 = ((i + 0.3) * 2 * Math.PI) / teeth;
    const a3 = ((i + 0.5) * 2 * Math.PI) / teeth;
    const a4 = ((i + 0.8) * 2 * Math.PI) / teeth;
    pts.push(`${(cx + Math.cos(a1) * innerR).toFixed(2)},${(cy + Math.sin(a1) * innerR).toFixed(2)}`);
    pts.push(`${(cx + Math.cos(a2) * outerR).toFixed(2)},${(cy + Math.sin(a2) * outerR).toFixed(2)}`);
    pts.push(`${(cx + Math.cos(a3) * outerR).toFixed(2)},${(cy + Math.sin(a3) * outerR).toFixed(2)}`);
    pts.push(`${(cx + Math.cos(a4) * innerR).toFixed(2)},${(cy + Math.sin(a4) * innerR).toFixed(2)}`);
  }
  return pts.join(' ');
}

// ═══════════════════════════════════════════════════════════════════════════════
// DOT STYLE PREVIEWS — render a 3×3 grid of the actual dot shape
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Build a 3×3 grid preview for a dot style.
 * Each cell is `cell` px wide; the dot fills ~80% of the cell.
 * Returns the inner SVG content (without the wrapping <svg> tag).
 */
function dotGridContent(style: DotStyle): string {
  const cell = INNER / 3;          // ~10.67
  const gap = cell * 0.10;         // 10% gap between dots
  const s = cell - gap;            // dot size
  const r = s / 2;
  const parts: string[] = [];

  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 3; col++) {
      // Skip center for visual variety? No — keep all 9 to show the pattern clearly.
      const x = M + col * cell + gap / 2;
      const y = M + row * cell + gap / 2;
      const cx = x + s / 2;
      const cy = y + s / 2;

      // Pattern (with rounded corners for outline / soft styles)
      switch (style) {
        case 'square':
          parts.push(`<rect x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${s.toFixed(2)}" height="${s.toFixed(2)}" fill="${FG}"/>`);
          break;
        case 'rounded':
          parts.push(`<rect x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${s.toFixed(2)}" height="${s.toFixed(2)}" rx="${(s * 0.25).toFixed(2)}" fill="${FG}"/>`);
          break;
        case 'circle':
          parts.push(`<circle cx="${cx.toFixed(2)}" cy="${cy.toFixed(2)}" r="${r.toFixed(2)}" fill="${FG}"/>`);
          break;
        case 'dot':
          parts.push(`<circle cx="${cx.toFixed(2)}" cy="${cy.toFixed(2)}" r="${(r * 0.7).toFixed(2)}" fill="${FG}"/>`);
          break;
        case 'square-outline':
          parts.push(`<rect x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${s.toFixed(2)}" height="${s.toFixed(2)}" rx="${(s * 0.08).toFixed(2)}" fill="none" stroke="${FG}" stroke-width="${(s * 0.22).toFixed(2)}"/>`);
          break;
        case 'circle-outline':
          parts.push(`<circle cx="${cx.toFixed(2)}" cy="${cy.toFixed(2)}" r="${(r * 0.82).toFixed(2)}" fill="none" stroke="${FG}" stroke-width="${(s * 0.22).toFixed(2)}"/>`);
          break;
        case 'diamond-outline':
          parts.push(`<polygon points="${cx},${(y + s * 0.1).toFixed(2)} ${(x + s * 0.9).toFixed(2)},${cy} ${cx},${(y + s * 0.9).toFixed(2)} ${(x + s * 0.1).toFixed(2)},${cy}" fill="none" stroke="${FG}" stroke-width="${(s * 0.2).toFixed(2)}"/>`);
          break;
        case 'star-outline': {
          const pts = starPoints(cx, cy, r * 0.95, r * 0.45, 5);
          parts.push(`<polygon points="${pts}" fill="none" stroke="${FG}" stroke-width="${(s * 0.18).toFixed(2)}" stroke-linejoin="round"/>`);
          break;
        }
        case 'triangle-outline': {
          const half = r * 0.95;
          const pts = `${cx},${(cy - half).toFixed(2)} ${(cx + half).toFixed(2)},${(cy + half).toFixed(2)} ${(cx - half).toFixed(2)},${(cy + half).toFixed(2)}`;
          parts.push(`<polygon points="${pts}" fill="none" stroke="${FG}" stroke-width="${(s * 0.18).toFixed(2)}" stroke-linejoin="round"/>`);
          break;
        }
        case 'rhombus-outline': {
          // Thin rhombus outline
          const pts = `${cx},${(y + s * 0.1).toFixed(2)} ${(x + s * 0.9).toFixed(2)},${cy} ${cx},${(y + s * 0.9).toFixed(2)} ${(x + s * 0.1).toFixed(2)},${cy}`;
          parts.push(`<polygon points="${pts}" fill="none" stroke="${FG}" stroke-width="${(s * 0.18).toFixed(2)}" stroke-linejoin="round"/>`);
          break;
        }
        case 'arrow-outline': {
          // Outlined upward arrow
          const half = r * 0.95;
          const headH = s * 0.5;
          const stemW = s * 0.3;
          const pts = `${cx},${(cy - half).toFixed(2)} ${(cx + half).toFixed(2)},${(cy - half + headH).toFixed(2)} ${(cx + stemW / 2).toFixed(2)},${(cy - half + headH).toFixed(2)} ${(cx + stemW / 2).toFixed(2)},${(cy + half).toFixed(2)} ${(cx - stemW / 2).toFixed(2)},${(cy + half).toFixed(2)} ${(cx - stemW / 2).toFixed(2)},${(cy - half + headH).toFixed(2)} ${(cx - half).toFixed(2)},${(cy - half + headH).toFixed(2)}`;
          parts.push(`<polygon points="${pts}" fill="none" stroke="${FG}" stroke-width="${(s * 0.16).toFixed(2)}" stroke-linejoin="round"/>`);
          break;
        }
        case 'cube-outline': {
          // Isometric cube outline
          const w = s * 0.42;
          const h = s * 0.24;
          const x1 = cx - w;
          const x2 = cx;
          const x3 = cx + w;
          const y1 = cy - h * 1.2;
          const y2 = cy - h * 0.2;
          const y3 = cy + h * 0.8;
          const y4 = cy + h * 1.8;
          const pts = `${x1},${y2} ${x2},${y1} ${x3},${y2} ${x3},${y4} ${x2},${y3 + h} ${x1},${y4}`;
          parts.push(`<polygon points="${pts}" fill="none" stroke="${FG}" stroke-width="${(s * 0.14).toFixed(2)}" stroke-linejoin="round"/>`);
          parts.push(`<line x1="${x1}" y1="${y2}" x2="${x2}" y2="${y3 + h}" stroke="${FG}" stroke-width="${(s * 0.14).toFixed(2)}"/>`);
          parts.push(`<line x1="${x3}" y1="${y2}" x2="${x2}" y2="${y3 + h}" stroke="${FG}" stroke-width="${(s * 0.14).toFixed(2)}"/>`);
          parts.push(`<line x1="${x2}" y1="${y1}" x2="${x2}" y2="${y3 + h}" stroke="${FG}" stroke-width="${(s * 0.14).toFixed(2)}"/>`);
          break;
        }
        case 'drop':
          parts.push(`<path d="${dropPath(cx, cy + s * 0.05, s * 0.5)}" fill="${FG}"/>`);
          break;
        case 'capsule':
          parts.push(`<rect x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${s.toFixed(2)}" height="${s.toFixed(2)}" rx="${(s / 2).toFixed(2)}" fill="${FG}"/>`);
          break;
        case 'rounded-extra':
          parts.push(`<rect x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${s.toFixed(2)}" height="${s.toFixed(2)}" rx="${(s * 0.4).toFixed(2)}" fill="${FG}"/>`);
          break;
        case 'bubble':
          // Soft bubble — circle with a tiny highlight
          parts.push(`<circle cx="${cx.toFixed(2)}" cy="${cy.toFixed(2)}" r="${(r * 0.95).toFixed(2)}" fill="${FG}"/>`);
          parts.push(`<circle cx="${(cx - r * 0.3).toFixed(2)}" cy="${(cy - r * 0.3).toFixed(2)}" r="${(r * 0.25).toFixed(2)}" fill="${BG}" opacity="0.55"/>`);
          break;
        case 'squircle':
          parts.push(`<polygon points="${squirclePoints(cx, cy, r * 0.98)}" fill="${FG}"/>`);
          break;
        case 'wave':
          parts.push(`<path d="${wavePath(cx, cy, r, x, x + s)}" fill="${FG}"/>`);
          break;
        case 'leaf':
          parts.push(`<path d="${leafPath(cx, cy, r * 0.98)}" fill="${FG}"/>`);
          break;
        case 'diamond':
          parts.push(`<polygon points="${cx},${y.toFixed(2)} ${(x + s).toFixed(2)},${cy} ${cx},${(y + s).toFixed(2)} ${x.toFixed(2)},${cy}" fill="${FG}"/>`);
          break;
        case 'hexagon':
          parts.push(`<polygon points="${hexPoints(cx, cy, r * 0.98)}" fill="${FG}"/>`);
          break;
        case 'hexagon-outline':
          parts.push(`<polygon points="${hexPoints(cx, cy, r * 0.92)}" fill="none" stroke="${FG}" stroke-width="${(s * 0.18).toFixed(2)}" stroke-linejoin="round"/>`);
          break;
        case 'hex-dot': {
          // 7-dot hexagonal cluster
          const cr = r * 0.32;
          parts.push(`<circle cx="${cx.toFixed(2)}" cy="${cy.toFixed(2)}" r="${cr.toFixed(2)}" fill="${FG}"/>`);
          for (let i = 0; i < 6; i++) {
            const a = (i * Math.PI) / 3 - Math.PI / 6;
            const dx = cx + Math.cos(a) * r * 0.55;
            const dy = cy + Math.sin(a) * r * 0.55;
            parts.push(`<circle cx="${dx.toFixed(2)}" cy="${dy.toFixed(2)}" r="${cr.toFixed(2)}" fill="${FG}"/>`);
          }
          break;
        }
        case 'pentagon':
          parts.push(`<polygon points="${pentPoints(cx, cy, r * 0.98)}" fill="${FG}"/>`);
          break;
        case 'octagon':
          parts.push(`<polygon points="${octPoints(cx, cy, r * 0.98)}" fill="${FG}"/>`);
          break;
        case 'parallelogram':
          parts.push(`<polygon points="${(x + s * 0.2).toFixed(2)},${y.toFixed(2)} ${(x + s).toFixed(2)},${y.toFixed(2)} ${(x + s * 0.8).toFixed(2)},${(y + s).toFixed(2)} ${x.toFixed(2)},${(y + s).toFixed(2)}" fill="${FG}"/>`);
          break;
        case 'pixel': {
          const ps = s / 2 - s * 0.04;
          const off = s * 0.04;
          parts.push(`<rect x="${(x + off).toFixed(2)}" y="${(y + off).toFixed(2)}" width="${ps.toFixed(2)}" height="${ps.toFixed(2)}" fill="${FG}"/>`);
          parts.push(`<rect x="${(x + s / 2 + off).toFixed(2)}" y="${(y + off).toFixed(2)}" width="${ps.toFixed(2)}" height="${ps.toFixed(2)}" fill="${FG}"/>`);
          parts.push(`<rect x="${(x + off).toFixed(2)}" y="${(y + s / 2 + off).toFixed(2)}" width="${ps.toFixed(2)}" height="${ps.toFixed(2)}" fill="${FG}"/>`);
          parts.push(`<rect x="${(x + s / 2 + off).toFixed(2)}" y="${(y + s / 2 + off).toFixed(2)}" width="${ps.toFixed(2)}" height="${ps.toFixed(2)}" fill="${FG}"/>`);
          break;
        }
        case 'pill-h':
          parts.push(`<rect x="${x.toFixed(2)}" y="${(y + s * 0.25).toFixed(2)}" width="${s.toFixed(2)}" height="${(s * 0.5).toFixed(2)}" rx="${(s * 0.25).toFixed(2)}" fill="${FG}"/>`);
          break;
        case 'heart':
          parts.push(`<path d="${heartPath(cx, cy + r * 0.05, r * 0.95)}" fill="${FG}"/>`);
          break;
        case 'heart-outline':
          parts.push(`<path d="${heartPath(cx, cy + r * 0.05, r * 0.85)}" fill="none" stroke="${FG}" stroke-width="${(s * 0.18).toFixed(2)}" stroke-linejoin="round"/>`);
          break;
        case 'flower':
          parts.push(`<path d="${flowerPath(cx, cy, r * 0.98, 5)}" fill="${FG}"/>`);
          break;
        case 'pin': {
          // Map pin: circle on top, triangle pointer below
          const headR = r * 0.55;
          parts.push(`<circle cx="${cx.toFixed(2)}" cy="${(cy - r * 0.15).toFixed(2)}" r="${headR.toFixed(2)}" fill="${FG}"/>`);
          parts.push(`<polygon points="${(cx - headR * 0.5).toFixed(2)},${(cy + r * 0.1).toFixed(2)} ${(cx + headR * 0.5).toFixed(2)},${(cy + r * 0.1).toFixed(2)} ${cx.toFixed(2)},${(cy + r * 0.95).toFixed(2)}" fill="${FG}"/>`);
          break;
        }
        case 'crescent':
          parts.push(`<path d="${crescentPath(cx, cy, r * 0.98)}" fill="${FG}"/>`);
          break;
        case 'gear':
          parts.push(`<polygon points="${gearPoints(cx, cy, r * 0.98, r * 0.55)}" fill="${FG}"/>`);
          break;
        case 'crystal':
          parts.push(`<polygon points="${gemPoints(cx, cy, r * 0.98)}" fill="${FG}"/>`);
          break;
        case 'shield-mini':
          parts.push(`<path d="${shieldPath(x, y, s)}" fill="${FG}"/>`);
          break;
        case 'dot-tail': {
          // Circle + small trailing dot
          parts.push(`<circle cx="${(cx - r * 0.15).toFixed(2)}" cy="${(cy - r * 0.15).toFixed(2)}" r="${(r * 0.75).toFixed(2)}" fill="${FG}"/>`);
          parts.push(`<circle cx="${(cx + r * 0.5).toFixed(2)}" cy="${(cy + r * 0.5).toFixed(2)}" r="${(r * 0.22).toFixed(2)}" fill="${FG}"/>`);
          break;
        }
        case 'ring-dot':
          parts.push(`<circle cx="${cx.toFixed(2)}" cy="${cy.toFixed(2)}" r="${(r * 0.85).toFixed(2)}" fill="none" stroke="${FG}" stroke-width="${(r * 0.32).toFixed(2)}"/>`);
          parts.push(`<circle cx="${cx.toFixed(2)}" cy="${cy.toFixed(2)}" r="${(r * 0.25).toFixed(2)}" fill="${FG}"/>`);
          break;
        case 'dots-grid': {
          // 3x3 grid of tiny dots inside the cell
          const gr = r * 0.18;
          for (let i = -1; i <= 1; i++) {
            for (let j = -1; j <= 1; j++) {
              parts.push(`<circle cx="${(cx + i * r * 0.45).toFixed(2)}" cy="${(cy + j * r * 0.45).toFixed(2)}" r="${gr.toFixed(2)}" fill="${FG}"/>`);
            }
          }
          break;
        }
        case 'semicircle':
          parts.push(`<path d="M${x.toFixed(2)},${cy.toFixed(2)} A${r.toFixed(2)},${r.toFixed(2)} 0 0 1 ${(x + s).toFixed(2)},${cy.toFixed(2)} Z" fill="${FG}"/>`);
          break;
        case 'arc': {
          // Quarter arc / corner
          parts.push(`<path d="M${x.toFixed(2)},${(y + s).toFixed(2)} L${x.toFixed(2)},${y.toFixed(2)} A${s.toFixed(2)},${s.toFixed(2)} 0 0 1 ${(x + s).toFixed(2)},${(y + s).toFixed(2)} Z" fill="${FG}"/>`);
          break;
        }
        case 'mixed-dot': {
          // Mix: circle, square, diamond in 3x3 — just show one mixed cell with 3 shapes
          parts.push(`<circle cx="${(cx - r * 0.3).toFixed(2)}" cy="${(cy - r * 0.3).toFixed(2)}" r="${(r * 0.4).toFixed(2)}" fill="${FG}"/>`);
          parts.push(`<rect x="${(x + s * 0.55).toFixed(2)}" y="${y.toFixed(2)}" width="${(s * 0.4).toFixed(2)}" height="${(s * 0.4).toFixed(2)}" fill="${FG}"/>`);
          parts.push(`<polygon points="${cx},${(cy + r * 0.4).toFixed(2)} ${(cx + r * 0.4).toFixed(2)},${(cy + r * 0.9).toFixed(2)} ${(cx - r * 0.4).toFixed(2)},${(cy + r * 0.9).toFixed(2)}" fill="${FG}"/>`);
          break;
        }
        // ── NEW: 24 Premium Patterns ──
        case 'star':
          parts.push(`<polygon points="${starPoints(cx, cy, r * 0.98, r * 0.45, 5)}" fill="${FG}"/>`);
          break;
        case 'cross':
          parts.push(`<path d="${crossPath(x, y, s, s * 0.35)}" fill="${FG}"/>`);
          break;
        case 'plus':
          // Thicker plus
          parts.push(`<path d="${crossPath(x, y, s, s * 0.42)}" fill="${FG}"/>`);
          break;
        case 'x': {
          // X shape (two crossed bars)
          const sw = s * 0.28;
          const ang = Math.PI / 4;
          const len = s * 0.95;
          for (const sign of [-1, 1]) {
            const ax = cx - Math.cos(ang) * len / 2 * sign;
            const ay = cy - Math.sin(ang) * len / 2 * sign;
            const bx = cx + Math.cos(ang) * len / 2 * sign;
            const by = cy + Math.sin(ang) * len / 2 * sign;
            parts.push(`<line x1="${ax.toFixed(2)}" y1="${ay.toFixed(2)}" x2="${bx.toFixed(2)}" y2="${by.toFixed(2)}" stroke="${FG}" stroke-width="${sw.toFixed(2)}" stroke-linecap="round"/>`);
          }
          break;
        }
        case 'blob':
          parts.push(`<path d="${blobPath(cx, cy, r * 0.98)}" fill="${FG}"/>`);
          break;
        case 'lego': {
          // Lego brick: square + small circle stud on top
          parts.push(`<rect x="${x.toFixed(2)}" y="${(y + s * 0.15).toFixed(2)}" width="${s.toFixed(2)}" height="${(s * 0.85).toFixed(2)}" rx="${(s * 0.1).toFixed(2)}" fill="${FG}"/>`);
          parts.push(`<circle cx="${cx.toFixed(2)}" cy="${(cy - s * 0.1).toFixed(2)}" r="${(s * 0.18).toFixed(2)}" fill="${FG}"/>`);
          break;
        }
        case 'ribbon': {
          // Ribbon shape — bow tie
          parts.push(`<polygon points="${x.toFixed(2)},${cy.toFixed(2)} ${cx.toFixed(2)},${y.toFixed(2)} ${(x + s).toFixed(2)},${cy.toFixed(2)} ${cx.toFixed(2)},${(y + s).toFixed(2)}" fill="${FG}"/>`);
          break;
        }
        case 'sparkle': {
          // 4-point sparkle star
          const pts = starPoints(cx, cy, r * 1.0, r * 0.2, 4);
          parts.push(`<polygon points="${pts}" fill="${FG}"/>`);
          break;
        }
        case 'triangle': {
          const half = r * 0.98;
          const pts = `${cx},${(cy - half).toFixed(2)} ${(cx + half).toFixed(2)},${(cy + half).toFixed(2)} ${(cx - half).toFixed(2)},${(cy + half).toFixed(2)}`;
          parts.push(`<polygon points="${pts}" fill="${FG}"/>`);
          break;
        }
        case 'honeycomb': {
          // Hexagonal honeycomb — outline hexagon
          parts.push(`<polygon points="${hexPoints(cx, cy, r * 0.95)}" fill="none" stroke="${FG}" stroke-width="${(s * 0.22).toFixed(2)}" stroke-linejoin="round"/>`);
          break;
        }
        case 'rhombus': {
          // Thin diamond
          const pts = `${cx},${y.toFixed(2)} ${(x + s * 0.7).toFixed(2)},${cy} ${cx},${(y + s).toFixed(2)} ${(x + s * 0.3).toFixed(2)},${cy}`;
          parts.push(`<polygon points="${pts}" fill="${FG}"/>`);
          break;
        }
        case 'arrow': {
          // Upward arrow
          const half = r * 0.98;
          const headH = s * 0.55;
          const stemW = s * 0.32;
          const pts = `${cx},${(cy - half).toFixed(2)} ${(cx + half).toFixed(2)},${(cy - half + headH).toFixed(2)} ${(cx + stemW / 2).toFixed(2)},${(cy - half + headH).toFixed(2)} ${(cx + stemW / 2).toFixed(2)},${(cy + half).toFixed(2)} ${(cx - stemW / 2).toFixed(2)},${(cy + half).toFixed(2)} ${(cx - stemW / 2).toFixed(2)},${(cy - half + headH).toFixed(2)} ${(cx - half).toFixed(2)},${(cy - half + headH).toFixed(2)}`;
          parts.push(`<polygon points="${pts}" fill="${FG}"/>`);
          break;
        }
        case 'circuit': {
          // Circuit node: small square + 4 lines extending out
          const sq = s * 0.4;
          parts.push(`<rect x="${(cx - sq / 2).toFixed(2)}" y="${(cy - sq / 2).toFixed(2)}" width="${sq.toFixed(2)}" height="${sq.toFixed(2)}" fill="${FG}"/>`);
          const ext = s * 0.42;
          const sw = s * 0.08;
          parts.push(`<line x1="${cx.toFixed(2)}" y1="${(cy - sq / 2).toFixed(2)}" x2="${cx.toFixed(2)}" y2="${(cy - ext).toFixed(2)}" stroke="${FG}" stroke-width="${sw.toFixed(2)}"/>`);
          parts.push(`<line x1="${cx.toFixed(2)}" y1="${(cy + sq / 2).toFixed(2)}" x2="${cx.toFixed(2)}" y2="${(cy + ext).toFixed(2)}" stroke="${FG}" stroke-width="${sw.toFixed(2)}"/>`);
          parts.push(`<line x1="${(cx - sq / 2).toFixed(2)}" y1="${cy.toFixed(2)}" x2="${(cx - ext).toFixed(2)}" y2="${cy.toFixed(2)}" stroke="${FG}" stroke-width="${sw.toFixed(2)}"/>`);
          parts.push(`<line x1="${(cx + sq / 2).toFixed(2)}" y1="${cy.toFixed(2)}" x2="${(cx + ext).toFixed(2)}" y2="${cy.toFixed(2)}" stroke="${FG}" stroke-width="${sw.toFixed(2)}"/>`);
          // Tiny endpoint dots
          parts.push(`<circle cx="${cx.toFixed(2)}" cy="${(cy - ext).toFixed(2)}" r="${(sw * 0.9).toFixed(2)}" fill="${FG}"/>`);
          parts.push(`<circle cx="${cx.toFixed(2)}" cy="${(cy + ext).toFixed(2)}" r="${(sw * 0.9).toFixed(2)}" fill="${FG}"/>`);
          parts.push(`<circle cx="${(cx - ext).toFixed(2)}" cy="${cy.toFixed(2)}" r="${(sw * 0.9).toFixed(2)}" fill="${FG}"/>`);
          parts.push(`<circle cx="${(cx + ext).toFixed(2)}" cy="${cy.toFixed(2)}" r="${(sw * 0.9).toFixed(2)}" fill="${FG}"/>`);
          break;
        }
        case 'network': {
          // 4 nodes connected to center
          const nodeR = r * 0.22;
          const arms = 4;
          const sw = s * 0.08;
          for (let i = 0; i < arms; i++) {
            const a = (i * Math.PI) / 2;
            const dx = cx + Math.cos(a) * r * 0.75;
            const dy = cy + Math.sin(a) * r * 0.75;
            parts.push(`<line x1="${cx.toFixed(2)}" y1="${cy.toFixed(2)}" x2="${dx.toFixed(2)}" y2="${dy.toFixed(2)}" stroke="${FG}" stroke-width="${sw.toFixed(2)}"/>`);
            parts.push(`<circle cx="${dx.toFixed(2)}" cy="${dy.toFixed(2)}" r="${nodeR.toFixed(2)}" fill="${FG}"/>`);
          }
          parts.push(`<circle cx="${cx.toFixed(2)}" cy="${cy.toFixed(2)}" r="${(nodeR * 1.2).toFixed(2)}" fill="${FG}"/>`);
          break;
        }
        case 'node': {
          // Single node with 3 connection stubs
          const nodeR = r * 0.45;
          const sw = s * 0.1;
          parts.push(`<line x1="${cx.toFixed(2)}" y1="${(cy - r * 0.9).toFixed(2)}" x2="${cx.toFixed(2)}" y2="${(cy - nodeR).toFixed(2)}" stroke="${FG}" stroke-width="${sw.toFixed(2)}"/>`);
          parts.push(`<line x1="${(cx - r * 0.9).toFixed(2)}" y1="${cy.toFixed(2)}" x2="${(cx - nodeR).toFixed(2)}" y2="${cy.toFixed(2)}" stroke="${FG}" stroke-width="${sw.toFixed(2)}"/>`);
          parts.push(`<line x1="${(cx + r * 0.5).toFixed(2)}" y1="${(cy + r * 0.5).toFixed(2)}" x2="${(cx + nodeR * 0.7).toFixed(2)}" y2="${(cy + nodeR * 0.7).toFixed(2)}" stroke="${FG}" stroke-width="${sw.toFixed(2)}"/>`);
          parts.push(`<circle cx="${cx.toFixed(2)}" cy="${cy.toFixed(2)}" r="${nodeR.toFixed(2)}" fill="${FG}"/>`);
          break;
        }
        case 'cube': {
          // Isometric filled cube
          const w = s * 0.42;
          const h = s * 0.24;
          const x1 = cx - w;
          const x2 = cx;
          const x3 = cx + w;
          const y1 = cy - h * 1.2;
          const y2 = cy - h * 0.2;
          const y3 = cy + h * 0.8;
          const y4 = cy + h * 1.8;
          // Top face
          parts.push(`<polygon points="${x1},${y2} ${x2},${y1} ${x3},${y2} ${x2},${y3 + h - h * 1.6}" fill="${FG}"/>`);
          // Left face
          parts.push(`<polygon points="${x1},${y2} ${x2},${y3 + h - h * 1.6} ${x2},${y3 + h} ${x1},${y4}" fill="${FG}" opacity="0.75"/>`);
          // Right face
          parts.push(`<polygon points="${x3},${y2} ${x2},${y3 + h - h * 1.6} ${x2},${y3 + h} ${x3},${y4}" fill="${FG}" opacity="0.5"/>`);
          // Outline for clarity
          parts.push(`<polygon points="${x1},${y2} ${x2},${y1} ${x3},${y2} ${x3},${y4} ${x2},${y3 + h} ${x1},${y4}" fill="none" stroke="${FG}" stroke-width="${(s * 0.06).toFixed(2)}" stroke-linejoin="round"/>`);
          parts.push(`<line x1="${x2}" y1="${y1}" x2="${x2}" y2="${y3 + h}" stroke="${FG}" stroke-width="${(s * 0.06).toFixed(2)}"/>`);
          break;
        }
        case 'lotus': {
          // 3-petal lotus — bottom-up petals
          const petalR = r * 0.55;
          parts.push(`<path d="${flowerPath(cx, cy + r * 0.15, r * 0.95, 3)}" fill="${FG}"/>`);
          // Side petals
          parts.push(`<ellipse cx="${(cx - r * 0.4).toFixed(2)}" cy="${(cy + r * 0.2).toFixed(2)}" rx="${petalR.toFixed(2)}" ry="${(petalR * 0.55).toFixed(2)}" fill="${FG}" transform="rotate(-30 ${(cx - r * 0.4).toFixed(2)} ${(cy + r * 0.2).toFixed(2)})"/>`);
          parts.push(`<ellipse cx="${(cx + r * 0.4).toFixed(2)}" cy="${(cy + r * 0.2).toFixed(2)}" rx="${petalR.toFixed(2)}" ry="${(petalR * 0.55).toFixed(2)}" fill="${FG}" transform="rotate(30 ${(cx + r * 0.4).toFixed(2)} ${(cy + r * 0.2).toFixed(2)})"/>`);
          break;
        }
        case 'gem': {
          // Gem cut: top trapezoid + bottom triangle
          const topW = r * 0.95;
          const botW = r * 0.6;
          const topY = cy - r * 0.55;
          const midY = cy - r * 0.05;
          const botY = cy + r * 0.9;
          const pts = `${(cx - topW).toFixed(2)},${topY.toFixed(2)} ${(cx + topW).toFixed(2)},${topY.toFixed(2)} ${(cx + botW).toFixed(2)},${midY.toFixed(2)} ${(cx + r * 0.05).toFixed(2)},${botY.toFixed(2)} ${(cx - r * 0.05).toFixed(2)},${botY.toFixed(2)} ${(cx - botW).toFixed(2)},${midY.toFixed(2)}`;
          parts.push(`<polygon points="${pts}" fill="${FG}"/>`);
          break;
        }
        case 'petal': {
          // Single teardrop petal
          parts.push(`<path d="${dropPath(cx, cy, r * 0.95)}" fill="${FG}"/>`);
          break;
        }
        // ── NEW: Latest Patterns (from user SVG references) ──
        case 'gapped-square': {
          // Small centered square at ~60% with visible gap (No1-5 SVGs)
          const gs = s * 0.60;
          const go = (s - gs) / 2;
          parts.push(`<rect x="${(x + go).toFixed(2)}" y="${(y + go).toFixed(2)}" width="${gs.toFixed(2)}" height="${gs.toFixed(2)}" fill="${FG}"/>`);
          break;
        }
        case 'maze': {
          // Connected/merging squares — full cell + slight overflow so adjacent
          // dots visually merge into maze-like paths (No6a SVG)
          const over = s * 0.06;
          parts.push(`<rect x="${(x - over).toFixed(2)}" y="${(y - over).toFixed(2)}" width="${(s + 2 * over).toFixed(2)}" height="${(s + 2 * over).toFixed(2)}" fill="${FG}"/>`);
          break;
        }
        case 'rounded-block': {
          // Rounded square with ~20% corner radius (No6b SVG)
          parts.push(`<rect x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${s.toFixed(2)}" height="${s.toFixed(2)}" rx="${(s * 0.20).toFixed(2)}" fill="${FG}"/>`);
          break;
        }
        case 'checkerboard': {
          // Alternating big/small squares by (row+col) parity — checkerboard texture
          // from the user's "no2" SVG (full squares at alternating diagonal positions).
          // Even parity = full-size square; odd parity = ~50% centered square.
          if ((row + col) % 2 === 0) {
            parts.push(`<rect x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${s.toFixed(2)}" height="${s.toFixed(2)}" fill="${FG}"/>`);
          } else {
            const cs = s * 0.50;
            const co = (s - cs) / 2;
            parts.push(`<rect x="${(x + co).toFixed(2)}" y="${(y + co).toFixed(2)}" width="${cs.toFixed(2)}" height="${cs.toFixed(2)}" fill="${FG}"/>`);
          }
          break;
        }
        case 'soft-square': {
          // Pillow-soft rounded square at ~98% cell with ~45% corner radius
          // (SVG Repo CC0 QR illustration). Very soft/pillow look — clearly more
          // rounded than rounded-block (20%) and 'rounded' (30% baseline).
          const ssb = s * 0.98;
          const sso = (s - ssb) / 2;
          parts.push(`<rect x="${(x + sso).toFixed(2)}" y="${(y + sso).toFixed(2)}" width="${ssb.toFixed(2)}" height="${ssb.toFixed(2)}" rx="${(ssb * 0.45).toFixed(2)}" fill="${FG}"/>`);
          break;
        }
        case 'l-corner': {
          // L-shaped/corner-bracket module — each dot is an L (right-angle bracket)
          // with one quadrant removed. Orientation rotates by (row+col) parity so
          // adjacent dots interlock. From the user's "no1" SVG (L-shaped polygons).
          // Arm thickness ~55% of cell; the missing quadrant is the top-right (base),
          // rotated 90°/180°/270° by parity for variety + interlock.
          const a = s * 0.55;          // arm thickness
          const ox = x, oy = y;        // cell origin
          const ex = x + s, ey = y + s; // cell end
          // Base L = full cell minus the TOP-RIGHT quadrant (an L opening to TR).
          // pts (TL, TR, TR-cut, cut, cut-BR, BR, BL) → clockwise.
          const base = `${ox},${oy} ${ex},${oy} ${ex},${oy + a} ${ox + a},${oy + a} ${ox + a},${ey} ${ox},${ey}`;
          const rot = (row + col) % 4;
          const cx = x + s / 2, cy = y + s / 2;
          const deg = rot * 90;
          parts.push(`<polygon points="${base}" fill="${FG}" transform="rotate(${deg} ${cx.toFixed(2)} ${cy.toFixed(2)})"/>`);
          break;
        }
        default:
          // Fallback: solid square
          parts.push(`<rect x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${s.toFixed(2)}" height="${s.toFixed(2)}" fill="${FG}"/>`);
          break;
      }
    }
  }
  return parts.join('');
}

/**
 * Generate a clean SVG preview for a DotStyle — 3×3 grid of the actual dot shape.
 */
export function dotPreviewSvg(style: DotStyle): string {
  return `${SVG_OPEN}<rect x="0" y="0" width="${SIZE}" height="${SIZE}" fill="${BG}"/>${dotGridContent(style)}${SVG_CLOSE}`;
}

// ═══════════════════════════════════════════════════════════════════════════════
// FINDER (EYE FRAME) PREVIEWS — render the actual eye frame at preview scale
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Build the inner SVG content for a finder (eye frame) preview.
 * The preview is a 7×7 module eye drawn in the 32×32 drawable area.
 * Module size = 32/7 ≈ 4.57.
 */
function finderContent(style: FinderStyle): string {
  // 7-module eye
  const modules = 7;
  const moduleSize = INNER / modules;  // ~4.57
  const px = M;
  const py = M;
  const fullSize = moduleSize * modules;
  const cx = px + fullSize / 2;
  const cy = py + fullSize / 2;
  const outerR = fullSize / 2;
  const gapR = (fullSize - 2 * moduleSize) / 2;
  const innerSize = 3 * moduleSize;
  const innerX = px + 2 * moduleSize;
  const innerY = py + 2 * moduleSize;
  const innerCx = cx;
  const innerCy = cy;
  const innerR = innerSize / 2;

  // Helper: build an evenodd ring path with two rects
  const rectRing = (x: number, y: number, s: number, ms: number, rx = 0): string => {
    const innerS = s - 2 * ms;
    if (rx > 0) {
      // Rounded rect ring (approximated with rounded corners)
      return `M${x + rx},${y} h${s - 2 * rx} a${rx},${rx} 0 0 1 ${rx},${rx} v${s - 2 * rx} a${rx},${rx} 0 0 1 ${-rx},${rx} h${-(s - 2 * rx)} a${rx},${rx} 0 0 1 ${-rx},${-rx} v${-(s - 2 * rx)} a${rx},${rx} 0 0 1 ${rx},${-rx} z ` +
             `M${x + ms + rx},${y + ms} h${innerS - 2 * rx} a${rx},${rx} 0 0 0 ${-rx},${rx} v${innerS - 2 * rx} a${rx},${rx} 0 0 0 ${rx},${rx} h${innerS - 2 * rx} a${rx},${rx} 0 0 0 ${rx},${-rx} v${-(innerS - 2 * rx)} a${rx},${rx} 0 0 0 ${-rx},${-rx} z`;
    }
    return `M${x},${y} h${s} v${s} h${-s} z M${x + ms},${y + ms} h${innerS} v${innerS} h${-innerS} z`;
  };

  // Helper: default inner eye (square) for previews
  const innerSquare = `<rect x="${innerX.toFixed(2)}" y="${innerY.toFixed(2)}" width="${innerSize.toFixed(2)}" height="${innerSize.toFixed(2)}" fill="${FG}"/>`;

  switch (style) {
    case 'square':
      return `<path fill-rule="evenodd" d="${rectRing(px, py, fullSize, moduleSize)}" fill="${FG}"/>${innerSquare}`;
    case 'rounded': {
      const rx = moduleSize * 0.4;
      return `<path fill-rule="evenodd" d="${rectRing(px, py, fullSize, moduleSize, rx)}" fill="${FG}"/>` +
             `<rect x="${innerX.toFixed(2)}" y="${innerY.toFixed(2)}" width="${innerSize.toFixed(2)}" height="${innerSize.toFixed(2)}" rx="${(moduleSize * 0.25).toFixed(2)}" fill="${FG}"/>`;
    }
    case 'circle':
      return `<path fill-rule="evenodd" d="M${cx},${cy - outerR} a${outerR},${outerR} 0 1 1 0,${2 * outerR} a${outerR},${outerR} 0 1 1 0,${-2 * outerR} z M${cx},${cy - gapR} a${gapR},${gapR} 0 1 0 0,${2 * gapR} a${gapR},${gapR} 0 1 0 0,${-2 * gapR} z" fill="${FG}"/>` +
             `<circle cx="${innerCx.toFixed(2)}" cy="${innerCy.toFixed(2)}" r="${innerR.toFixed(2)}" fill="${FG}"/>`;
    case 'leaf':
      return `<path fill-rule="evenodd" d="${leafPath(cx, cy, outerR)} ${leafPath(cx, cy, gapR)}" fill="${FG}"/>` +
             `<path d="${leafPath(innerCx, innerCy, innerR)}" fill="${FG}"/>`;
    case 'dot': {
      // Ring of dots on the 7×7 perimeter (24 dots — 8 per side, no shared corners)
      const parts: string[] = [];
      const dotR = moduleSize * 0.5;
      const drawDot = (mx: number, my: number) =>
        `<circle cx="${(px + (mx + 0.5) * moduleSize).toFixed(2)}" cy="${(py + (my + 0.5) * moduleSize).toFixed(2)}" r="${dotR.toFixed(2)}" fill="${FG}"/>`;
      for (let i = 0; i < 7; i++) { parts.push(drawDot(i, 0)); parts.push(drawDot(i, 6)); }
      for (let i = 1; i < 6; i++) { parts.push(drawDot(0, i)); parts.push(drawDot(6, i)); }
      parts.push(innerSquare);
      return parts.join('');
    }
    case 'diamond':
      return `<path fill-rule="evenodd" d="M${cx},${py} L${(px + fullSize).toFixed(2)},${cy} L${cx},${(py + fullSize).toFixed(2)} L${px},${cy} z M${cx},${(py + 2 * moduleSize).toFixed(2)} L${(px + fullSize - 2 * moduleSize).toFixed(2)},${cy} L${cx},${(py + fullSize - 2 * moduleSize).toFixed(2)} L${(px + 2 * moduleSize).toFixed(2)},${cy} z" fill="${FG}"/>` +
             `<polygon points="${cx},${innerY.toFixed(2)} ${(innerX + innerSize).toFixed(2)},${innerCy} ${cx},${(innerY + innerSize).toFixed(2)} ${innerX.toFixed(2)},${innerCy}" fill="${FG}"/>`;
    case 'star': {
      const outerStar = starPoints(cx, cy, outerR, gapR, 6);
      const innerStar = starPoints(cx, cy, gapR, innerR * 0.7, 6);
      return `<path fill-rule="evenodd" d="M${outerStar.split(' ').map(p => `L${p}`).join(' ').substring(1)} z M${innerStar.split(' ').map(p => `L${p}`).join(' ').substring(1)} z" fill="${FG}"/>` +
             `<polygon points="${starPoints(innerCx, innerCy, innerR, innerR * 0.45, 5)}" fill="${FG}"/>`;
    }
    case 'cross': {
      const t = moduleSize;
      const off = (fullSize - t * 2) / 2;
      // Outer cross: large + shape
      const outerCross = `M${(px + (fullSize - t * 2) / 2).toFixed(2)},${py} h${(t * 2).toFixed(2)} v${((fullSize - t * 2) / 2).toFixed(2)} h${((fullSize - t * 2) / 2).toFixed(2)} v${(t * 2).toFixed(2)} h${-((fullSize - t * 2) / 2).toFixed(2)} v${((fullSize - t * 2) / 2).toFixed(2)} h${-(t * 2).toFixed(2)} v${-((fullSize - t * 2) / 2).toFixed(2)} h${-((fullSize - t * 2) / 2).toFixed(2)} v${-(t * 2).toFixed(2)} h${((fullSize - t * 2) / 2).toFixed(2)} z`;
      // Use simpler approach: just draw the cross path
      return `<path d="${crossPath(px, py, fullSize, t * 2)}" fill="${FG}"/>` +
             `<rect x="${(innerX - moduleSize * 0.2).toFixed(2)}" y="${(innerY - moduleSize * 0.2).toFixed(2)}" width="${(innerSize + moduleSize * 0.4).toFixed(2)}" height="${(innerSize + moduleSize * 0.4).toFixed(2)}" fill="${BG}"/>` +
             `<path d="${crossPath(innerX, innerY, innerSize, innerSize * 0.35)}" fill="${FG}"/>`;
    }
    case 'heart':
      return `<path fill-rule="evenodd" d="${heartPath(cx, cy + fullSize * 0.02, fullSize * 0.5)} ${heartPath(cx, cy + fullSize * 0.02, (fullSize - 2 * moduleSize) * 0.42)}" fill="${FG}"/>` +
             `<path d="${heartPath(innerCx, innerCy + innerR * 0.05, innerR * 0.95)}" fill="${FG}"/>`;
    case 'hexagon':
      return `<path fill-rule="evenodd" d="M${hexPoints(cx, cy, outerR).split(' ').map(p => `L${p}`).join(' ').substring(1)} z M${hexPoints(cx, cy, gapR).split(' ').map(p => `L${p}`).join(' ').substring(1)} z" fill="${FG}"/>` +
             `<polygon points="${hexPoints(innerCx, innerCy, innerR)}" fill="${FG}"/>`;
    case 'frame-only':
      return `<rect x="${px.toFixed(2)}" y="${py.toFixed(2)}" width="${fullSize.toFixed(2)}" height="${moduleSize.toFixed(2)}" fill="${FG}"/>` +
             `<rect x="${px.toFixed(2)}" y="${(py + fullSize - moduleSize).toFixed(2)}" width="${fullSize.toFixed(2)}" height="${moduleSize.toFixed(2)}" fill="${FG}"/>` +
             `<rect x="${px.toFixed(2)}" y="${py.toFixed(2)}" width="${moduleSize.toFixed(2)}" height="${fullSize.toFixed(2)}" fill="${FG}"/>` +
             `<rect x="${(px + fullSize - moduleSize).toFixed(2)}" y="${py.toFixed(2)}" width="${moduleSize.toFixed(2)}" height="${fullSize.toFixed(2)}" fill="${FG}"/>`;
    case 'bullseye':
      return `<circle cx="${cx.toFixed(2)}" cy="${cy.toFixed(2)}" r="${outerR.toFixed(2)}" fill="${FG}"/>` +
             `<circle cx="${cx.toFixed(2)}" cy="${cy.toFixed(2)}" r="${(outerR - moduleSize).toFixed(2)}" fill="${BG}"/>` +
             `<circle cx="${cx.toFixed(2)}" cy="${cy.toFixed(2)}" r="${(outerR - 2 * moduleSize).toFixed(2)}" fill="${FG}"/>` +
             `<circle cx="${cx.toFixed(2)}" cy="${cy.toFixed(2)}" r="${(outerR - 3 * moduleSize).toFixed(2)}" fill="${BG}"/>` +
             `<circle cx="${cx.toFixed(2)}" cy="${cy.toFixed(2)}" r="${innerR.toFixed(2)}" fill="${FG}"/>`;
    case 'eye': {
      const expand = moduleSize * 0.15;
      return `<path d="M${(px - expand).toFixed(2)},${cy} Q${cx},${(py - expand).toFixed(2)} ${(px + fullSize + expand).toFixed(2)},${cy} Q${cx},${(py + fullSize + expand).toFixed(2)} ${(px - expand).toFixed(2)},${cy} Z" fill="${FG}"/>` +
             `<circle cx="${cx.toFixed(2)}" cy="${cy.toFixed(2)}" r="${gapR.toFixed(2)}" fill="${BG}"/>` +
             `<circle cx="${cx.toFixed(2)}" cy="${cy.toFixed(2)}" r="${innerR.toFixed(2)}" fill="${FG}"/>`;
    }
    case 'shield': {
      const sOuter = shieldPath(px + moduleSize, py, fullSize - 2 * moduleSize);
      // Approximate shield ring
      return `<path d="${sOuter}" fill="${FG}"/>` +
             `<path d="${shieldPath(px + 2 * moduleSize, py + moduleSize, fullSize - 4 * moduleSize)}" fill="${BG}"/>` +
             `<path d="${shieldPath(innerX, innerY, innerSize)}" fill="${FG}"/>`;
    }
    case 'corner-cut': {
      const cut = moduleSize * 1.5;
      const cut2 = moduleSize * 0.8;
      return `<path fill-rule="evenodd" d="M${(px + cut).toFixed(2)},${py} h${(fullSize - cut).toFixed(2)} v${fullSize} h${-(fullSize - cut)} v${-(fullSize - cut)} z M${(px + moduleSize + cut2).toFixed(2)},${(py + moduleSize).toFixed(2)} h${(fullSize - 2 * moduleSize - cut2).toFixed(2)} v${(fullSize - 2 * moduleSize).toFixed(2)} h${-(fullSize - 2 * moduleSize - cut2).toFixed(2)} z" fill="${FG}"/>` +
             innerSquare;
    }
    case 'inverted':
      return `<rect x="${px.toFixed(2)}" y="${py.toFixed(2)}" width="${fullSize.toFixed(2)}" height="${fullSize.toFixed(2)}" fill="${BG}" stroke="${FG}" stroke-width="1"/>` +
             `<rect x="${(px + moduleSize).toFixed(2)}" y="${(py + moduleSize).toFixed(2)}" width="${(fullSize - 2 * moduleSize).toFixed(2)}" height="${(fullSize - 2 * moduleSize).toFixed(2)}" fill="${FG}"/>` +
             `<rect x="${innerX.toFixed(2)}" y="${innerY.toFixed(2)}" width="${innerSize.toFixed(2)}" height="${innerSize.toFixed(2)}" fill="${BG}"/>`;
    case 'dots-ring': {
      // Ring of dots on the 7×7 perimeter — 16 dots (corners + middle of each side)
      const parts: string[] = [];
      const dotR = moduleSize * 0.42;
      const drawDot = (mx: number, my: number) =>
        `<circle cx="${(px + (mx + 0.5) * moduleSize).toFixed(2)}" cy="${(py + (my + 0.5) * moduleSize).toFixed(2)}" r="${dotR.toFixed(2)}" fill="${FG}"/>`;
      const positions: [number, number][] = [
        [0, 0], [6, 0], [0, 6], [6, 6],
        [3, 0], [3, 6], [0, 3], [6, 3],
        [1, 0], [2, 0], [4, 0], [5, 0],
        [1, 6], [2, 6], [4, 6], [5, 6],
      ];
      for (const [mx, my] of positions) parts.push(drawDot(mx, my));
      parts.push(innerSquare);
      return parts.join('');
    }
    case 'square-ring':
      return `<path fill-rule="evenodd" d="${rectRing(px, py, fullSize, moduleSize)}" fill="${FG}"/>` +
             `<circle cx="${innerCx.toFixed(2)}" cy="${innerCy.toFixed(2)}" r="${(innerR * 0.85).toFixed(2)}" fill="${FG}"/>`;
    case 'octagon':
      return `<path fill-rule="evenodd" d="M${octPoints(cx, cy, outerR).split(' ').map(p => `L${p}`).join(' ').substring(1)} z M${octPoints(cx, cy, gapR).split(' ').map(p => `L${p}`).join(' ').substring(1)} z" fill="${FG}"/>` +
             `<polygon points="${octPoints(innerCx, innerCy, innerR)}" fill="${FG}"/>`;
    case 'pentagon':
      return `<path fill-rule="evenodd" d="M${pentPoints(cx, cy, outerR).split(' ').map(p => `L${p}`).join(' ').substring(1)} z M${pentPoints(cx, cy, gapR).split(' ').map(p => `L${p}`).join(' ').substring(1)} z" fill="${FG}"/>` +
             `<polygon points="${pentPoints(innerCx, innerCy, innerR)}" fill="${FG}"/>`;
    // New finder styles (20)
    case 'square-circle':
      return `<path fill-rule="evenodd" d="${rectRing(px, py, fullSize, moduleSize)}" fill="${FG}"/>` +
             `<circle cx="${innerCx.toFixed(2)}" cy="${innerCy.toFixed(2)}" r="${(innerR * 0.95).toFixed(2)}" fill="${FG}"/>`;
    case 'circle-square':
      return `<path fill-rule="evenodd" d="M${cx},${cy - outerR} a${outerR},${outerR} 0 1 1 0,${2 * outerR} a${outerR},${outerR} 0 1 1 0,${-2 * outerR} z M${cx},${cy - gapR} a${gapR},${gapR} 0 1 0 0,${2 * gapR} a${gapR},${gapR} 0 1 0 0,${-2 * gapR} z" fill="${FG}"/>` +
             innerSquare;
    case 'rounded-circle':
      return `<path fill-rule="evenodd" d="${rectRing(px, py, fullSize, moduleSize, moduleSize * 0.4)}" fill="${FG}"/>` +
             `<circle cx="${innerCx.toFixed(2)}" cy="${innerCy.toFixed(2)}" r="${(innerR * 0.95).toFixed(2)}" fill="${FG}"/>`;
    case 'rounded-square':
      return `<path fill-rule="evenodd" d="${rectRing(px, py, fullSize, moduleSize, moduleSize * 0.4)}" fill="${FG}"/>` +
             `<rect x="${innerX.toFixed(2)}" y="${innerY.toFixed(2)}" width="${innerSize.toFixed(2)}" height="${innerSize.toFixed(2)}" rx="${(moduleSize * 0.3).toFixed(2)}" fill="${FG}"/>`;
    case 'star-star': {
      const outerStar = starPoints(cx, cy, outerR, gapR, 6);
      const innerStar = starPoints(cx, cy, gapR, innerR * 0.7, 6);
      return `<path fill-rule="evenodd" d="M${outerStar.split(' ').map(p => `L${p}`).join(' ').substring(1)} z M${innerStar.split(' ').map(p => `L${p}`).join(' ').substring(1)} z" fill="${FG}"/>` +
             `<polygon points="${starPoints(innerCx, innerCy, innerR, innerR * 0.45, 5)}" fill="${FG}"/>`;
    }
    case 'dots-square': {
      // Dense ring of dots on the 7×7 perimeter (24 dots — 8 per side, no shared corners)
      const parts: string[] = [];
      const dotR = moduleSize * 0.5;
      const drawDot = (mx: number, my: number) =>
        `<circle cx="${(px + (mx + 0.5) * moduleSize).toFixed(2)}" cy="${(py + (my + 0.5) * moduleSize).toFixed(2)}" r="${dotR.toFixed(2)}" fill="${FG}"/>`;
      for (let i = 0; i < 7; i++) { parts.push(drawDot(i, 0)); parts.push(drawDot(i, 6)); }
      for (let i = 1; i < 6; i++) { parts.push(drawDot(0, i)); parts.push(drawDot(6, i)); }
      parts.push(innerSquare);
      return parts.join('');
    }
    case 'line-frame':
      return `<rect x="${(px + moduleSize * 0.15).toFixed(2)}" y="${(py + moduleSize * 0.15).toFixed(2)}" width="${(fullSize - moduleSize * 0.3).toFixed(2)}" height="${(fullSize - moduleSize * 0.3).toFixed(2)}" fill="none" stroke="${FG}" stroke-width="${(moduleSize * 0.35).toFixed(2)}"/>` +
             `<rect x="${(px + moduleSize * 1.15).toFixed(2)}" y="${(py + moduleSize * 1.15).toFixed(2)}" width="${(fullSize - moduleSize * 2.3).toFixed(2)}" height="${(fullSize - moduleSize * 2.3).toFixed(2)}" fill="none" stroke="${FG}" stroke-width="${(moduleSize * 0.35).toFixed(2)}"/>` +
             innerSquare;
    case 'bold-frame':
      return `<rect x="${(px + moduleSize * 0.3).toFixed(2)}" y="${(py + moduleSize * 0.3).toFixed(2)}" width="${(fullSize - moduleSize * 0.6).toFixed(2)}" height="${(fullSize - moduleSize * 0.6).toFixed(2)}" fill="none" stroke="${FG}" stroke-width="${(moduleSize * 0.6).toFixed(2)}"/>` +
             innerSquare;
    case 'double-ring':
      return `<circle cx="${cx.toFixed(2)}" cy="${cy.toFixed(2)}" r="${(outerR - moduleSize * 0.3).toFixed(2)}" fill="none" stroke="${FG}" stroke-width="${(moduleSize * 0.6).toFixed(2)}"/>` +
             `<circle cx="${cx.toFixed(2)}" cy="${cy.toFixed(2)}" r="${(outerR - moduleSize * 1.8).toFixed(2)}" fill="none" stroke="${FG}" stroke-width="${(moduleSize * 0.6).toFixed(2)}"/>` +
             `<circle cx="${innerCx.toFixed(2)}" cy="${innerCy.toFixed(2)}" r="${(innerR * 0.85).toFixed(2)}" fill="${FG}"/>`;
    case 'crosshair':
      return `<circle cx="${cx.toFixed(2)}" cy="${cy.toFixed(2)}" r="${(outerR - moduleSize * 0.2).toFixed(2)}" fill="none" stroke="${FG}" stroke-width="${(moduleSize * 0.45).toFixed(2)}"/>` +
             `<line x1="${px.toFixed(2)}" y1="${cy}" x2="${(px + fullSize).toFixed(2)}" y2="${cy}" stroke="${FG}" stroke-width="${(moduleSize * 0.45).toFixed(2)}"/>` +
             `<line x1="${cx}" y1="${py.toFixed(2)}" x2="${cx}" y2="${(py + fullSize).toFixed(2)}" stroke="${FG}" stroke-width="${(moduleSize * 0.45).toFixed(2)}"/>` +
             `<circle cx="${innerCx.toFixed(2)}" cy="${innerCy.toFixed(2)}" r="${(innerR * 0.6).toFixed(2)}" fill="${FG}"/>`;
    case 'target':
      return `<circle cx="${cx.toFixed(2)}" cy="${cy.toFixed(2)}" r="${outerR.toFixed(2)}" fill="none" stroke="${FG}" stroke-width="${(moduleSize * 0.4).toFixed(2)}"/>` +
             `<circle cx="${cx.toFixed(2)}" cy="${cy.toFixed(2)}" r="${(outerR - moduleSize * 1.2).toFixed(2)}" fill="none" stroke="${FG}" stroke-width="${(moduleSize * 0.4).toFixed(2)}"/>` +
             `<circle cx="${cx.toFixed(2)}" cy="${cy.toFixed(2)}" r="${(outerR - moduleSize * 2.4).toFixed(2)}" fill="none" stroke="${FG}" stroke-width="${(moduleSize * 0.4).toFixed(2)}"/>` +
             `<circle cx="${innerCx.toFixed(2)}" cy="${innerCy.toFixed(2)}" r="${(innerR * 0.6).toFixed(2)}" fill="${FG}"/>`;
    case 'petal':
      return `<path fill-rule="evenodd" d="${flowerPath(cx, cy, outerR, 6)} ${flowerPath(cx, cy, (fullSize - 2 * moduleSize) / 2 * 0.98, 6)}" fill="${FG}"/>` +
             `<path d="${flowerPath(innerCx, innerCy, innerR, 5)}" fill="${FG}"/>`;
    case 'blob':
      return `<path fill-rule="evenodd" d="${blobPath(cx, cy, outerR)} ${blobPath(cx, cy, gapR)}" fill="${FG}"/>` +
             `<path d="${blobPath(innerCx, innerCy, innerR * 0.9)}" fill="${FG}"/>`;
    case 'pixel-frame': {
      // Pixel-art-style frame: small squares around the border
      const parts: string[] = [];
      const sq = moduleSize * 0.85;
      const off = (moduleSize - sq) / 2;
      // Top and bottom rows
      for (let i = 0; i < 7; i++) {
        parts.push(`<rect x="${(px + i * moduleSize + off).toFixed(2)}" y="${(py + off).toFixed(2)}" width="${sq.toFixed(2)}" height="${sq.toFixed(2)}" fill="${FG}"/>`);
        parts.push(`<rect x="${(px + i * moduleSize + off).toFixed(2)}" y="${(py + fullSize - moduleSize + off).toFixed(2)}" width="${sq.toFixed(2)}" height="${sq.toFixed(2)}" fill="${FG}"/>`);
      }
      // Side columns (skip corners already drawn)
      for (let i = 1; i < 6; i++) {
        parts.push(`<rect x="${(px + off).toFixed(2)}" y="${(py + i * moduleSize + off).toFixed(2)}" width="${sq.toFixed(2)}" height="${sq.toFixed(2)}" fill="${FG}"/>`);
        parts.push(`<rect x="${(px + fullSize - moduleSize + off).toFixed(2)}" y="${(py + i * moduleSize + off).toFixed(2)}" width="${sq.toFixed(2)}" height="${sq.toFixed(2)}" fill="${FG}"/>`);
      }
      // Inner 3x3
      for (let i = 0; i < 3; i++) {
        for (let j = 0; j < 3; j++) {
          parts.push(`<rect x="${(innerX + i * moduleSize + off).toFixed(2)}" y="${(innerY + j * moduleSize + off).toFixed(2)}" width="${sq.toFixed(2)}" height="${sq.toFixed(2)}" fill="${FG}"/>`);
        }
      }
      return parts.join('');
    }
    case 'neon-frame': {
      // Neon-glow style: outer + glow (approximated with double stroke)
      return `<rect x="${(px + moduleSize * 0.2).toFixed(2)}" y="${(py + moduleSize * 0.2).toFixed(2)}" width="${(fullSize - moduleSize * 0.4).toFixed(2)}" height="${(fullSize - moduleSize * 0.4).toFixed(2)}" rx="${(moduleSize * 0.5).toFixed(2)}" fill="none" stroke="${FG}" stroke-width="${(moduleSize * 0.3).toFixed(2)}" opacity="0.4"/>` +
             `<rect x="${(px + moduleSize * 0.3).toFixed(2)}" y="${(py + moduleSize * 0.3).toFixed(2)}" width="${(fullSize - moduleSize * 0.6).toFixed(2)}" height="${(fullSize - moduleSize * 0.6).toFixed(2)}" rx="${(moduleSize * 0.4).toFixed(2)}" fill="none" stroke="${FG}" stroke-width="${(moduleSize * 0.4).toFixed(2)}"/>` +
             `<circle cx="${innerCx.toFixed(2)}" cy="${innerCy.toFixed(2)}" r="${(innerR * 0.85).toFixed(2)}" fill="${FG}"/>`;
    }
    case 'dashed-frame':
      return `<rect x="${(px + moduleSize * 0.2).toFixed(2)}" y="${(py + moduleSize * 0.2).toFixed(2)}" width="${(fullSize - moduleSize * 0.4).toFixed(2)}" height="${(fullSize - moduleSize * 0.4).toFixed(2)}" rx="${(moduleSize * 0.3).toFixed(2)}" fill="none" stroke="${FG}" stroke-width="${(moduleSize * 0.5).toFixed(2)}" stroke-dasharray="${(moduleSize * 0.6).toFixed(2)} ${(moduleSize * 0.4).toFixed(2)}"/>` +
             `<rect x="${innerX.toFixed(2)}" y="${innerY.toFixed(2)}" width="${innerSize.toFixed(2)}" height="${innerSize.toFixed(2)}" rx="${(moduleSize * 0.2).toFixed(2)}" fill="none" stroke="${FG}" stroke-width="${(moduleSize * 0.45).toFixed(2)}" stroke-dasharray="${(moduleSize * 0.5).toFixed(2)} ${(moduleSize * 0.35).toFixed(2)}"/>` +
             `<rect x="${(innerX + moduleSize * 0.5).toFixed(2)}" y="${(innerY + moduleSize * 0.5).toFixed(2)}" width="${(innerSize - moduleSize).toFixed(2)}" height="${(innerSize - moduleSize).toFixed(2)}" fill="${FG}"/>`;
    case 'arrow-finder': {
      // Arrow-style eye: triangle pointing inward on each side
      const parts: string[] = [];
      // 4 corner triangles pointing to center
      const tri = (tx: number, ty: number, dir: 0 | 1 | 2 | 3) => {
        const sz = moduleSize * 2;
        if (dir === 0) return `<polygon points="${tx},${ty} ${tx + sz},${ty} ${tx + sz / 2},${ty + sz}" fill="${FG}"/>`;
        if (dir === 1) return `<polygon points="${tx},${ty} ${tx + sz},${ty + sz / 2} ${tx},${ty + sz}" fill="${FG}"/>`;
        if (dir === 2) return `<polygon points="${tx},${ty} ${tx + sz},${ty} ${tx + sz / 2},${ty + sz}" fill="${FG}"/>`;
        return `<polygon points="${tx + sz},${ty} ${tx},${ty + sz / 2} ${tx + sz},${ty + sz}" fill="${FG}"/>`;
      };
      parts.push(`<rect x="${px.toFixed(2)}" y="${py.toFixed(2)}" width="${fullSize.toFixed(2)}" height="${moduleSize.toFixed(2)}" fill="${FG}"/>`);
      parts.push(`<rect x="${px.toFixed(2)}" y="${(py + fullSize - moduleSize).toFixed(2)}" width="${fullSize.toFixed(2)}" height="${moduleSize.toFixed(2)}" fill="${FG}"/>`);
      parts.push(`<rect x="${px.toFixed(2)}" y="${py.toFixed(2)}" width="${moduleSize.toFixed(2)}" height="${fullSize.toFixed(2)}" fill="${FG}"/>`);
      parts.push(`<rect x="${(px + fullSize - moduleSize).toFixed(2)}" y="${py.toFixed(2)}" width="${moduleSize.toFixed(2)}" height="${fullSize.toFixed(2)}" fill="${FG}"/>`);
      parts.push(innerSquare);
      return parts.join('');
    }
    case 'minimal-dots': {
      // 4 dots at outer 7×7 corners + 4 dots at cardinal midpoints of the ring band + center
      const dotR = moduleSize * 0.55;
      const parts: string[] = [];
      const drawDot = (mx: number, my: number) =>
        `<circle cx="${(px + (mx + 0.5) * moduleSize).toFixed(2)}" cy="${(py + (my + 0.5) * moduleSize).toFixed(2)}" r="${dotR.toFixed(2)}" fill="${FG}"/>`;
      const positions: [number, number][] = [
        [0, 0], [6, 0], [0, 6], [6, 6],
        [3, 0], [3, 6], [0, 3], [6, 3],
      ];
      for (const [mx, my] of positions) parts.push(drawDot(mx, my));
      parts.push(`<circle cx="${innerCx.toFixed(2)}" cy="${innerCy.toFixed(2)}" r="${(innerR * 0.9).toFixed(2)}" fill="${FG}"/>`);
      return parts.join('');
    }
    case 'diamond-ring':
      return `<path fill-rule="evenodd" d="M${cx},${py} L${(px + fullSize).toFixed(2)},${cy} L${cx},${(py + fullSize).toFixed(2)} L${px},${cy} z M${cx},${(py + 2 * moduleSize).toFixed(2)} L${(px + fullSize - 2 * moduleSize).toFixed(2)},${cy} L${cx},${(py + fullSize - 2 * moduleSize).toFixed(2)} L${(px + 2 * moduleSize).toFixed(2)},${cy} z" fill="${FG}"/>` +
             `<circle cx="${innerCx.toFixed(2)}" cy="${innerCy.toFixed(2)}" r="${(innerR * 0.95).toFixed(2)}" fill="${FG}"/>`;
    case 'hexagon-ring':
      return `<path fill-rule="evenodd" d="M${hexPoints(cx, cy, outerR).split(' ').map(p => `L${p}`).join(' ').substring(1)} z M${hexPoints(cx, cy, gapR).split(' ').map(p => `L${p}`).join(' ').substring(1)} z" fill="${FG}"/>` +
             `<circle cx="${innerCx.toFixed(2)}" cy="${innerCy.toFixed(2)}" r="${(innerR * 0.9).toFixed(2)}" fill="${FG}"/>`;
    // ── NEW: 6 premium eye-frame styles ──
    case 'gem-eye':
      return `<path fill-rule="evenodd" d="M${gemPoints(cx, cy, outerR).split(' ').map(p => `L${p}`).join(' ').substring(1)} z M${gemPoints(cx, cy, gapR).split(' ').map(p => `L${p}`).join(' ').substring(1)} z" fill="${FG}"/>` +
             `<polygon points="${gemPoints(innerCx, innerCy, innerR)}" fill="${FG}"/>`;
    case 'crystal-eye':
      return `<path fill-rule="evenodd" d="${hexagramPath(cx, cy, outerR)}" fill="${FG}"/>` +
             `<circle cx="${innerCx.toFixed(2)}" cy="${innerCy.toFixed(2)}" r="${(innerR * 0.95).toFixed(2)}" fill="${FG}"/>`;
    case 'orbit-eye': {
      const parts: string[] = [];
      // Thin outer ring
      parts.push(`<circle cx="${cx.toFixed(2)}" cy="${cy.toFixed(2)}" r="${(outerR - moduleSize * 0.2).toFixed(2)}" fill="none" stroke="${FG}" stroke-width="${(moduleSize * 0.35).toFixed(2)}"/>`);
      // 3 satellite dots at 120°
      const satR = moduleSize * 0.55;
      for (let i = 0; i < 3; i++) {
        const a = (i * 2 * Math.PI) / 3 - Math.PI / 2;
        const dx = cx + Math.cos(a) * (outerR - moduleSize * 0.2);
        const dy = cy + Math.sin(a) * (outerR - moduleSize * 0.2);
        parts.push(`<circle cx="${dx.toFixed(2)}" cy="${dy.toFixed(2)}" r="${satR.toFixed(2)}" fill="${FG}"/>`);
      }
      parts.push(`<circle cx="${innerCx.toFixed(2)}" cy="${innerCy.toFixed(2)}" r="${(innerR * 0.85).toFixed(2)}" fill="${FG}"/>`);
      return parts.join('');
    }
    case 'ribbon-eye': {
      // Rounded rect with ribbon notch cut from top
      const rx = moduleSize * 0.4;
      const notchW = moduleSize * 1.2;
      const notchH = moduleSize * 0.6;
      const path = `M${px + rx},${py} h${(fullSize / 2 - notchW / 2 - rx)} l${(notchW / 2).toFixed(2)},${notchH.toFixed(2)} l${(notchW / 2).toFixed(2)},${-notchH} h${(fullSize / 2 - notchW / 2 - rx)} a${rx},${rx} 0 0 1 ${rx},${rx} v${(fullSize - 2 * rx).toFixed(2)} a${rx},${rx} 0 0 1 ${-rx},${rx} h${-(fullSize - 2 * rx)} a${rx},${rx} 0 0 1 ${-rx},${-rx} v${-(fullSize - 2 * rx)} a${rx},${rx} 0 0 1 ${rx},${-rx} z`;
      const innerPath = `M${(px + moduleSize + rx).toFixed(2)},${(py + moduleSize).toFixed(2)} h${(fullSize - 2 * moduleSize - 2 * rx).toFixed(2)} v${(fullSize - 2 * moduleSize).toFixed(2)} h${-(fullSize - 2 * moduleSize - 2 * rx).toFixed(2)} z`;
      return `<path fill-rule="evenodd" d="${path} ${innerPath}" fill="${FG}"/>` +
             `<rect x="${innerX.toFixed(2)}" y="${(innerY + moduleSize * 0.1).toFixed(2)}" width="${innerSize.toFixed(2)}" height="${(innerSize - moduleSize * 0.1).toFixed(2)}" rx="${(moduleSize * 0.25).toFixed(2)}" fill="${FG}"/>`;
    }
    case 'pill-eye': {
      const rx = fullSize / 2;
      const innerRx = (fullSize - 2 * moduleSize) / 2;
      return `<path fill-rule="evenodd" d="M${(px + rx).toFixed(2)},${py} h${(fullSize - 2 * rx).toFixed(2)} a${rx},${rx} 0 0 1 0,${fullSize} h${-(fullSize - 2 * rx)} a${rx},${rx} 0 0 1 0,${-fullSize} z M${(px + moduleSize + innerRx).toFixed(2)},${(py + moduleSize).toFixed(2)} h${(fullSize - 2 * moduleSize - 2 * innerRx).toFixed(2)} a${innerRx},${innerRx} 0 0 1 0,${(fullSize - 2 * moduleSize).toFixed(2)} h${-(fullSize - 2 * moduleSize - 2 * innerRx).toFixed(2)} a${innerRx},${innerRx} 0 0 1 0,${-(fullSize - 2 * moduleSize).toFixed(2)} z" fill="${FG}"/>` +
             `<rect x="${innerX.toFixed(2)}" y="${innerY.toFixed(2)}" width="${innerSize.toFixed(2)}" height="${innerSize.toFixed(2)}" rx="${(innerSize / 2).toFixed(2)}" fill="${FG}"/>`;
    }
    case 'beveled-eye': {
      const bevel = moduleSize * 0.9;
      const bevel2 = moduleSize * 0.5;
      return `<path fill-rule="evenodd" d="${beveledSquarePath(px, py, fullSize, bevel)} ${beveledSquarePath(px + moduleSize, py + moduleSize, fullSize - 2 * moduleSize, bevel2)}" fill="${FG}"/>` +
             `<path d="${beveledSquarePath(innerX, innerY, innerSize, moduleSize * 0.4)}" fill="${FG}"/>`;
    }
    // ── NEW: 4 screenshot-derived finder styles (Task 6) ──
    case 'trapezoid-finder': {
      const topInset = fullSize * 0.10;
      const botInset = -fullSize * 0.02;
      const innerTopInset = fullSize * 0.18;
      const innerBotInset = -fullSize * 0.02;
      const outerD =
        `M${(px + topInset).toFixed(2)},${py} ` +
        `L${(px + fullSize - topInset).toFixed(2)},${py} ` +
        `L${(px + fullSize - botInset).toFixed(2)},${(py + fullSize).toFixed(2)} ` +
        `L${(px + botInset).toFixed(2)},${(py + fullSize).toFixed(2)} Z`;
      const innerD =
        `M${(px + moduleSize + innerTopInset).toFixed(2)},${(py + moduleSize).toFixed(2)} ` +
        `L${(px + fullSize - moduleSize - innerTopInset).toFixed(2)},${(py + moduleSize).toFixed(2)} ` +
        `L${(px + fullSize - moduleSize - innerBotInset).toFixed(2)},${(py + fullSize - moduleSize).toFixed(2)} ` +
        `L${(px + moduleSize + innerBotInset).toFixed(2)},${(py + fullSize - moduleSize).toFixed(2)} Z`;
      return `<path fill-rule="evenodd" d="${outerD} ${innerD}" fill="${FG}"/>${innerSquare}`;
    }
    case 'bars-vertical': {
      const barW = moduleSize * 0.55;
      const offset = (moduleSize - barW) / 2;
      const parts: string[] = [];
      for (let i = 0; i < 7; i++) {
        const x = px + i * moduleSize + offset;
        parts.push(`<rect x="${x.toFixed(2)}" y="${py}" width="${barW.toFixed(2)}" height="${moduleSize.toFixed(2)}" fill="${FG}"/>`);
        parts.push(`<rect x="${x.toFixed(2)}" y="${(py + fullSize - moduleSize).toFixed(2)}" width="${barW.toFixed(2)}" height="${moduleSize.toFixed(2)}" fill="${FG}"/>`);
      }
      for (let i = 1; i < 6; i++) {
        const y = py + i * moduleSize + offset;
        parts.push(`<rect x="${px}" y="${y.toFixed(2)}" width="${moduleSize.toFixed(2)}" height="${barW.toFixed(2)}" fill="${FG}"/>`);
        parts.push(`<rect x="${(px + fullSize - moduleSize).toFixed(2)}" y="${y.toFixed(2)}" width="${moduleSize.toFixed(2)}" height="${barW.toFixed(2)}" fill="${FG}"/>`);
      }
      parts.push(innerSquare);
      return parts.join('');
    }
    case 'bars-horizontal': {
      const barW = moduleSize * 0.55;
      const offset = (moduleSize - barW) / 2;
      const parts: string[] = [];
      for (let i = 0; i < 7; i++) {
        const y = py + i * moduleSize + offset;
        parts.push(`<rect x="${px}" y="${y.toFixed(2)}" width="${moduleSize.toFixed(2)}" height="${barW.toFixed(2)}" fill="${FG}"/>`);
        parts.push(`<rect x="${(px + fullSize - moduleSize).toFixed(2)}" y="${y.toFixed(2)}" width="${moduleSize.toFixed(2)}" height="${barW.toFixed(2)}" fill="${FG}"/>`);
      }
      for (let i = 1; i < 6; i++) {
        const x = px + i * moduleSize + offset;
        parts.push(`<rect x="${x.toFixed(2)}" y="${py}" width="${barW.toFixed(2)}" height="${moduleSize.toFixed(2)}" fill="${FG}"/>`);
        parts.push(`<rect x="${x.toFixed(2)}" y="${(py + fullSize - moduleSize).toFixed(2)}" width="${barW.toFixed(2)}" height="${moduleSize.toFixed(2)}" fill="${FG}"/>`);
      }
      parts.push(innerSquare);
      return parts.join('');
    }
    case 'dotted-square-finder': {
      const dotR = moduleSize * 0.22;
      const step = moduleSize * 0.5;
      const parts: string[] = [];
      for (let xi = px + step; xi <= px + fullSize - step + 0.001; xi += step) {
        parts.push(`<circle cx="${xi.toFixed(2)}" cy="${(py + moduleSize * 0.5).toFixed(2)}" r="${dotR.toFixed(2)}" fill="${FG}"/>`);
        parts.push(`<circle cx="${xi.toFixed(2)}" cy="${(py + fullSize - moduleSize * 0.5).toFixed(2)}" r="${dotR.toFixed(2)}" fill="${FG}"/>`);
      }
      for (let yi = py + step * 1.5; yi <= py + fullSize - step * 1.5 + 0.001; yi += step) {
        parts.push(`<circle cx="${(px + moduleSize * 0.5).toFixed(2)}" cy="${yi.toFixed(2)}" r="${dotR.toFixed(2)}" fill="${FG}"/>`);
        parts.push(`<circle cx="${(px + fullSize - moduleSize * 0.5).toFixed(2)}" cy="${yi.toFixed(2)}" r="${dotR.toFixed(2)}" fill="${FG}"/>`);
      }
      parts.push(innerSquare);
      return parts.join('');
    }
    case 'clover':
      return `<path fill-rule="evenodd" d="${flowerPath(cx, cy, outerR, 4)} ${flowerPath(cx, cy, gapR, 4)}" fill="${FG}"/>` +
             `<path d="${flowerPath(innerCx, innerCy, innerR, 4)}" fill="${FG}"/>`;
    // ── NEW: 14 premium finder styles (Task 8) ──
    case 'crown-eye': {
      // Crown shape with 3 peaks
      const peakH = moduleSize * 2.2;
      const peakW = moduleSize * 1.2;
      const crownPath = `M${px},${py + fullSize} L${px},${py + moduleSize} L${px},${py} ` +
        `L${px + peakW * 0.5},${py} L${px + peakW},${py + moduleSize * 0.6} ` +
        `L${cx - peakW * 0.15},${py - peakH * 0.35} ` +
        `L${cx},${py + moduleSize * 0.4} ` +
        `L${cx},${py - peakH * 0.5} ` +
        `L${cx + peakW * 0.15},${py - peakH * 0.35} ` +
        `L${px + fullSize - peakW},${py + moduleSize * 0.6} ` +
        `L${px + fullSize - peakW * 0.5},${py} ` +
        `L${px + fullSize},${py} L${px + fullSize},${py + moduleSize} L${px + fullSize},${py + fullSize} Z`;
      const innerCut = `M${px + moduleSize},${py + moduleSize} L${px + fullSize - moduleSize},${py + moduleSize} L${px + fullSize - moduleSize},${py + fullSize - moduleSize} L${px + moduleSize},${py + fullSize - moduleSize} Z`;
      return `<path fill-rule="evenodd" d="${crownPath} ${innerCut}" fill="${FG}"/>${innerSquare}`;
    }
    case 'scallop': {
      const petals = 12;
      let outerD = '';
      let innerD = '';
      for (let i = 0; i < petals; i++) {
        const a1 = (i / petals) * Math.PI * 2 - Math.PI / 2;
        const a2 = ((i + 1) / petals) * Math.PI * 2 - Math.PI / 2;
        const aMid = (a1 + a2) / 2;
        const cpR = outerR * 0.82;
        const cpR2 = gapR * 0.82;
        if (i === 0) {
          outerD += `M${(cx + Math.cos(a1) * cpR).toFixed(2)},${(cy + Math.sin(a1) * cpR).toFixed(2)} `;
          innerD += `M${(cx + Math.cos(a1) * cpR2).toFixed(2)},${(cy + Math.sin(a1) * cpR2).toFixed(2)} `;
        }
        outerD += `Q${(cx + Math.cos(aMid) * outerR).toFixed(2)},${(cy + Math.sin(aMid) * outerR).toFixed(2)} ${(cx + Math.cos(a2) * cpR).toFixed(2)},${(cy + Math.sin(a2) * cpR).toFixed(2)} `;
        innerD += `Q${(cx + Math.cos(aMid) * gapR).toFixed(2)},${(cy + Math.sin(aMid) * gapR).toFixed(2)} ${(cx + Math.cos(a2) * cpR2).toFixed(2)},${(cy + Math.sin(a2) * cpR2).toFixed(2)} `;
      }
      return `<path fill-rule="evenodd" d="${outerD} Z ${innerD} Z" fill="${FG}"/>` +
             `<circle cx="${innerCx.toFixed(2)}" cy="${innerCy.toFixed(2)}" r="${(innerR * 0.85).toFixed(2)}" fill="${FG}"/>`;
    }
    case 'gear-eye': {
      const teeth = 8;
      const toothDepth = moduleSize * 0.7;
      let d = '';
      for (let i = 0; i < teeth; i++) {
        const a1 = (i / teeth) * Math.PI * 2 - Math.PI / 2;
        const a2 = ((i + 0.35) / teeth) * Math.PI * 2 - Math.PI / 2;
        const a3 = ((i + 0.65) / teeth) * Math.PI * 2 - Math.PI / 2;
        const a4 = ((i + 1) / teeth) * Math.PI * 2 - Math.PI / 2;
        const r1 = outerR + toothDepth * 0.3;
        if (i === 0) d += `M${(cx + Math.cos(a1) * outerR).toFixed(2)},${(cy + Math.sin(a1) * outerR).toFixed(2)} `;
        d += `L${(cx + Math.cos(a2) * r1).toFixed(2)},${(cy + Math.sin(a2) * r1).toFixed(2)} `;
        d += `L${(cx + Math.cos(a3) * r1).toFixed(2)},${(cy + Math.sin(a3) * r1).toFixed(2)} `;
        d += `L${(cx + Math.cos(a4) * outerR).toFixed(2)},${(cy + Math.sin(a4) * outerR).toFixed(2)} `;
      }
      d += 'Z';
      const innerD = `M${(cx + gapR).toFixed(2)},${cy} A${gapR},${gapR} 0 1 0 ${(cx - gapR).toFixed(2)},${cy} A${gapR},${gapR} 0 1 0 ${(cx + gapR).toFixed(2)},${cy} Z`;
      return `<path fill-rule="evenodd" d="${d} ${innerD}" fill="${FG}"/>` +
             `<circle cx="${innerCx.toFixed(2)}" cy="${innerCy.toFixed(2)}" r="${(innerR * 0.85).toFixed(2)}" fill="${FG}"/>`;
    }
    case 'sun-eye': {
      const rays = 12;
      const rayOuterR = outerR + moduleSize * 0.8;
      let d = '';
      for (let i = 0; i < rays; i++) {
        const a1 = (i / rays) * Math.PI * 2 - Math.PI / 2;
        const a1b = ((i + 0.15) / rays) * Math.PI * 2 - Math.PI / 2;
        const a2 = ((i + 0.5) / rays) * Math.PI * 2 - Math.PI / 2;
        if (i === 0) d += `M${(cx + Math.cos(a1) * outerR).toFixed(2)},${(cy + Math.sin(a1) * outerR).toFixed(2)} `;
        d += `L${(cx + Math.cos(a1b) * rayOuterR).toFixed(2)},${(cy + Math.sin(a1b) * rayOuterR).toFixed(2)} `;
        d += `L${(cx + Math.cos(a2) * outerR).toFixed(2)},${(cy + Math.sin(a2) * outerR).toFixed(2)} `;
      }
      d += 'Z';
      const innerD = `M${(cx + gapR).toFixed(2)},${cy} A${gapR},${gapR} 0 1 0 ${(cx - gapR).toFixed(2)},${cy} A${gapR},${gapR} 0 1 0 ${(cx + gapR).toFixed(2)},${cy} Z`;
      return `<path fill-rule="evenodd" d="${d} ${innerD}" fill="${FG}"/>` +
             `<circle cx="${innerCx.toFixed(2)}" cy="${innerCy.toFixed(2)}" r="${(innerR * 0.85).toFixed(2)}" fill="${FG}"/>`;
    }
    case 'starburst-ring': {
      const points = 8;
      let d = '';
      for (let i = 0; i < points * 2; i++) {
        const r = i % 2 === 0 ? outerR : outerR * 0.65;
        const angle = (i * Math.PI) / points - Math.PI / 2;
        d += (i === 0 ? 'M' : 'L') + `${(cx + Math.cos(angle) * r).toFixed(2)},${(cy + Math.sin(angle) * r).toFixed(2)} `;
      }
      d += 'Z';
      const innerD = `M${(cx + gapR).toFixed(2)},${cy} A${gapR},${gapR} 0 1 0 ${(cx - gapR).toFixed(2)},${cy} A${gapR},${gapR} 0 1 0 ${(cx + gapR).toFixed(2)},${cy} Z`;
      return `<path fill-rule="evenodd" d="${d} ${innerD}" fill="${FG}"/>` +
             `<circle cx="${innerCx.toFixed(2)}" cy="${innerCy.toFixed(2)}" r="${(innerR * 0.85).toFixed(2)}" fill="${FG}"/>`;
    }
    case 'rounded-diamond': {
      const cornerR = moduleSize * 0.8;
      const icR = moduleSize * 0.4;
      const d = `M${cx},${(py + cornerR).toFixed(2)} Q${cx},${py} ${(cx + cornerR).toFixed(2)},${(py + cornerR * 0.5).toFixed(2)} ` +
        `L${(px + fullSize - cornerR).toFixed(2)},${(cy - cornerR * 0.5).toFixed(2)} Q${(px + fullSize).toFixed(2)},${cy} ${(px + fullSize - cornerR).toFixed(2)},${(cy + cornerR * 0.5).toFixed(2)} ` +
        `L${(cx + cornerR).toFixed(2)},${(py + fullSize - cornerR * 0.5).toFixed(2)} Q${cx},${(py + fullSize).toFixed(2)} ${(cx - cornerR).toFixed(2)},${(py + fullSize - cornerR * 0.5).toFixed(2)} ` +
        `L${(px + cornerR).toFixed(2)},${(cy + cornerR * 0.5).toFixed(2)} Q${px},${cy} ${(px + cornerR).toFixed(2)},${(cy - cornerR * 0.5).toFixed(2)} Z`;
      const id = `M${cx},${(py + 2 * moduleSize + icR).toFixed(2)} Q${cx},${(py + 2 * moduleSize).toFixed(2)} ${(cx + icR).toFixed(2)},${(py + 2 * moduleSize + icR * 0.5).toFixed(2)} ` +
        `L${(px + fullSize - 2 * moduleSize - icR).toFixed(2)},${(cy - icR * 0.5).toFixed(2)} Q${(px + fullSize - 2 * moduleSize).toFixed(2)},${cy} ${(px + fullSize - 2 * moduleSize - icR).toFixed(2)},${(cy + icR * 0.5).toFixed(2)} ` +
        `L${(cx + icR).toFixed(2)},${(py + fullSize - 2 * moduleSize - icR * 0.5).toFixed(2)} Q${cx},${(py + fullSize - 2 * moduleSize).toFixed(2)} ${(cx - icR).toFixed(2)},${(py + fullSize - 2 * moduleSize - icR * 0.5).toFixed(2)} ` +
        `L${(px + 2 * moduleSize + icR).toFixed(2)},${(cy + icR * 0.5).toFixed(2)} Q${(px + 2 * moduleSize).toFixed(2)},${cy} ${(px + 2 * moduleSize + icR).toFixed(2)},${(cy - icR * 0.5).toFixed(2)} Z`;
      return `<path fill-rule="evenodd" d="${d} ${id}" fill="${FG}"/>` +
             `<circle cx="${innerCx.toFixed(2)}" cy="${innerCy.toFixed(2)}" r="${(innerR * 0.85).toFixed(2)}" fill="${FG}"/>`;
    }
    case 'shield-rounded': {
      const topR = moduleSize * 1.8;
      const itR = moduleSize * 0.8;
      const outerD = `M${(px + topR).toFixed(2)},${py} L${(px + fullSize - topR).toFixed(2)},${py} Q${(px + fullSize).toFixed(2)},${py} ${(px + fullSize).toFixed(2)},${(py + topR).toFixed(2)} ` +
        `L${(px + fullSize).toFixed(2)},${(py + fullSize * 0.55).toFixed(2)} Q${(px + fullSize).toFixed(2)},${(py + fullSize * 0.85).toFixed(2)} ${cx},${(py + fullSize).toFixed(2)} ` +
        `Q${px},${(py + fullSize * 0.85).toFixed(2)} ${px},${(py + fullSize * 0.55).toFixed(2)} ` +
        `L${px},${(py + topR).toFixed(2)} Q${px},${py} ${(px + topR).toFixed(2)},${py} Z`;
      const innerD = `M${(px + moduleSize + itR).toFixed(2)},${(py + moduleSize).toFixed(2)} L${(px + fullSize - moduleSize - itR).toFixed(2)},${(py + moduleSize).toFixed(2)} ` +
        `Q${(px + fullSize - moduleSize).toFixed(2)},${(py + moduleSize).toFixed(2)} ${(px + fullSize - moduleSize).toFixed(2)},${(py + moduleSize + itR).toFixed(2)} ` +
        `L${(px + fullSize - moduleSize).toFixed(2)},${(py + fullSize * 0.55).toFixed(2)} Q${(px + fullSize - moduleSize).toFixed(2)},${(py + fullSize * 0.78).toFixed(2)} ${cx},${(py + fullSize - moduleSize).toFixed(2)} ` +
        `Q${(px + moduleSize).toFixed(2)},${(py + fullSize * 0.78).toFixed(2)} ${(px + moduleSize).toFixed(2)},${(py + fullSize * 0.55).toFixed(2)} ` +
        `L${(px + moduleSize).toFixed(2)},${(py + moduleSize + itR).toFixed(2)} Q${(px + moduleSize).toFixed(2)},${(py + moduleSize).toFixed(2)} ${(px + moduleSize + itR).toFixed(2)},${(py + moduleSize).toFixed(2)} Z`;
      return `<path fill-rule="evenodd" d="${outerD} ${innerD}" fill="${FG}"/>${innerSquare}`;
    }
    case 'dot-matrix': {
      const dotR = moduleSize * 0.2;
      const spacing = moduleSize * 0.35;
      const parts: string[] = [];
      for (let xi = px + spacing; xi <= px + fullSize - spacing; xi += spacing) {
        parts.push(`<circle cx="${xi.toFixed(2)}" cy="${(py + moduleSize * 0.5).toFixed(2)}" r="${dotR.toFixed(2)}" fill="${FG}"/>`);
        parts.push(`<circle cx="${xi.toFixed(2)}" cy="${(py + fullSize - moduleSize * 0.5).toFixed(2)}" r="${dotR.toFixed(2)}" fill="${FG}"/>`);
      }
      for (let yi = py + spacing * 1.5; yi <= py + fullSize - spacing * 1.5; yi += spacing) {
        parts.push(`<circle cx="${(px + moduleSize * 0.5).toFixed(2)}" cy="${yi.toFixed(2)}" r="${dotR.toFixed(2)}" fill="${FG}"/>`);
        parts.push(`<circle cx="${(px + fullSize - moduleSize * 0.5).toFixed(2)}" cy="${yi.toFixed(2)}" r="${dotR.toFixed(2)}" fill="${FG}"/>`);
      }
      parts.push(innerSquare);
      return parts.join('');
    }
    case 'wave-frame': {
      const waveAmp = moduleSize * 0.35;
      const waveFreq = 3;
      let d = '';
      // Top
      for (let xi = 0; xi <= 20; xi++) {
        const t = xi / 20;
        const x = px + t * fullSize;
        const wave = Math.sin(t * waveFreq * Math.PI * 2) * waveAmp;
        d += (xi === 0 ? 'M' : 'L') + `${x.toFixed(2)},${(py + moduleSize * 0.5 + wave).toFixed(2)} `;
      }
      // Right
      for (let yi = 0; yi <= 20; yi++) {
        const t = yi / 20;
        const y = py + t * fullSize;
        const wave = Math.sin(t * waveFreq * Math.PI * 2) * waveAmp;
        d += `L${(px + fullSize - moduleSize * 0.5 + wave).toFixed(2)},${y.toFixed(2)} `;
      }
      // Bottom
      for (let xi = 20; xi >= 0; xi--) {
        const t = xi / 20;
        const x = px + t * fullSize;
        const wave = Math.sin(t * waveFreq * Math.PI * 2) * waveAmp;
        d += `L${x.toFixed(2)},${(py + fullSize - moduleSize * 0.5 + wave).toFixed(2)} `;
      }
      // Left
      for (let yi = 20; yi >= 0; yi--) {
        const t = yi / 20;
        const y = py + t * fullSize;
        const wave = Math.sin(t * waveFreq * Math.PI * 2) * waveAmp;
        d += `L${(px + moduleSize * 0.5 + wave).toFixed(2)},${y.toFixed(2)} `;
      }
      d += 'Z';
      const innerD = `M${(px + moduleSize).toFixed(2)},${(py + moduleSize).toFixed(2)} h${(fullSize - 2 * moduleSize).toFixed(2)} v${(fullSize - 2 * moduleSize).toFixed(2)} h${-(fullSize - 2 * moduleSize).toFixed(2)} Z`;
      return `<path fill-rule="evenodd" d="${d} ${innerD}" fill="${FG}"/>${innerSquare}`;
    }
    case 'chevron-eye': {
      const ci = moduleSize * 1.5;
      // Square ring + 4 chevron cutouts
      const ringD = `M${px},${py} h${fullSize} v${fullSize} h${-fullSize} Z M${(px + moduleSize).toFixed(2)},${(py + moduleSize).toFixed(2)} h${(fullSize - 2 * moduleSize).toFixed(2)} v${(fullSize - 2 * moduleSize).toFixed(2)} h${-(fullSize - 2 * moduleSize).toFixed(2)} Z`;
      // 4 chevron V-cuts
      const chevrons = `<polygon points="${(cx - ci).toFixed(2)},${py} ${cx},${(py + moduleSize).toFixed(2)} ${(cx + ci).toFixed(2)},${py}" fill="${BG}"/>` +
        `<polygon points="${(cx - ci).toFixed(2)},${(py + fullSize).toFixed(2)} ${cx},${(py + fullSize - moduleSize).toFixed(2)} ${(cx + ci).toFixed(2)},${(py + fullSize).toFixed(2)}" fill="${BG}"/>` +
        `<polygon points="${px},${(cy - ci).toFixed(2)} ${(px + moduleSize).toFixed(2)},${cy} ${px},${(cy + ci).toFixed(2)}" fill="${BG}"/>` +
        `<polygon points="${(px + fullSize).toFixed(2)},${(cy - ci).toFixed(2)} ${(px + fullSize - moduleSize).toFixed(2)},${cy} ${(px + fullSize).toFixed(2)},${(cy + ci).toFixed(2)}" fill="${BG}"/>`;
      return `<path fill-rule="evenodd" d="${ringD}" fill="${FG}"/>${chevrons}${innerSquare}`;
    }
    case 'star-8-ring': {
      const points = 8;
      let outerD = '';
      let innerD = '';
      for (let i = 0; i < points * 2; i++) {
        const r1 = i % 2 === 0 ? outerR : outerR * 0.7;
        const r2 = i % 2 === 0 ? gapR : gapR * 0.7;
        const angle = (i * Math.PI) / points - Math.PI / 2;
        outerD += (i === 0 ? 'M' : 'L') + `${(cx + Math.cos(angle) * r1).toFixed(2)},${(cy + Math.sin(angle) * r1).toFixed(2)} `;
        innerD += (i === 0 ? 'M' : 'L') + `${(cx + Math.cos(angle) * r2).toFixed(2)},${(cy + Math.sin(angle) * r2).toFixed(2)} `;
      }
      return `<path fill-rule="evenodd" d="${outerD} Z ${innerD} Z" fill="${FG}"/>` +
             `<circle cx="${innerCx.toFixed(2)}" cy="${innerCy.toFixed(2)}" r="${(innerR * 0.85).toFixed(2)}" fill="${FG}"/>`;
    }
    case 'drop-eye': {
      const outerD = `M${cx},${(py + fullSize).toFixed(2)} Q${px},${(py + fullSize * 0.5).toFixed(2)} ${px},${cy} A${fullSize / 2},${fullSize / 2} 0 0 1 ${(px + fullSize).toFixed(2)},${cy} Q${(px + fullSize).toFixed(2)},${(py + fullSize * 0.5).toFixed(2)} ${cx},${(py + fullSize).toFixed(2)} Z`;
      const innerD = `M${cx},${(py + fullSize - moduleSize).toFixed(2)} Q${(px + moduleSize).toFixed(2)},${(py + fullSize * 0.5).toFixed(2)} ${(px + moduleSize).toFixed(2)},${cy} A${gapR},${gapR} 0 0 1 ${(px + fullSize - moduleSize).toFixed(2)},${cy} Q${(px + fullSize - moduleSize).toFixed(2)},${(py + fullSize * 0.5).toFixed(2)} ${cx},${(py + fullSize - moduleSize).toFixed(2)} Z`;
      return `<path fill-rule="evenodd" d="${outerD} ${innerD}" fill="${FG}"/>` +
             `<circle cx="${innerCx.toFixed(2)}" cy="${innerCy.toFixed(2)}" r="${(innerR * 0.85).toFixed(2)}" fill="${FG}"/>`;
    }
    case 'cross-rounded': {
      const aw = moduleSize * 2.5;
      const cr = moduleSize * 0.9;
      const la = cx - aw / 2;
      const ra = cx + aw / 2;
      const d = `M${(la + cr).toFixed(2)},${py} L${(ra - cr).toFixed(2)},${py} Q${ra},${py} ${ra},${(py + cr).toFixed(2)} ` +
        `L${ra},${(cy - aw / 2).toFixed(2)} L${(px + fullSize - cr).toFixed(2)},${(cy - aw / 2).toFixed(2)} Q${(px + fullSize).toFixed(2)},${(cy - aw / 2).toFixed(2)} ${(px + fullSize).toFixed(2)},${(cy - aw / 2 + cr).toFixed(2)} ` +
        `L${(px + fullSize).toFixed(2)},${(cy + aw / 2 - cr).toFixed(2)} Q${(px + fullSize).toFixed(2)},${(cy + aw / 2).toFixed(2)} ${(px + fullSize - cr).toFixed(2)},${(cy + aw / 2).toFixed(2)} ` +
        `L${ra},${(cy + aw / 2).toFixed(2)} L${ra},${(py + fullSize - cr).toFixed(2)} Q${ra},${(py + fullSize).toFixed(2)} ${(ra - cr).toFixed(2)},${(py + fullSize).toFixed(2)} ` +
        `L${(la + cr).toFixed(2)},${(py + fullSize).toFixed(2)} Q${la},${(py + fullSize).toFixed(2)} ${la},${(py + fullSize - cr).toFixed(2)} ` +
        `L${la},${(cy + aw / 2).toFixed(2)} L${(px + cr).toFixed(2)},${(cy + aw / 2).toFixed(2)} Q${px},${(cy + aw / 2).toFixed(2)} ${px},${(cy + aw / 2 - cr).toFixed(2)} ` +
        `L${px},${(cy - aw / 2 + cr).toFixed(2)} Q${px},${(cy - aw / 2).toFixed(2)} ${(px + cr).toFixed(2)},${(cy - aw / 2).toFixed(2)} ` +
        `L${la},${(cy - aw / 2).toFixed(2)} L${la},${(py + cr).toFixed(2)} Q${la},${py} ${(la + cr).toFixed(2)},${py} Z`;
      const innerD = `M${(px + moduleSize + moduleSize * 0.5).toFixed(2)},${(py + moduleSize).toFixed(2)} h${(fullSize - 2 * moduleSize - moduleSize).toFixed(2)} v${(fullSize - 2 * moduleSize).toFixed(2)} h${-(fullSize - 2 * moduleSize - moduleSize).toFixed(2)} Z`;
      return `<path fill-rule="evenodd" d="${d} ${innerD}" fill="${FG}"/>${innerSquare}`;
    }
    case 'morse-frame': {
      const longBar = moduleSize * 1.6;
      const shortBar = moduleSize * 0.7;
      const gapW = moduleSize * 0.5;
      const pattern = [longBar, gapW, shortBar, gapW, longBar, gapW, shortBar, gapW, longBar];
      const parts: string[] = [];
      // Top
      let x = px;
      for (const w of pattern) {
        if (w >= moduleSize) parts.push(`<rect x="${x.toFixed(2)}" y="${py}" width="${w.toFixed(2)}" height="${moduleSize.toFixed(2)}" fill="${FG}"/>`);
        x += w;
      }
      // Bottom
      x = px;
      for (const w of pattern) {
        if (w >= moduleSize) parts.push(`<rect x="${x.toFixed(2)}" y="${(py + fullSize - moduleSize).toFixed(2)}" width="${w.toFixed(2)}" height="${moduleSize.toFixed(2)}" fill="${FG}"/>`);
        x += w;
      }
      // Left
      let y = py;
      for (const h of pattern) {
        if (h >= moduleSize) parts.push(`<rect x="${px}" y="${y.toFixed(2)}" width="${moduleSize.toFixed(2)}" height="${h.toFixed(2)}" fill="${FG}"/>`);
        y += h;
      }
      // Right
      y = py;
      for (const h of pattern) {
        if (h >= moduleSize) parts.push(`<rect x="${(px + fullSize - moduleSize).toFixed(2)}" y="${y.toFixed(2)}" width="${moduleSize.toFixed(2)}" height="${h.toFixed(2)}" fill="${FG}"/>`);
        y += h;
      }
      parts.push(innerSquare);
      return parts.join('');
    }
    default:
      return `<path fill-rule="evenodd" d="${rectRing(px, py, fullSize, moduleSize)}" fill="${FG}"/>${innerSquare}`;
  }
}

/**
 * Generate a clean SVG preview for a FinderStyle — the actual eye frame shape.
 */
export function finderPreviewSvg(style: FinderStyle): string {
  return `${SVG_OPEN}<rect x="0" y="0" width="${SIZE}" height="${SIZE}" fill="${BG}"/>${finderContent(style)}${SVG_CLOSE}`;
}

// ═══════════════════════════════════════════════════════════════════════════════
// FINDER INNER EYE PREVIEWS — render the actual inner eye shape
// ═══════════════════════════════════════════════════════════════════════════════

function finderInnerContent(style: FinderInnerStyle): string {
  // Inner eye is 3x3 modules; draw it as a single shape filling most of the preview.
  const margin = M + 4;
  const size = SIZE - 2 * margin;
  const x = margin;
  const y = margin;
  const cx = x + size / 2;
  const cy = y + size / 2;
  const r = size / 2;

  switch (style) {
    case 'square':
      return `<rect x="${x}" y="${y}" width="${size}" height="${size}" fill="${FG}"/>`;
    case 'circle':
      return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${FG}"/>`;
    case 'diamond':
      return `<polygon points="${cx},${y} ${x + size},${cy} ${cx},${y + size} ${x},${cy}" fill="${FG}"/>`;
    case 'rounded':
      return `<rect x="${x}" y="${y}" width="${size}" height="${size}" rx="${(size * 0.25).toFixed(2)}" fill="${FG}"/>`;
    case 'dot':
      return `<circle cx="${cx}" cy="${cy}" r="${(r * 0.65).toFixed(2)}" fill="${FG}"/>`;
    case 'cross':
      return `<path d="${crossPath(x, y, size, size * 0.35)}" fill="${FG}"/>`;
    case 'star':
      return `<polygon points="${starPoints(cx, cy, r, r * 0.45, 5)}" fill="${FG}"/>`;
    case 'heart':
      return `<path d="${heartPath(cx, cy + r * 0.05, r * 0.95)}" fill="${FG}"/>`;
    case 'hexagon':
      return `<polygon points="${hexPoints(cx, cy, r)}" fill="${FG}"/>`;
    case 'triangle':
      return `<polygon points="${cx},${y} ${x + size},${y + size} ${x},${y + size}" fill="${FG}"/>`;
    case 'leaf':
      return `<path d="${leafPath(cx, cy, r)}" fill="${FG}"/>`;
    case 'star-4':
      return `<polygon points="${starPoints(cx, cy, r, r * 0.4, 4)}" fill="${FG}"/>`;
    case 'star-6':
      return `<polygon points="${starPoints(cx, cy, r, r * 0.5, 6)}" fill="${FG}"/>`;
    case 'squircle':
      return `<polygon points="${squirclePoints(cx, cy, r)}" fill="${FG}"/>`;
    case 'capsule':
      return `<rect x="${x}" y="${y}" width="${size}" height="${size}" rx="${(size / 2).toFixed(2)}" fill="${FG}"/>`;
    case 'arrow':
      return `<polygon points="${cx},${y} ${x + size},${(cy + size * 0.3).toFixed(2)} ${cx},${y + size} ${x},${(cy + size * 0.3).toFixed(2)}" fill="${FG}"/>`;
    case 'shield':
      return `<path d="${shieldPath(x, y, size)}" fill="${FG}"/>`;
    case 'octagon':
      return `<polygon points="${octPoints(cx, cy, r)}" fill="${FG}"/>`;
    case 'pentagon':
      return `<polygon points="${pentPoints(cx, cy, r)}" fill="${FG}"/>`;
    case 'crescent':
      return `<path d="${crescentPath(cx, cy, r)}" fill="${FG}"/>`;
    case 'trapezoid': {
      const insetTop = size * 0.22;
      const insetBottom = 0;
      return `<polygon points="${x + insetTop},${y} ${x + size - insetTop},${y} ${x + size - insetBottom},${y + size} ${x + insetBottom},${y + size}" fill="${FG}"/>`;
    }
    case 'hollow-square': {
      const inset = size * 0.28;
      return `<path fill-rule="evenodd" d="M${x},${y} h${size} v${size} h${-size} z M${x + inset},${y + inset} h${size - 2 * inset} v${size - 2 * inset} h${-(size - 2 * inset)} z" fill="${FG}"/>`;
    }
    case 'hollow-circle':
      // Ring / annulus (evenodd with two circles — matches Canvas/SVG renderer)
      return `<path fill-rule="evenodd" d="M${cx + r},${cy} A${r},${r} 0 1 1 ${cx - r},${cy} A${r},${r} 0 1 1 ${cx + r},${cy} Z M${cx + r * 0.55},${cy} A${r * 0.55},${r * 0.55} 0 1 0 ${cx - r * 0.55},${cy} A${r * 0.55},${r * 0.55} 0 1 0 ${cx + r * 0.55},${cy} Z" fill="${FG}"/>`;
    case 'starburst': {
      // 8-ray spiky sunburst
      const rays = 8;
      const innerDiscR = r * 0.42;
      const rayHalfAngle = Math.PI / rays * 0.55;
      let d = '';
      for (let i = 0; i < rays; i++) {
        const a = (i / rays) * Math.PI * 2;
        const a1 = a - rayHalfAngle;
        const a2 = a + rayHalfAngle;
        if (i === 0) {
          d += `M${(cx + Math.cos(a1) * innerDiscR).toFixed(2)},${(cy + Math.sin(a1) * innerDiscR).toFixed(2)} `;
        }
        d += `L${(cx + Math.cos(a) * r).toFixed(2)},${(cy + Math.sin(a) * r).toFixed(2)} `;
        d += `L${(cx + Math.cos(a2) * innerDiscR).toFixed(2)},${(cy + Math.sin(a2) * innerDiscR).toFixed(2)} `;
        const nextA = ((i + 1) / rays) * Math.PI * 2;
        const nextA1 = nextA - rayHalfAngle;
        d += `L${(cx + Math.cos(nextA1) * innerDiscR).toFixed(2)},${(cy + Math.sin(nextA1) * innerDiscR).toFixed(2)} `;
      }
      d += 'Z';
      return `<path d="${d}" fill="${FG}"/>`;
    }
    // ── NEW: 4 premium inner-eye styles ──
    case 'gem':
      return `<polygon points="${gemPoints(cx, cy, r)}" fill="${FG}"/>`;
    case 'orbit': {
      // Central dot + 3 satellite dots at 120°
      const parts: string[] = [];
      const centerR = r * 0.35;
      const satR = r * 0.25;
      parts.push(`<circle cx="${cx}" cy="${cy}" r="${centerR}" fill="${FG}"/>`);
      for (let i = 0; i < 3; i++) {
        const a = (i * 2 * Math.PI) / 3 - Math.PI / 2;
        const dx = cx + Math.cos(a) * r * 0.75;
        const dy = cy + Math.sin(a) * r * 0.75;
        parts.push(`<circle cx="${dx.toFixed(2)}" cy="${dy.toFixed(2)}" r="${satR.toFixed(2)}" fill="${FG}"/>`);
      }
      return parts.join('');
    }
    case 'flower-4':
      return `<path d="${flowerPath(cx, cy, r, 4)}" fill="${FG}"/>`;
    case 'ring-solid': {
      // Solid disc with bg-cutout (annulus)
      const innerCut = r * 0.45;
      return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${FG}"/>` +
             `<circle cx="${cx}" cy="${cy}" r="${innerCut}" fill="${BG}"/>`;
    }
    // ── NEW: 2 screenshot-derived inner-eye styles (Task 6) ──
    case 'hollow-rounded': {
      // Rounded square outline (ring)
      const inset = size * 0.22;
      const rOuter = size * 0.25;
      const rInner = size * 0.14;
      return `<rect x="${x}" y="${y}" width="${size}" height="${size}" rx="${rOuter.toFixed(2)}" fill="${FG}"/>` +
             `<rect x="${(x + inset).toFixed(2)}" y="${(y + inset).toFixed(2)}" width="${(size - 2 * inset).toFixed(2)}" height="${(size - 2 * inset).toFixed(2)}" rx="${rInner.toFixed(2)}" fill="${BG}"/>`;
    }
    case 'dotted-border': {
      // Square outlined with dots (no fill)
      const dotR = size * 0.085;
      const perSide = 6;
      const step = size / (perSide - 1);
      const parts: string[] = [];
      for (let i = 0; i < perSide; i++) {
        const dx = x + i * step;
        parts.push(`<circle cx="${dx.toFixed(2)}" cy="${y}" r="${dotR.toFixed(2)}" fill="${FG}"/>`);
        parts.push(`<circle cx="${dx.toFixed(2)}" cy="${(y + size).toFixed(2)}" r="${dotR.toFixed(2)}" fill="${FG}"/>`);
      }
      for (let i = 1; i < perSide - 1; i++) {
        const dy = y + i * step;
        parts.push(`<circle cx="${x}" cy="${dy.toFixed(2)}" r="${dotR.toFixed(2)}" fill="${FG}"/>`);
        parts.push(`<circle cx="${(x + size).toFixed(2)}" cy="${dy.toFixed(2)}" r="${dotR.toFixed(2)}" fill="${FG}"/>`);
      }
      return parts.join('');
    }
    case 'clover':
      return `<path d="${flowerPath(cx, cy, r, 4)}" fill="${FG}"/>`;
    default:
      return `<rect x="${x}" y="${y}" width="${size}" height="${size}" fill="${FG}"/>`;
  }
}

/**
 * Generate a clean SVG preview for a FinderInnerStyle — the actual inner eye shape.
 */
export function finderInnerPreviewSvg(style: FinderInnerStyle): string {
  return `${SVG_OPEN}<rect x="0" y="0" width="${SIZE}" height="${SIZE}" fill="${BG}"/>${finderInnerContent(style)}${SVG_CLOSE}`;
}
