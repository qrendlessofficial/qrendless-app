/**
 * QRForge PRO - Frame Geometry Reference
 * Extracted from SVG frame designs and canvas rendering code.
 *
 * All proportions are relative to `qrSize` (the square QR code rendering size).
 * Use these to compute canvas dimensions and element positions:
 *
 *   canvasWidth  = qrSize * (1 + padLeft + padRight)
 *   canvasHeight = qrSize * (1 + padTop + padBottom)
 *   qrX = qrSize * padLeft
 *   qrY = qrSize * padTop
 *
 * The SVG source designs use a reference QR white area of ~258.8×243.3 (frames 1-4),
 * 278.9×270.9 (frame 5), 258.8×258 (frame 6). The proportions below normalize
 * these to a square qrSize unit.
 */

// ─── Type Definitions ─────────────────────────────────────────────────────────

export interface FrameGeometry {
  /** Frame style identifier matching FrameStyle union */
  id: string;
  /** Human-readable name */
  name: string;

  // ── Canvas sizing (as ratios of qrSize) ──
  /** Extra padding ratio LEFT of QR (frame color width) */
  padLeft: number;
  /** Extra padding ratio RIGHT of QR */
  padRight: number;
  /** Extra padding ratio ABOVE QR (frame color / decorative height) */
  padTop: number;
  /** Extra padding ratio BELOW QR (text area + frame color) */
  padBottom: number;

  // ── Overall aspect ratio ──
  /** viewBox width when QR area = 258.8 */
  svgViewBoxW: number;
  /** viewBox height when QR area = 258.8 */
  svgViewBoxH: number;

  // ── Frame body shape ──
  /** Outer corner radius (as ratio of qrSize) */
  outerCornerRadius: number;
  /** Inner white area corner radius (as ratio of qrSize) */
  innerCornerRadius: number;

  // ── QR white area ──
  /** Inner white rect X offset (as ratio of qrSize) from frame left */
  whiteRectX: number;
  /** Inner white rect Y offset (as ratio of qrSize) from frame top */
  whiteRectY: number;
  /** Inner white rect width (as ratio of qrSize) — typically 1.0 */
  whiteRectW: number;
  /** Inner white rect height (as ratio of qrSize) — may differ from W if borders asymmetric */
  whiteRectH: number;

  // ── Text / CTA area ──
  /** Y position of text area top (as ratio of qrSize, relative to canvas top) */
  textAreaY: number;
  /** Height of text area (as ratio of qrSize) */
  textAreaH: number;
  /** Where the text is rendered: 'bottom-banner' | 'top-bubble' | 'pill' */
  textPosition: 'bottom-banner' | 'top-bubble' | 'pill' | 'bottom-frame';
  /** Text color context: 'on-frame' (white on color) | 'on-bg' (frame color on white) */
  textColorContext: 'on-frame' | 'on-bg';

  // ── Special decorative elements ──
  special: SpecialElement[];
}

export interface SpecialElement {
  type: 'bubble' | 'tooltip-pointer' | 'play-icon' | 'envelope-flap' | 'envelope-fold-line'
    | 'zigzag-seal' | 'coffee-cup' | 'shadow' | 'banner-shade';
  /** Position/size as ratio of qrSize — specific to element type */
  params: Record<string, number>;
  description: string;
}

// ─── Frame Geometry Definitions ───────────────────────────────────────────────

