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
 *  cleanly below the image instead. 140 pt ≈ a 2-inch reading column. */
export const MIN_SIDE_TEXT_PT = 140;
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
 * typing-driven reflow, and removing/moving an image recomputes everything
 * back to zero automatically.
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
 * v2 — deterministic flow solve (fixes the "mystery gap" class of bugs):
 * The layout is now a PURE FUNCTION of (natural x/y, current measured
 * heights, image rects). Blocks are walked top-down and each block's
 * effective top is:
 *   1. flow-constrained: a block that naturally stacks below the previous
 *      block can never start above (previous.effectiveTop + previous.height
 *      + original pitch). This replaces the old ResizeObserver y-mutation
 *      cascade on pages that contain images — typing growth is absorbed by
 *      the recomputed offsets instead of bleeding into the natural records,
 *      so gaps created by wrapped paragraphs vanish the moment the image
 *      moves/shrinks/deletes (nothing accumulates anywhere);
 *   2. image-constrained: wide images (or "push" mode) push intersecting
 *      text below imageBottom + clearance; narrow images side-wrap the text
 *      (shift right / shrink width) while at least MIN_SIDE_TEXT_PT of
 *      reading column remains, and degrade to a clean push-below otherwise.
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
 * @param flowBase    Optional map blockId → height (pt) recorded when the
 *                    block's natural y was established. Feeds the pitch used
 *                    by the flow constraint; when omitted the current height
 *                    is used (pure geometry, no pitch history).
 * @param pageHpt     Page height in pt — enables the bottom clamp. Omitted
 *                    (= Infinity) keeps the old unconstrained behavior.
 * @param bottomMargin Minimum space a pushed block keeps from the page bottom.
 */
