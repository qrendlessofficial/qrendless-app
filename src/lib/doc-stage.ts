// Interactive Page Stage — shared engine for the PowerPoint/Word/Notepad
// document studio used by the Edit PDF and Text to PDF tools.
//
// Everything here is pure geometry/math (plus small canvas helpers) so both
// tools behave IDENTICALLY:
//   - StageImageObj      the PowerPoint image-object model (pt space)
//   - computeBlockOffsets  Word-style smart text reflow around images
//   - resizeBox          8-point resize math (aspect lock + Shift free)
//   - snap helpers       PowerPoint smart guides (page center / margins / peers)
//   - rotation helpers   live degree readout + rotation-aware resize deltas
//   - image normalization  any browser image → PNG data URL for pdf-lib
//
// Units: PDF points, top-left origin, y grows DOWN (screen space). Export
// code flips Y once at draw time.

// ─── Model ───────────────────────────────────────────────────────────────────

export type ImageLayoutMode = 'smart' | 'push' | 'float';

export interface StageImageObj {
  id: string;
  page: number;
  /** Left edge in pt (top-left origin). */
  x: number;
  /** Top edge in pt (top-left origin). */
  y: number;
  /** Width in pt (unrotated box). */
  w: number;
  /** Height in pt (unrotated box). */
  h: number;
  /** Degrees clockwise, applied about the box CENTER (matches CSS rotate). */
  rotation: number;
  /** 0..1 */
  opacity: number;
  /** PNG or JPEG data URL (normalized on insert). */
  src: string;
  layout: ImageLayoutMode;
}

export interface BlockGeom {
  id: string;
  x: number;
  y: number;
  /** Unrotated content box. h = current rendered height. */
  w: number;
  h: number;
}

export interface BlockOffset {
  /** Horizontal shift applied by side-wrap reflow. */
  dx: number;
  /** Vertical shift applied by push reflow. */
  dy: number;
  /** Width change (negative when text wraps beside an image). */
  dw: number;
}

/** Clearance between an image's bottom and resumed text (spec: 12 pt). */
export const REFLOW_GAP_PT = 12;
/** Clearance between a side-wrapped image edge and wrapped text. */
export const SIDE_GAP_PT = 10;
/** Default inserted-image width cap as a fraction of the page column. */
export const IMAGE_MAX_WIDTH_FRAC = 0.45;
/** Fraction of the text column width above which an image pushes text below. */
export const WIDE_IMAGE_FRAC = 0.55;
/** Minimum side text width before "wrap beside" degrades to "push below".
 *  Fix 1: an image that leaves less than this much horizontal room NEVER
 *  squeezes the paragraph into a narrow broken column — the block is pushed
 *  cleanly below the image instead. */
export const MIN_SIDE_TEXT_PT = 120;
/** Blocks are never pushed below this margin from the page bottom (Fix 1). */
export const REFLOW_BOTTOM_MARGIN_PT = 36;

export function emptyOffsets(blocks: BlockGeom[]): Map<string, BlockOffset> {
  const m = new Map<string, BlockOffset>();
  for (const b of blocks) m.set(b.id, { dx: 0, dy: 0, dw: 0 });
  return m;
}

// ─── Smart text reflow (Word/PowerPoint auto-adjust) ─────────────────────────