export const FRAME_GEOMETRIES: FrameGeometry[] = [

  // ═══════════════════════════════════════════════════════════════════════════
  // FRAME 1: bottom-frame
  // ═══════════════════════════════════════════════════════════════════════════
  {
    id: 'bottom-frame',
    name: 'Bottom Frame',

    // SVG: viewBox 279.1 × 346.6, QR white area 258.8 × 243.3
    // Left border 10.6, Right border 9.7, Top border 17.9, Bottom text 85.4
    // Using qrSize = 258.8 (white rect width):
    padLeft:   10.6 / 258.8,   // 0.041
    padRight:   9.7 / 258.8,   // 0.037
    padTop:    17.9 / 258.8,   // 0.069
    padBottom: 85.4 / 258.8,   // 0.330

    svgViewBoxW: 279.1,
    svgViewBoxH: 346.6,

    outerCornerRadius: 13.7 / 258.8,  // 0.053
    innerCornerRadius:  7.4 / 258.8,  // 0.029

    whiteRectX: 10.6 / 258.8,         // 0.041
    whiteRectY: 17.9 / 258.8,         // 0.069
    whiteRectW: 258.8 / 258.8,        // 1.000
    whiteRectH: 243.3 / 258.8,        // 0.940 (top border is thicker)

    textAreaY: 261.2 / 258.8,         // 1.009 (= whiteRectY + whiteRectH)
    textAreaH: 85.4 / 258.8,          // 0.330
    textPosition: 'bottom-banner',
    textColorContext: 'on-frame',

    special: [
      {
        type: 'banner-shade',
        params: { y: 261.2 / 258.8, height: 85.4 / 258.8, shadePercent: -10 },
        description: 'Bottom banner area is slightly darker than frame body (shadeColor -10%)',
      },
    ],
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // FRAME 2: bubble-frame
  // ═══════════════════════════════════════════════════════════════════════════
  {
    id: 'bubble-frame',
    name: 'Bubble Frame',

    // SVG: viewBox 279 × 401.2
    // Bubble: y=0 to y=80.5 (body) + pointer triangle
    // Gap: y=80.5 to y=122.1 (41.6px for pointer)
    // Main frame: y=122.1 to y=401.2
    // Inner white: (10.6, 132.6, 258.8, 243.3)
    // Using qrSize = 258.8:
    padLeft:   10.6 / 258.8,            // 0.041
    padRight:   9.7 / 258.8,            // 0.037 (same as bottom-frame)
    padTop:   132.6 / 258.8,            // 0.512 (bubble + gap + top padding)
    padBottom: (401.2 - 132.6 - 243.3) / 258.8,  // 0.098 (small bottom border)

    svgViewBoxW: 279,
    svgViewBoxH: 401.2,

    outerCornerRadius: 13.7 / 258.8,    // 0.053
    innerCornerRadius:  7.4 / 258.8,    // 0.029

    whiteRectX: 10.6 / 258.8,           // 0.041
    whiteRectY: 132.6 / 258.8,          // 0.512 (offset by bubble area)
    whiteRectW: 258.8 / 258.8,          // 1.000
    whiteRectH: 243.3 / 258.8,          // 0.940

    textAreaY: 0,                        // Text is in the bubble at top
    textAreaH: 80.5 / 258.8,            // 0.311
    textPosition: 'top-bubble',
    textColorContext: 'on-frame',

    special: [
      {
        type: 'bubble',
        params: {
          bodyY: 0,
          bodyH: 80.5 / 258.8,         // 0.311
          bodyCornerR: 14 / 258.8,     // 0.054
          pointerTipY: 122.1 / 258.8,  // 0.472 (tip of triangle)
          pointerBaseY: (80.5 - 2) / 258.8, // 0.304 (base of triangle)
          pointerW: 16 / 258.8,        // 0.062
        },
        description: 'Speech bubble at top with triangle pointer pointing down. Bubble body is rounded rect, pointer is a triangle centered at canvasWidth/2',
      },
    ],
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // FRAME 3: bottom-tooltip-frame (bottom-tooltip)
  // ═══════════════════════════════════════════════════════════════════════════
  {
    id: 'bottom-tooltip',
    name: 'Bottom Tooltip Frame',

    // SVG: viewBox 279 × 401.3
    // Main frame: y=0 to y=279.1 (same structure as bottom-frame)
    // Inner white: (10.6, 17.9, 258.8, 243.3)
    // Tooltip below: y=279.1 to y=401.3 (122.2px)
    // Tooltip: rounded rect (width=278.6, radius=12.4) with triangle pointer
    // Using qrSize = 258.8:
    padLeft:   10.6 / 258.8,   // 0.041
    padRight:   9.7 / 258.8,   // 0.037
    padTop:    17.9 / 258.8,   // 0.069
    padBottom: (401.3 - 17.9 - 243.3) / 258.8,  // 0.542

    svgViewBoxW: 279,
    svgViewBoxH: 401.3,

    outerCornerRadius: 13.7 / 258.8,    // 0.053
    innerCornerRadius:  7.4 / 258.8,    // 0.029

    whiteRectX: 10.6 / 258.8,           // 0.041
    whiteRectY: 17.9 / 258.8,           // 0.069
    whiteRectW: 258.8 / 258.8,          // 1.000
    whiteRectH: 243.3 / 258.8,          // 0.940

    textAreaY: 279.1 / 258.8,           // 1.078 (start of tooltip body)
    textAreaH: 122.2 / 258.8,           // 0.472
    textPosition: 'bottom-banner',
    textColorContext: 'on-frame',

    special: [
      {
        type: 'tooltip-pointer',
        params: {
          pointerH: 12 / 258.8,          // 0.046
          pointerW: 16 / 258.8,          // 0.062
          pointerBaseY: 279.1 / 258.8,   // 1.078 (base at main frame bottom)
          pointerTipY: (279.1 - 12) / 258.8, // 1.032 (tip points UP into frame)
          tooltipW: 278.6 / 258.8,       // 1.076
          tooltipCornerR: 12.4 / 258.8,  // 0.048
          tooltipY: 279.1 / 258.8,       // 1.078
          tooltipH: 122.2 / 258.8,       // 0.472
        },
        description: 'Tooltip callout below main frame. Triangular pointer points UP from tooltip into frame area. Tooltip body is a rounded rect.',
      },
    ],
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // FRAME 4: video-frame
  // ═══════════════════════════════════════════════════════════════════════════
  {
    id: 'video-frame',
    name: 'Video Frame',

    // SVG: viewBox 279 × 361.7
    // Main frame: y=0 to y=279 (standard rounded rect)
    // Inner white: (10.6, 17.9, 258.8, 243.3)
    // Pill button: y=289.8 to y=361.7 (height=71.9)
    // Gap between QR area bottom and pill: 289.8 - 261.2 = 28.6
    // Using qrSize = 258.8:
    padLeft:   10.6 / 258.8,   // 0.041
    padRight:   9.7 / 258.8,   // 0.037
    padTop:    17.9 / 258.8,   // 0.069
    padBottom: (361.7 - 17.9 - 243.3) / 258.8,  // 0.389

    svgViewBoxW: 279,
    svgViewBoxH: 361.7,

    outerCornerRadius: 13.7 / 258.8,    // 0.053
    innerCornerRadius:  7.4 / 258.8,    // 0.029

    whiteRectX: 10.6 / 258.8,           // 0.041
    whiteRectY: 17.9 / 258.8,           // 0.069
    whiteRectW: 258.8 / 258.8,          // 1.000
    whiteRectH: 243.3 / 258.8,          // 0.940

    textAreaY: 289.8 / 258.8,           // 1.120 (pill top)
    textAreaH: 71.9 / 258.8,            // 0.278
    textPosition: 'pill',
    textColorContext: 'on-frame',

    special: [
      {
        type: 'play-icon',
        params: {
          pillY: 289.8 / 258.8,        // 1.120
          pillH: 71.9 / 258.8,         // 0.278
          pillWRatio: 0.8,             // pill width = 80% of canvasWidth
          pillCornerR: 0.5,            // pill shape (half of height)
          gapAbove: 28.6 / 258.8,      // 0.111 (gap between QR bottom and pill top)
          playCircleR: (71.9 * 0.32) / 258.8, // 0.089 (radius of white circle)
          playCircleOffsetX: 71.9 / 2 / 258.8, // offset from pill left
          triangleSize: (71.9 * 0.32 * 0.35) / 258.8, // 0.031
        },
        description: 'Pill/capsule button below QR. Contains a white circle with black play triangle on the left side. Text is centered-right of the play icon.',
      },
    ],
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // FRAME 5: letter-frame (envelope)
  // ═══════════════════════════════════════════════════════════════════════════
  {
    id: 'letter-frame',
    name: 'Letter Frame (Envelope)',

    // SVG: viewBox 337.1 × 437.9
    // QR white area: (29.1, 2) to (308, 272.9) → size 278.9 × 270.9
    // FrameBody (colored): y=239.8 to y=437.9 (height=198.1)
    // V-fold lines, shadow, outline decorative elements
    // Using qrSize = 278.9 (white rect width):
    padLeft:   29.1 / 278.9,   // 0.104
    padRight:  29.1 / 278.9,   // 0.104 (symmetric)
    padTop:     2.0 / 278.9,   // 0.007 (very thin top border)
    padBottom: (437.9 - 2.0 - 270.9) / 278.9,  // 0.592

    svgViewBoxW: 337.1,
    svgViewBoxH: 437.9,

    outerCornerRadius: 0,                  // Envelope has squared corners in design
    innerCornerRadius: 7.4 / 278.9,        // 0.027

    whiteRectX: 29.1 / 278.9,             // 0.104
    whiteRectY: 2.0 / 278.9,              // 0.007
    whiteRectW: 278.9 / 278.9,            // 1.000
    whiteRectH: 270.9 / 278.9,            // 0.971

    textAreaY: (239.8 + 198.1 - 40) / 278.9,  // approx 1.424 (text near bottom of framebody)
    textAreaH: 40 / 278.9,                     // 0.143
    textPosition: 'bottom-frame',
    textColorContext: 'on-frame',

    special: [
      {
        type: 'envelope-flap',
        params: {
          flapTopY: 0,
          flapBottomY: 239.8 / 278.9,     // 0.860 (V-fold reaches this low)
          foldApexY: 0,                    // top of the V-fold is at y=0 in canvas
          foldBaseY: 239.8 / 278.9,        // 0.860
          shadePercent: -15,               // flap is darker
        },
        description: 'V-shaped envelope flap at top. Triangle from (0, foldBaseY) to (center, 0) to (width, foldBaseY). Darker shade than frame body.',
      },
      {
        type: 'envelope-fold-line',
        params: {
          lineTopY: (2 + 4) / 278.9,      // 0.022 (inner V-fold line, lighter)
          lineBaseY: (239.8 - 2) / 278.9,  // 0.853
          lineInset: 29.1 / 278.9,         // 0.104 (pad from edges)
          lineWidth: 1.5 / 278.9,          // 0.005
          shadePercent: 10,                // lighter than frame color
        },
        description: 'Inner V-fold decorative line inside the flap. Lighter shade than frame color. Goes from (pad, foldBaseY-2) to (center, pad+4) to (width-pad, foldBaseY-2).',
      },
      {
        type: 'shadow',
        params: {
          shadowColor: 0.15, // alpha for rgba(0,0,0,alpha)
          shadowBlur: 10,
          offsetX: 3,
          offsetY: 3,
        },
        description: 'Drop shadow on the envelope body for 3D depth effect.',
      },
    ],
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // FRAME 6: takeaway-frame-01 (coffee cup on left)
  // ═══════════════════════════════════════════════════════════════════════════
  {
    id: 'takeaway-01',
    name: 'Takeaway Frame 01 (Coffee Cup)',

    // SVG: viewBox 421 × 428.1
    // QR white area: (132.2, 92, 258.8, 258)
    // Cup on left: x=0 to x=132.2 (width=132.2)
    // Zigzag seal at top
    // Using qrSize = 258.8 (white rect width):
    padLeft:  132.2 / 258.8,    // 0.511 (cup area!)
    padRight:   9.7 / 258.8,    // 0.037
    padTop:    92.0 / 258.8,    // 0.355 (seal + top margin)
    padBottom: (428.1 - 92 - 258) / 258.8,  // 0.302

    svgViewBoxW: 421,
    svgViewBoxH: 428.1,

    outerCornerRadius: 13.7 / 258.8,    // 0.053
    innerCornerRadius:  7.4 / 258.8,    // 0.029

    whiteRectX: 132.2 / 258.8,          // 0.511
    whiteRectY: 92.0 / 258.8,           // 0.355
    whiteRectW: 258.8 / 258.8,          // 1.000
    whiteRectH: 258.0 / 258.8,          // 0.997 (nearly square)

    textAreaY: (92 + 258) / 258.8,      // 1.353
    textAreaH: (428.1 - 92 - 258) / 258.8,  // 0.302
    textPosition: 'bottom-banner',
    textColorContext: 'on-frame',

    special: [
      {
        type: 'zigzag-seal',
        params: {
          sealH: 10 / 258.8,            // 0.039
          zigCount: Math.ceil(421 / 10), // ~42 zigzags across width
          shadePercent: -12,
        },
        description: 'Zigzag/wavy seal strip across the top of the frame. Alternating up/down triangular teeth. Darker shade than frame body.',
      },
      {
        type: 'coffee-cup',
        params: {
          cupBodyX: 6 / 258.8,           // 0.023
          cupBodyW: 30 / 258.8,          // 0.116
          cupBodyY: (10 + 20) / 258.8,   // 0.116 (sealH + offset)
          cupBodyH: 1.0,                 // same as qrSize approximately
          cupCornerR: 6 / 258.8,         // 0.023
          lidX: 4 / 258.8,               // 0.015 (extends beyond cup)
          lidY: (10 + 20 - 8) / 258.8,   // 0.085
          lidW: 34 / 258.8,              // 0.131
          lidH: 10 / 258.8,              // 0.039
          lidCornerR: 4 / 258.8,         // 0.015
          sleeveX: 8 / 258.8,            // 0.031
          sleeveY: 0.116 + 0.4,          // relative to cupBodyY + 40% height
          sleeveW: 26 / 258.8,           // 0.100
          sleeveH: 0.25,                 // 25% of cup height
        },
        description: 'Coffee cup on left side of frame. Has body (rounded rect, lighter shade), lid (smaller rect on top, lightest), and sleeve (horizontal band, slightly darker). Cup color = shadeColor(frameColor, +15), lid = +25, sleeve = -5.',
      },
    ],
  },
];

// ─── Lookup Helper ─────────────────────────────────────────────────────────────

const geometryMap = new Map(FRAME_GEOMETRIES.map(g => [g.id, g]));

export function getFrameGeometry(id: string): FrameGeometry | undefined {
  return geometryMap.get(id);
}

// ─── Dimension Calculator ──────────────────────────────────────────────────────

export interface FrameDimensions {
  canvasWidth: number;
  canvasHeight: number;
  qrX: number;
  qrY: number;
  qrSize: number;
  /** White rect position & size */
  whiteX: number;
  whiteY: number;
  whiteW: number;
  whiteH: number;
  whiteR: number;
  /** Outer frame corner radius (absolute) */
  outerR: number;
  /** Text area */
  textY: number;
  textH: number;
}

/**
 * Compute exact canvas pixel dimensions for a given frame + QR size.
 *
 * @param frameId - Frame style identifier (e.g. 'bottom-frame')
 * @param qrSize  - The square QR code rendering size in pixels
 * @returns FrameDimensions with absolute pixel values
 */
export function computeFrameDimensions(
  frameId: string,
  qrSize: number
): FrameDimensions {
  const geo = getFrameGeometry(frameId);
  if (!geo) {
    // Fallback: basic frame
    return {
      canvasWidth: qrSize + 38,
      canvasHeight: qrSize + 78,
      qrX: 19,
      qrY: 19,
      qrSize,
      whiteX: 19,
      whiteY: 19,
      whiteW: qrSize,
      whiteH: qrSize,
      whiteR: qrSize * 0.029,
      outerR: qrSize * 0.047,
      textY: qrSize + 38,
      textH: 40,
    };
  }

  const qrX = Math.round(qrSize * geo.padLeft);
  const qrY = Math.round(qrSize * geo.padTop);
  const canvasWidth = Math.round(qrSize * (1 + geo.padLeft + geo.padRight));
  const canvasHeight = Math.round(qrSize * (1 + geo.padTop + geo.padBottom));

  return {
    canvasWidth,
    canvasHeight,
    qrX,
    qrY,
    qrSize,
    whiteX: Math.round(qrSize * geo.whiteRectX),
    whiteY: Math.round(qrSize * geo.whiteRectY),
    whiteW: Math.round(qrSize * geo.whiteRectW),
    whiteH: Math.round(qrSize * geo.whiteRectH),
    whiteR: Math.round(qrSize * geo.innerCornerRadius),
    outerR: Math.round(qrSize * geo.outerCornerRadius),
    textY: Math.round(qrSize * geo.textAreaY),
    textH: Math.round(qrSize * geo.textAreaH),
  };
}

// ─── Summary Table (for reference) ─────────────────────────────────────────────
/*
 * ┌──────────────────┬───────────┬────────────┬────────┬────────┬───────┬─────────┐
 * │ Frame            │ viewBox W │ viewBox H  │ padL   │ padR   │ padT  │ padB    │
 * ├──────────────────┼───────────┼────────────┼────────┼────────┼───────┼─────────┤
 * │ bottom-frame     │ 279.1     │ 346.6      │ 0.041  │ 0.037  │ 0.069 │ 0.330   │
 * │ bubble-frame     │ 279       │ 401.2      │ 0.041  │ 0.037  │ 0.512 │ 0.098   │
 * │ bottom-tooltip   │ 279       │ 401.3      │ 0.041  │ 0.037  │ 0.069 │ 0.542   │
 * │ video-frame      │ 279       │ 361.7      │ 0.041  │ 0.037  │ 0.069 │ 0.389   │
 * │ letter-frame     │ 337.1     │ 437.9      │ 0.104  │ 0.104  │ 0.007 │ 0.592   │
 * │ takeaway-01      │ 421       │ 428.1      │ 0.511  │ 0.037  │ 0.355 │ 0.302   │
 * └──────────────────┴───────────┴────────────┴────────┴────────┴───────┴─────────┘
 *
 * Key Observations:
 * ─────────────────
 * 1. Frames 1-4 share the SAME side padding (0.041 left, 0.037 right) and top border (0.069)
 *    because they use the same basic frame body shape.
 *
 * 2. Frames 1-4 share the same outer corner radius (0.053) and inner radius (0.029).
 *
 * 3. The main differentiator is the BOTTOM area:
 *    - bottom-frame:  simple colored banner (0.330)
 *    - bubble-frame:  text goes in TOP bubble (0.311 bubble height)
 *    - bottom-tooltip: tooltip callout below (0.542 total below QR)
 *    - video-frame:   pill button with play icon (0.278 pill + 0.111 gap)
 *
 * 4. letter-frame has WIDE side padding (0.104) for the envelope look and
 *    a very thin top (0.007). The V-fold flap covers the top area.
 *
 * 5. takeaway-01 has the LARGEST left padding (0.511) for the coffee cup.
 *    It's also the widest frame (1.548× qrSize wide vs ~1.078 for others).
 *
 * Canvas Rendering Strategy:
 * ─────────────────────────
 * For each frame, the rendering order is:
 * 1. Draw FrameBody (outer shape filled with frameColor)
 * 2. Draw white inner rect (QR background)
 * 3. Draw special elements (bubbles, pointers, flaps, cups, pills)
 * 4. Draw CallToAction text in the designated text area
 * 5. Render QR code centered in the white area
 */