export function computeBlockOffsets(
  images: StageImageObj[],
  blocks: BlockGeom[],
  pageWpt: number,
  marginPt = 36,
  pageHpt = Number.POSITIVE_INFINITY,
  bottomMargin = REFLOW_BOTTOM_MARGIN_PT,
  flowBase?: Map<string, number>,
): Map<string, BlockOffset> {
  const offsets = emptyOffsets(blocks);
  const imgs = images
    .filter((im) => im.layout !== 'float')
    .sort((a, b) => a.y - b.y);
  // Fix — run the deterministic flow solve even when every image on the
  // page is 'float': typing growth must push lower blocks additively
  // (never by mutating y), so float/smart flips can never compose
  // offsets on top of drifted baselines.
  if (blocks.length === 0) return offsets;

  // Natural text column: the widest span the body text occupies. New/empty
  // pages fall back to the page margins.
  let colL = Math.min(...blocks.map((b) => b.x));
  let colR = Math.max(...blocks.map((b) => b.x + b.w));
  if (!Number.isFinite(colL) || !Number.isFinite(colR)) { colL = marginPt; colR = pageWpt - marginPt; }
  colL = Math.max(0, colL);
  colR = Math.min(pageWpt, colR);
  const colW = Math.max(1, colR - colL);
  const colCenter = (colL + colR) / 2;

  // Per-image floor for degraded pushes so two paragraphs squeezed by the
  // same image can never land on the same y and overlap.
  const degradedFloor = new Map<StageImageObj, number>();

  const clampTarget = (target: number, effTop: number, h: number): number => {
    const maxTop = pageHpt - bottomMargin - h;
    const capped = Number.isFinite(maxTop) ? Math.min(target, Math.max(0, maxTop)) : target;
    return Math.max(effTop, capped); // a clamp never pulls a block UP
  };

  const sorted = [...blocks].sort((a, b) => (a.y - b.y) || (a.x - b.x));
  let prev: { y: number; h0: number; effTop: number; h: number } | null = null;
  // Effective rects of already-placed blocks, in natural-y order. Drives the
  // cross-column no-overlap floor below (the "text merges after an image
  // move" bug class).
  const placed: { x: number; w: number; y: number; h0: number; effTop: number; h: number }[] = [];

  for (const b of sorted) {
    const off = offsets.get(b.id) ?? { dx: 0, dy: 0, dw: 0 };
    const h = Math.max(1, b.h);
    const h0 = Math.max(1, flowBase?.get(b.id) ?? h);
    let effTop = b.y;

    // ── 1 · Flow constraint (typing growth, deterministic) ──
    // Only blocks that NATURALLY stack below the previous block inherit its
    // push (side-by-side columns keep their own y, matching the historical
    // ResizeObserver cascade's strictly-lower rule).
    if (prev && b.y >= prev.y + prev.h0 - 0.5) {
      // Fix — exact natural pitch. The old Math.max(2, ...) injected an
      // artificial 2pt gap at every flush paragraph boundary the moment an
      // image existed on the page ("mystery gaps"). With pitch = natural
      // gap, an unpushed chain reproduces natural positions EXACTLY, while
      // growth pushes still propagate deterministically.
      const pitch = Math.max(0, b.y - (prev.y + prev.h0));
      const flowMin = prev.effTop + prev.h + pitch;
      if (flowMin > effTop) effTop = flowMin;
    }

    // ── 1b · Cross-column no-overlap floor (Fix 2 — "moved image merges text").
    // The single-predecessor chain above BREAKS wherever two blocks sit
    // side-by-side: a block pushed below an image in one column then never
    // transmits its push to a full-width block further down, and the two land
    // on the same y — paragraphs visually merge/overlap. The floor (step 3
    // below, after the image step) only fires when an already-placed PUSHED
    // block's effective body actually intersects this block's effective body
    // (and the two naturally stack, spans meet). Blocks that genuinely sit
    // beside a taller neighbor (true columns) never meet the natural-stacking
    // test, and legitimate side-wrap layouts never intersect a pushed body,
    // so unaffected pages reproduce the previous offsets bit-for-bit.

    // ── 2 · Image interaction (walk images top-down) ──
    for (const img of imgs) {
      const imgTop = img.y;
      const imgBot = img.y + img.h;
      if (effTop >= imgBot + REFLOW_GAP_PT) continue; // clears this image below
      if (effTop + h <= imgTop) continue; // entirely above this image
      const bx = b.x + off.dx;
      const bw = b.w + off.dw;
      if (bx + bw <= img.x || bx >= img.x + img.w) continue; // no horizontal overlap

      const wide = img.layout === 'push' || img.w > WIDE_IMAGE_FRAC * colW;
      if (wide) {
        const target = clampTarget(imgBot + REFLOW_GAP_PT, effTop, h);
        if (target > effTop) {
          effTop = target;
          off.dx = 0;
          off.dw = 0;
        }
        continue;
      }

      // Narrow image → side wrap while a readable column remains.
      const imageOnLeft = (img.x + img.x + img.w) / 2 < colCenter;
      if (imageOnLeft) {
        const newLeft = img.x + img.w + SIDE_GAP_PT;
        const shift = newLeft - bx;
        if (shift > 0) {
          const newW = bw - shift;
          if (newW >= MIN_SIDE_TEXT_PT) {
            off.dx += shift;
            off.dw -= shift;
          } else {
            // No room beside → clean push-below, stacked under any earlier
            // degraded block of the same image (never a sliver, never overlap).
            const floor = degradedFloor.get(img) ?? 0;
            const target = clampTarget(Math.max(imgBot + REFLOW_GAP_PT, floor), effTop, h);
            if (target > effTop) {
              effTop = target;
              off.dx = 0;
              off.dw = 0;
            }
            degradedFloor.set(img, effTop + h + 2);
          }
        }
      } else {
        const curRight = bx + bw;
        const newRight = img.x - SIDE_GAP_PT;
        const shrink = curRight - newRight;
        if (shrink > 0) {
          const newW = bw - shrink;
          if (newW >= MIN_SIDE_TEXT_PT) {
            off.dw -= shrink;
          } else {
            const floor = degradedFloor.get(img) ?? 0;
            const target = clampTarget(Math.max(imgBot + REFLOW_GAP_PT, floor), effTop, h);
            if (target > effTop) {
              effTop = target;
              off.dx = 0;
              off.dw = 0;
            }
            degradedFloor.set(img, effTop + h + 2);
          }
        }
      }
    }

    // ── 3 · Cross-column no-overlap floor (see 1b note above). Runs after the
    // image step so wrap offsets are final; repeats until stable because
    // flooring below one pushed body can expose another.
    {
      let floored = true;
      while (floored) {
        floored = false;
        const bxL = b.x + off.dx;
        const bxR = bxL + Math.max(1, b.w + off.dw);
        for (const p of placed) {
          if (p.effTop <= p.y + 0.01) continue; // only PUSHED predecessors
          if (p.y + p.h0 > b.y + 0.5) continue; // not a natural stack predecessor
          if (p.effTop >= effTop + h) continue; // p starts at/below this block's body end
          const pBottom = p.effTop + p.h;
          if (pBottom <= effTop) continue; // p ends at/above this block's top
          if (p.x + p.w <= bxL || p.x >= bxR) continue; // spans never meet
          effTop = pBottom;
          // Fully clear of every image now → a side-wrap shift no longer
          // applies (the block resumes the full column below the images).
          if (off.dx !== 0 || off.dw !== 0) {
            const clearOfAll = imgs.every((img) => effTop >= img.y + img.h + REFLOW_GAP_PT);
            if (clearOfAll) { off.dx = 0; off.dw = 0; }
          }
          floored = true;
        }
      }
    }

    offsets.set(b.id, { dx: off.dx, dy: effTop - b.y, dw: off.dw });
    placed.push({
      x: b.x + off.dx,
      w: Math.max(1, b.w + off.dw),
      y: b.y,
      h0,
      effTop,
      h,
    });
    prev = { y: b.y, h0, effTop, h };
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