/**
 * Compute, for every text block, the effective offset caused by the images
 * on the page. Natural block geometry stays untouched — offsets COMPOSE with
 * typing-driven reflow (ResizeObserver cascade), and removing/moving an image
 * recomputes everything back to zero automatically.
 *
 * Fix 1 guarantees (image section only):
 *   · blocks are pushed/shrunk by ADDITIVE offsets derived deterministically
 *     from their natural (baseTop, baseLeft, baseWidth) — never mutated — so
 *     moving/deleting an image restores the exact original layout with zero
 *     drift;
 *   · a block is never pushed past the page bottom (pageHpt − bottomMargin);
 *   · a block is never squeezed narrower than MIN_SIDE_TEXT_PT — if the
 *     image leaves less room, the block degrades to a clean push-below.
 *
 * Layout modes (prompt §3):
 *   smart (default)
 *     · image wider than 55% of the text column → intersecting text is pushed
 *       below imageBottom + 12 pt (top & bottom wrap);
 *     · narrower image → intersecting text wraps beside it: blocks shift
 *       right (image left) or shrink width (image right), Word-style;
 *   push  → always treats the image as wide (top & bottom zones);
 *   float → overlays text, no paragraph ever moves (logo/stamp/signature).
 *
 * @param pageHpt      Page height in pt — enables the bottom clamp. Omitted
 *                     (= Infinity) keeps the old unconstrained behavior.
 * @param bottomMargin Minimum space a pushed block keeps from the page bottom.
 */
export function computeBlockOffsets(
  images: StageImageObj[],
  blocks: BlockGeom[],
  pageWpt: number,
  marginPt = 36,
  pageHpt = Number.POSITIVE_INFINITY,
  bottomMargin = REFLOW_BOTTOM_MARGIN_PT,
): Map<string, BlockOffset> {
  const offsets = emptyOffsets(blocks);
  if (blocks.length === 0 || images.length === 0) return offsets;

  // Natural text column: the widest span the body text occupies. New/empty
  // pages fall back to the page margins.
  let colL = Math.min(...blocks.map((b) => b.x));
  let colR = Math.max(...blocks.map((b) => b.x + b.w));
  if (!Number.isFinite(colL) || !Number.isFinite(colR)) { colL = marginPt; colR = pageWpt - marginPt; }
  colL = Math.max(0, colL);
  colR = Math.min(pageWpt, colR);
  const colW = Math.max(1, colR - colL);
  const colCenter = (colL + colR) / 2;

  // Bottom-up so a later (lower) image accounts for text already pushed by
  // an earlier one. dy accumulation uses max(), so order only matters for
  // side-wrap interactions, which are rare with multiple stacked images.
  const imgs = [...images].sort((a, b) => a.y - b.y);

  for (const img of imgs) {
    if (img.layout === 'float') continue;
    const imgTop = img.y;
    const imgBot = img.y + img.h;
    const imgL = img.x;
    const imgR = img.x + img.w;
    const wide = img.layout === 'push' || img.w > WIDE_IMAGE_FRAC * colW;

    if (wide) {
      // Wide image → Word-style top-down cascade: blocks intersecting the
      // image band stack below imageBottom + clearance, and every later
      // block flows down beneath them, keeping the natural vertical rhythm
      // (pitch between consecutive paragraphs) so nothing overlaps.
      const sorted = [...blocks].sort((a, b) => a.y - b.y);
      let floor = imgBot + REFLOW_GAP_PT;
      for (let i = 0; i < sorted.length; i++) {
        const b = sorted[i];
        const off = offsets.get(b.id) ?? { dx: 0, dy: 0, dw: 0 };
        const effTop = b.y + off.dy;
        const effBottom = effTop + b.h;
        if (effBottom <= imgTop) continue; // entirely above the image (natural or pushed earlier)
        const inBand = b.y < imgBot + REFLOW_GAP_PT && b.y + b.h > imgTop;
        if (!inBand && effTop >= floor) continue; // naturally below the stack
        if (floor > effTop) {
          // Fix 1: clamp the push so a block never lands past the page bottom
          // margin (no more paragraphs pushed out of bounds at page end).
          const maxTop = pageHpt - bottomMargin - b.h;
          const target = Math.min(floor, Math.max(0, maxTop));
          if (target > effTop) {
            off.dy += target - effTop;
            off.dx = 0;
            off.dw = 0;
          }
        }
        const next = sorted[i + 1];
        const pitch = next ? Math.max(2, next.y - b.y) : 0;
        floor = b.y + off.dy + Math.max(b.h, 1) + pitch;
        offsets.set(b.id, off);
      }
      continue;
    }

    // Narrow image → side wrap: the image must horizontally overlap the
    // block to matter (per-block, vertical growth handled by the host's
    // ResizeObserver cascade). Blocks are processed top-down and degraded
    // pushes STACK below each other (Fix 1: two paragraphs squeezed by the
    // same image can never land on the same y and overlap).
    const sortedNarrow = [...blocks].sort((a, b) => a.y - b.y);
    let degradedFloor = -1;
    for (const b of sortedNarrow) {
      const off = offsets.get(b.id) ?? { dx: 0, dy: 0, dw: 0 };
      const effTop = b.y + off.dy;
      const band = effTop < imgBot + REFLOW_GAP_PT && effTop + b.h > imgTop;
      if (band) {
        const overlapsX = b.x + off.dx < imgR && b.x + off.dx + b.w + off.dw > imgL;
        if (overlapsX) {
          const imageOnLeft = (imgL + imgR) / 2 < colCenter;
          if (imageOnLeft) {
            const newLeft = imgR + SIDE_GAP_PT;
            const shift = newLeft - (b.x + off.dx);
            if (shift > 0) {
              const newW = b.w + off.dw - shift;
              if (newW >= MIN_SIDE_TEXT_PT) {
                off.dx += shift;
                off.dw -= shift;
              } else {
                // Fix 1: no room beside → degrade to push-below, clamped to
                // the page bottom margin and stacked under any earlier
                // degraded block (never off-page, never a sliver, never
                // overlapping a sibling).
                const maxTop = pageHpt - bottomMargin - b.h;
                const target = Math.max(
                  Math.min(imgBot + REFLOW_GAP_PT, Math.max(0, maxTop)),
                  degradedFloor,
                );
                if (target > effTop) off.dy = target - effTop;
                off.dx = 0; off.dw = 0;
                degradedFloor = b.y + off.dy + Math.max(b.h, 1) + 2;
              }
            }
          } else {
            const curRight = b.x + off.dx + b.w + off.dw;
            const newRight = imgL - SIDE_GAP_PT;
            const shrink = curRight - newRight;
            if (shrink > 0) {
              const newW = b.w + off.dw - shrink;
              if (newW >= MIN_SIDE_TEXT_PT) {
                off.dw -= shrink;
              } else {
                const maxTop = pageHpt - bottomMargin - b.h;
                const target = Math.max(
                  Math.min(imgBot + REFLOW_GAP_PT, Math.max(0, maxTop)),
                  degradedFloor,
                );
                if (target > effTop) off.dy = target - effTop;
                off.dx = 0; off.dw = 0;
                degradedFloor = b.y + off.dy + Math.max(b.h, 1) + 2;
              }
            }
          }
        }
      }
      offsets.set(b.id, off);
    }
  }
  return offsets;
}

// ─── PowerPoint 8-point resize ───────────────────────────────────────────────

export type ResizeHandleId = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';

/**
 * Resize an unrotated box from a handle drag. `dxPt/dyPt` are ALREADY in the
 * box's local (unrotated) axes — callers rotate screen deltas by -rotation
 * first (see rotateDelta). Corners keep the original aspect ratio unless
 * `free` is true (Shift held); edges are always free on one axis.
 */
export function resizeBox(
  orig: { x: number; y: number; w: number; h: number },
  handle: ResizeHandleId,
  dxPt: number,
  dyPt: number,
  free: boolean,
  minW: number,
  minH: number,
): { x: number; y: number; w: number; h: number } {
  let l = orig.x;
  let t = orig.y;
  let r = orig.x + orig.w;
  let b = orig.y + orig.h;
  const keep = handle.length === 2 && !free;
  const ratio = orig.h / Math.max(0.0001, orig.w);

  if (handle.includes('w')) l = Math.min(orig.x + dxPt, r - minW);
  if (handle.includes('e')) r = Math.max(orig.x + orig.w + dxPt, l + minW);
  if (handle.includes('n')) t = Math.min(orig.y + dyPt, b - minH);
  if (handle.includes('s')) b = Math.max(orig.y + orig.h + dyPt, t + minH);

  let w = Math.max(minW, r - l);
  let h = Math.max(minH, b - t);

  if (keep) {
    // Drive the size from the dominant dragged axis, keep the opposite edge anchored.
    if (handle === 'nw' || handle === 'se') {
      h = w * ratio;
    } else {
      w = h / Math.max(0.0001, ratio);
    }
    if (handle.includes('n')) t = b - h; else b = t + h;
    if (handle.includes('w')) l = r - w; else r = l + w;
    w = Math.max(minW, w);
    h = Math.max(minH, h);
    if (handle.includes('n')) t = b - h;
    if (handle.includes('w')) l = r - w;
  }
  return { x: l, y: t, w, h: h };
}

// ─── Snap guides (PowerPoint smart guides) ───────────────────────────────────

export interface SnapTargets { xs: number[]; ys: number[] }

/**
 * Snap targets = page edges, page center X/Y, print margins, plus the
 * left/center/right and top/center/bottom of every sibling image and text
 * block. All in pt.
 */
export function collectSnapTargets(
  images: StageImageObj[],
  blocks: BlockGeom[],
  pageWpt: number,
  pageHpt: number,
  marginPt = 36,
  excludeImageId?: string,
): SnapTargets {
  const xs: number[] = [0, pageWpt / 2, pageWpt, marginPt, pageWpt - marginPt];
  const ys: number[] = [0, pageHpt / 2, pageHpt, marginPt, pageHpt - marginPt];
  const push3 = (arr: number[], v: number, size: number) => {
    if (!Number.isFinite(v)) return;
    arr.push(v, v + size / 2, v + size);
  };
  for (const im of images) {
    if (im.id === excludeImageId) continue;
    push3(xs, im.x, im.w);
    push3(ys, im.y, im.h);
  }
  for (const b of blocks) {
    push3(xs, b.x, b.w);
    push3(ys, b.y, b.h);
  }
  return { xs, ys };
}

export interface SnapOutcome { value: number; guide: number | null }

/**
 * Snap one axis of a moving box: the box's left/center/right edge snaps to
 * the nearest target within `thr` pt. Returns the adjusted position and the
 * guide line to draw (the matched target), or null when nothing snapped.
 */
export function snapAxis(pos: number, size: number, targets: number[], thr: number): SnapOutcome {
  let best: SnapOutcome = { value: pos, guide: null };
  let bestDist = thr;
  const candidates: Array<[number, number]> = [
    [pos, 0],           // left edges align
    [pos + size / 2, size / 2], // centers align
    [pos + size, size], // right edges align
  ];
  for (const t of targets) {
    for (const [cand, backOff] of candidates) {
      const d = Math.abs(cand - t);
      if (d <= bestDist) { bestDist = d; best = { value: t - backOff, guide: t }; }
    }
  }
  return best;
}

// ─── Rotation helpers ────────────────────────────────────────────────────────

/** Angle (deg, 0..360 clockwise) of the pointer around a center, CSS convention. */
export function pointerAngleDeg(cx: number, cy: number, px: number, py: number): number {
  const deg = (Math.atan2(py - cy, px - cx) * 180) / Math.PI + 90;
  return ((deg % 360) + 360) % 360;
}

/**
 * Magnet: snap a rotation degree to the nearest multiple of `step` when
 * within `tol` degrees (45° magnets, ±3°, like PowerPoint).
 */
export function magnetDeg(deg: number, step = 45, tol = 3): number {
  const nearest = Math.round(deg / step) * step;
  const delta = Math.abs(((deg - nearest + 540) % 360) - 180);
  return delta < tol ? ((nearest % 360) + 360) % 360 : deg;
}

/**
 * Rotate a screen-space pointer delta into the box's LOCAL axes (used by
 * resize on rotated boxes): local = R(-θ) · delta.
 */
export function rotateDelta(dx: number, dy: number, deg: number): { dx: number; dy: number } {
  if (!deg) return { dx, dy };
  const rad = (deg * Math.PI) / 180;
  const cos = Math.cos(-rad);
  const sin = Math.sin(-rad);
  return { dx: dx * cos - dy * sin, dy: dx * sin + dy * cos };
}

// ─── Image normalization (every browser format → pdf-lib safe) ───────────────

/**
 * Convert any image source (webp/svg/gif/bmp/png/jpeg data URL or object
 * URL) into a PNG data URL via an offscreen canvas, downscaling huge images
 * so a 20 MP photo never balloons memory or the saved file. PNG/JPEG inputs
 * that are already within bounds keep their original bytes.
 */
export async function normalizeImageToPdfSafe(
  file: File,
  maxEdge = 1600,
): Promise<{ dataUrl: string; w: number; h: number } | null> {
  if (!file.type.startsWith('image/')) return null;
  const rawUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement | null>((resolve) => {
      const el = new window.Image();
      el.onload = () => resolve(el);
      el.onerror = () => resolve(null);
      el.src = rawUrl;
    });
    if (!img) return null;
    const scale = Math.min(1, maxEdge / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.max(1, Math.round(img.naturalWidth * scale));
    const h = Math.max(1, Math.round(img.naturalHeight * scale));
    const keepOriginal = scale === 1 && (file.type === 'image/png' || file.type === 'image/jpeg');
    if (keepOriginal) {
      const dataUrl = await new Promise<string>((resolve) => {
        const fr = new FileReader();
        fr.onload = () => resolve(String(fr.result ?? ''));
        fr.onerror = () => resolve('');
        fr.readAsDataURL(file);
      });
      // Browsers/Android pickers sometimes mislabel the MIME — sniff the real
      // bytes (PNG starts "iVBOR", JPEG "/9j/") and re-encode on mismatch so
      // pdf-lib never fails to embed.
      const b64 = dataUrl.slice(dataUrl.indexOf(',') + 1);
      const sniffedPng = b64.startsWith('iVBOR');
      const sniffedJpg = b64.startsWith('/9j/');
      const declaredPng = file.type === 'image/png';
      if (dataUrl && ((sniffedPng && declaredPng) || (sniffedJpg && !declaredPng))) {
        return { dataUrl, w, h };
      }
    }
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0, w, h);
    const mime = file.type === 'image/jpeg' ? 'image/jpeg' : 'image/png';
    const dataUrl = c.toDataURL(mime, 0.9);
    return dataUrl ? { dataUrl, w, h } : null;
  } finally {
    URL.revokeObjectURL(rawUrl);
  }
}

// ─── Geometry conversions between the object models ──────────────────────────

export interface ObjId { id: string }

/** Default placement rect for a newly inserted image: capped at 45% of the
 *  page width (aspect preserved), centered at the drop point. */
export function defaultImageRect(
  natW: number,
  natH: number,
  pageWpt: number,
  pageHpt: number,
  atX?: number,
  atY?: number,
): { x: number; y: number; w: number; h: number } {
  const maxW = pageWpt * IMAGE_MAX_WIDTH_FRAC;
  const scale = Math.min(1, maxW / Math.max(1, natW), (pageHpt * 0.8) / Math.max(1, natH));
  const w = Math.max(24, natW * scale);
  const h = Math.max(24, natH * scale);
  const cx = atX ?? pageWpt / 2;
  const cy = atY ?? pageHpt / 3;
  return {
    x: Math.min(Math.max(4, cx - w / 2), pageWpt - w - 4),
    y: Math.min(Math.max(4, cy - h / 2), pageHpt - h - 4),
    w,
    h,
  };
}
