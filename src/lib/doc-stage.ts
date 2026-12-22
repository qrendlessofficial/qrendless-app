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
/** Fraction of the page width a newly inserted image may span (spec: 40%). */
export const IMAGE_MAX_WIDTH_FRAC = 0.4;
/** Fraction of the page height a newly inserted image may span (spec: 50%). */
export const IMAGE_MAX_HEIGHT_FRAC = 0.5;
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

/** Minimum edge (pt) a newly inserted image keeps — a tiny icon must still
 *  be grabbable (spec: "minimum about 28 pt"). */
export const MIN_IMAGE_EDGE_PT = 28;

/** Default placement rect for a newly inserted image: fits within 40% of the
 *  page width AND 50% of the page height (aspect preserved), never smaller
 *  than ~28 pt, and clamped FULLY inside the page so a tall photo can never
 *  run off the bottom. The box is centered on the requested point (the
 *  visible-page center or the pointer/drop position). */
export function defaultImageRect(
  natW: number,
  natH: number,
  pageWpt: number,
  pageHpt: number,
  atX?: number,
  atY?: number,
): { x: number; y: number; w: number; h: number } {
  const W = Math.max(1, pageWpt);
  const H = Math.max(1, pageHpt);
  const nw = Math.max(1, natW || 1);
  const nh = Math.max(1, natH || 1);
  let scale = Math.min((W * IMAGE_MAX_WIDTH_FRAC) / nw, (H * IMAGE_MAX_HEIGHT_FRAC) / nh);
  // A tiny icon still lands at a usable size — but never beyond the page.
  scale = Math.max(scale, MIN_IMAGE_EDGE_PT / Math.max(nw, nh));
  scale = Math.min(scale, W / nw, H / nh);
  const w = Math.max(1, nw * scale);
  const h = Math.max(1, nh * scale);
  const cx = atX ?? W / 2;
  const cy = atY ?? H / 3;
  return {
    x: Math.min(Math.max(0, cx - w / 2), Math.max(0, W - w)),
    y: Math.min(Math.max(0, cy - h / 2), Math.max(0, H - h)),
    w,
    h,
  };
}

// ─── JPEG EXIF orientation (pure byte parse) ─────────────────────────────────

/**
 * Read the EXIF orientation flag (1..8) from JPEG bytes, or 0 when absent.
 * A phone photo with a rotation flag renders upright in the browser (the
 * image decoder applies the flag) but pdf-lib embeds the RAW bytes — the
 * saved PDF would show it rotated. Anything > 1 must be re-encoded through
 * the canvas (which applies the orientation) before saving.
 */
export function readJpegExifOrientation(bytes: Uint8Array): number {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return 0; // not JPEG
  let i = 2;
  while (i + 4 <= bytes.length) {
    if (bytes[i] !== 0xff) return 0;
    const marker = bytes[i + 1];
    if (marker === 0xd8 || (marker >= 0xd0 && marker <= 0xd7) || marker === 0x01) { i += 2; continue; }
    if (marker === 0xda) return 0; // start of scan — EXIF never comes later
    const segLen = (bytes[i + 2] << 8) | bytes[i + 3];
    if (segLen < 2) return 0;
    if (marker === 0xe1) {
      const segStart = i + 4;
      if (
        segStart + 6 <= bytes.length
        && bytes[segStart] === 0x45 // 'E'
        && bytes[segStart + 1] === 0x78 // 'x'
        && bytes[segStart + 2] === 0x69 // 'i'
        && bytes[segStart + 3] === 0x66 // 'f'
        && bytes[segStart + 4] === 0x00
        && bytes[segStart + 5] === 0x00
      ) {
        return parseTiffOrientation(bytes, segStart + 6, Math.min(i + 2 + segLen, bytes.length));
      }
    }
    i += 2 + segLen;
  }
  return 0;
}

function parseTiffOrientation(b: Uint8Array, start: number, end: number): number {
  if (start + 8 > end) return 0;
  const little = b[start] === 0x49 && b[start + 1] === 0x49; // 'II'
  const big = b[start] === 0x4d && b[start + 1] === 0x4d; // 'MM'
  if (!little && !big) return 0;
  const u16 = (o: number) => (little ? b[o] | (b[o + 1] << 8) : (b[o] << 8) | b[o + 1]);
  const u32 = (o: number) => (little
    ? ((b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0)
    : (((b[o] << 24) | (b[o + 1] << 16) | (b[o + 2] << 8) | b[o + 3]) >>> 0));
  if (u16(start + 2) !== 42) return 0; // TIFF magic
  const ifd0 = u32(start + 4);
  const ifdOff = start + ifd0;
  if (ifdOff + 2 > end) return 0;
  const count = u16(ifdOff);
  for (let k = 0; k < count; k++) {
    const e = ifdOff + 2 + k * 12;
    if (e + 12 > end) break;
    if (u16(e) === 0x0112) {
      const v = u16(e + 8);
      return v >= 1 && v <= 8 ? v : 0;
    }
  }
  return 0;
}

// ─── Derived layout solver (v3 — pure, deterministic, additive) ───────────────

export interface SolverBlock {
  id: string;
  /** Natural left edge (pt, top-left origin). NEVER a pushed position. */
  x: number;
  /** Natural top edge (pt). */
  y: number;
  /** Natural wrapping width (pt). */
  w: number;
  /** Current measured height at natural width (pt). */
  h: number;
  /** Frozen baseline height (pt), captured once when the block was first
   *  established. Growth = h − h0; nothing else ever moves a block. */
  h0: number;
  /** FALSE → this block is pushed by others but never pushes anything
   *  (user-added text boxes, invisible cover holders). Default true. */
  canPush?: boolean;
}

export interface SolverObstacle {
  /** Left edge of the UNROTATED box (pt). */
  x: number;
  /** Top edge of the UNROTATED box (pt). */
  y: number;
  /** Unrotated width (pt). */
  w: number;
  /** Unrotated height (pt). */
  h: number;
  /** Degrees clockwise about the box center — the solver uses the rotated
   *  bounding box (same convention as the on-screen CSS transform). */
  rotation?: number;
  /** float → never moves text. push → overlapped text moves below.
   *  smart → wraps text beside while enough reading width stays free. */
  mode: ImageLayoutMode;
}

export interface SolverOffset {
  dx: number;
  dy: number;
  dw: number;
}

/** Fraction of a block's width that must stay free for a "smart" side wrap. */
export const SMART_WRAP_MIN_FRAC = 0.45;
/** Absolute floor (pt) of that free width (spec: "minimum 110 pt"). */
export const SMART_WRAP_MIN_PT = 110;

/** Axis-aligned bounding box of a box rotated by `deg` about its center. */
function rotatedBBox(w: number, h: number, deg: number): { w: number; h: number } {
  if (!deg) return { w, h };
  const rad = (deg * Math.PI) / 180;
  const c = Math.abs(Math.cos(rad));
  const s = Math.abs(Math.sin(rad));
  return { w: w * c + h * s, h: w * s + h * c };
}

/**
 * THE one layout function. Store only natural block positions (x, y, width);
 * this computes every on-screen offset (dx, dy, dw) additively, so moving,
 * deleting, undoing or re-flowing anything returns EXACTLY to the stored
 * layout with zero drift.
 *
 * Guarantees:
 *  · Deterministic: same inputs → same outputs; running it twice changes
 *    nothing (the output feeds nothing back into the inputs).
 *  · Flow rule: when a block grows (measured height > frozen baseline h0),
 *    only blocks below it in the same column (horizontal span overlap) are
 *    pushed down by exactly that growth. Side-by-side blocks never push
 *    each other, and two columns growing together are counted once — the
 *    full-width block below them takes the MAX of the two pushes.
 *  · Shrinking never pulls anything up: growth = max(0, h − h0) by
 *    construction (flowMin only ever raises effTop).
 *  · Non-pushing blocks (canPush = false) are moved by others but never
 *    move anyone.
 *  · Obstacles: "float" is ignored entirely; "push" moves overlapped text
 *    below the obstacle; "smart" wraps the text beside it only when at
 *    least 45% of the block's width (minimum 110 pt) stays free, otherwise
 *    it degrades to a clean push-below. Rotated obstacles use their
 *    bounding box. Pushed or narrowed blocks feed the flow rule for the
 *    blocks beneath them.
 *  · No new overlaps: a pushed block is floored below every pushed
 *    predecessor it naturally stacks over, so a random layout can never
 *    create an overlap between blocks that did not overlap originally.
 */
export function solveDerivedLayout(
  blocks: SolverBlock[],
  obstacles: SolverObstacle[],
): Map<string, SolverOffset> {
  const offsets = new Map<string, SolverOffset>();
  for (const b of blocks) offsets.set(b.id, { dx: 0, dy: 0, dw: 0 });
  if (blocks.length === 0) return offsets;

  const obs = obstacles
    .filter((o) => o.mode !== 'float' && o.w > 0 && o.h > 0)
    .map((o) => {
      const bb = rotatedBBox(o.w, o.h, o.rotation ?? 0);
      const cx = o.x + o.w / 2;
      const cy = o.y + o.h / 2;
      return { x: cx - bb.w / 2, y: cy - bb.h / 2, w: bb.w, h: bb.h, mode: o.mode };
    })
    .sort((a, b) => a.y - b.y || a.x - b.x);

  const sorted = [...blocks].sort((a, b) => a.y - b.y || a.x - b.x);
  // Effective rects of already-placed blocks, in natural-y order. Drives the
  // flow rule (growth pushes) and the no-overlap floor.
  const placed: { x: number; w: number; y: number; h0: number; effTop: number; h: number; canPush: boolean }[] = [];

  for (const b of sorted) {
    const h = Math.max(1, b.h);
    const h0 = Math.max(1, b.h0 || h);
    let effLeft = b.x;
    let effTop = b.y;
    let effW = Math.max(1, b.w);

    // ── 1 · Flow rule: growth of same-column predecessors pushes down. ──
    for (const p of placed) {
      if (!p.canPush) continue; // user boxes / cover holders never push
      if (p.y + p.h0 > b.y + 0.5) continue; // not a natural stack predecessor
      if (p.x >= effLeft + effW || p.x + p.w <= effLeft) continue; // another column
      // pitch = the ORIGINAL gap between the two blocks. With the
      // predecessor reverted (effTop = p.y, h = h0) the constraint reduces
      // to exactly b.y → an unpushed chain reproduces natural positions
      // bit-for-bit, and growing then reverting returns exact zeros.
      const pitch = Math.max(0, b.y - (p.y + p.h0));
      const flowMin = p.effTop + p.h + pitch;
      if (flowMin > effTop) effTop = flowMin;
    }

    // ── 2 · Obstacle interaction (walk top-down). ──
    for (const o of obs) {
      if (effTop >= o.y + o.h + REFLOW_GAP_PT) continue; // clears below
      if (effTop + h <= o.y) continue; // entirely above
      if (effLeft + effW <= o.x || effLeft >= o.x + o.w) continue; // no horizontal overlap

      if (o.mode === 'push') {
        effTop = Math.max(effTop, o.y + o.h + REFLOW_GAP_PT);
        effLeft = b.x;
        effW = Math.max(1, b.w);
        continue;
      }

      // smart — wrap beside while a readable column remains.
      const imgCenter = o.x + o.w / 2;
      const blockCenter = effLeft + effW / 2;
      const minFree = Math.max(SMART_WRAP_MIN_FRAC * b.w, SMART_WRAP_MIN_PT);
      if (imgCenter <= blockCenter) {
        const newLeft = o.x + o.w + SIDE_GAP_PT;
        const shift = newLeft - effLeft;
        if (shift > 0) {
          const freeW = effW - shift;
          if (freeW >= minFree) {
            effLeft = newLeft;
            effW = freeW;
          } else {
            effTop = Math.max(effTop, o.y + o.h + REFLOW_GAP_PT);
            effLeft = b.x;
            effW = Math.max(1, b.w);
          }
        }
      } else {
        const newRight = o.x - SIDE_GAP_PT;
        const shrink = effLeft + effW - newRight;
        if (shrink > 0) {
          const freeW = effW - shrink;
          if (freeW >= minFree) {
            effW = freeW;
          } else {
            effTop = Math.max(effTop, o.y + o.h + REFLOW_GAP_PT);
            effLeft = b.x;
            effW = Math.max(1, b.w);
          }
        }
      }
    }

    // ── 3 · No-overlap floor vs pushed predecessors (repeat until stable —
    // flooring below one body can expose another). EVERY pushed body is
    // collision-repaired here — including a user text box that an image
    // shoved — while the FLOW rule above still respects canPush, so typing
    // inside a user box (growth in place, effTop == y → not "pushed")
    // never moves anything. ──
    for (;;) {
      let floored = false;
      for (const p of placed) {
        if (p.effTop <= p.y + 0.01) continue; // only PUSHED predecessors
        if (p.effTop >= effTop + h) continue; // p starts at/below this body's end
        if (p.effTop + p.h <= effTop) continue; // p ends at/above this top
        if (p.x >= effLeft + effW || p.x + p.w <= effLeft) continue; // spans never meet
        effTop = p.effTop + p.h;
        // Fully clear of every obstacle → a side-wrap shift no longer
        // applies (the block resumes the full column below them).
        if ((effLeft !== b.x || effW !== Math.max(1, b.w))
          && obs.every((o) => effTop >= o.y + o.h + REFLOW_GAP_PT)) {
          effLeft = b.x;
          effW = Math.max(1, b.w);
        }
        floored = true;
      }
      if (!floored) break;
    }

    offsets.set(b.id, { dx: effLeft - b.x, dy: effTop - b.y, dw: effW - b.w });
    placed.push({ x: effLeft, w: effW, y: b.y, h0, effTop, h, canPush: b.canPush !== false });
  }
  return offsets;
}

// ─── Page re-keying helpers (mid-document page breaks) ──────────────────────
// A page break inserted after display page `breakAfter` turns every page
// AFTER it one page later. Every page-number-keyed structure must follow or
// the records and their keys desynchronize (silent data loss / corruption).
// All helpers are PURE: they never mutate the input and never feed the
// solver's output back into its inputs.

/**
 * Shift every record array keyed by a page number greater than `breakAfter`
 * down by one page (key AND each item's own `page` field). Pages at or before
 * the break keep their key. Returns a NEW record; the input is untouched.
 */
export function shiftPageRecords<T extends { page: number }>(
  rec: Record<number, T[]>,
  breakAfter: number,
): Record<number, T[]> {
  const out: Record<number, T[]> = {};
  for (const [k, v] of Object.entries(rec)) {
    const n = Number(k);
    if (n > breakAfter) {
      out[n + 1] = v.map((item) => ({ ...item, page: item.page + 1 }));
    } else {
      out[n] = v;
    }
  }
  return out;
}

/**
 * Shift the inserted-page marks greater than `breakAfter` down by one page
 * AND register the freshly inserted page (`breakAfter + 1`) as blank.
 * Returns a NEW set; the input is untouched.
 */
export function shiftPageSet(set: Set<number>, breakAfter: number): Set<number> {
  const out = new Set<number>();
  for (const p of set) {
    out.add(p > breakAfter ? p + 1 : p);
  }
  out.add(breakAfter + 1);
  return out;
}

/**
 * Shift every string record keyed by a page number greater than `breakAfter`
 * down by one page (page background colors). Returns a NEW record; the input
 * is untouched.
 */
export function shiftPageStringRecord(
  rec: Record<number, string>,
  breakAfter: number,
): Record<number, string> {
  const out: Record<number, string> = {};
  for (const [k, v] of Object.entries(rec)) {
    const n = Number(k);
    out[n > breakAfter ? n + 1 : n] = v;
  }
  return out;
}

// ─── Table continuation (tall tables split at a row boundary) ───────────────

export interface SplitTableRowsResult {
  headRows: number;
  tailRows: number;
  /** Row-major cells kept by the head table. */
  headCells: string[];
  /** Row-major cells moved to the tail (continuation) table. */
  tailCells: string[];
}

/**
 * Split a uniform-grid table so its head holds at most `maxRows` rows.
 * Cells are split row-major; concatenating head + tail restores the original
 * order exactly (no cell is ever dropped). Returns null when the table
 * already fits (`rows <= maxRows`) or no row can fit (`maxRows <= 0`).
 */
export function splitTableRows(
  table: { rows?: number; cols?: number; cells?: string[] },
  maxRows: number,
): SplitTableRowsResult | null {
  const rows = Math.max(1, Math.floor(table.rows ?? 1));
  const cols = Math.max(1, Math.floor(table.cols ?? 1));
  if (!(maxRows >= 1) || rows <= maxRows) return null;
  const cells = table.cells ?? Array.from({ length: rows * cols }, () => '');
  const cut = maxRows * cols;
  return {
    headRows: maxRows,
    tailRows: rows - maxRows,
    headCells: cells.slice(0, cut),
    tailCells: cells.slice(cut),
  };
}

// ─── Overflow detection (preview banner + reflow share ONE rule) ────────────

/**
 * Ids of blocks whose FINAL bottom (natural y + solver dy + measured height)
 * extends past the printable area bottom (`pageHeightPt - marginBottomPt`).
 *
 * This is the SAME rule the export's bottom-overflow warning uses, extracted
 * into one pure function so the on-screen banner, the automatic reflow and
 * the save-time warning can never disagree about what "no longer fits"
 * means. The export convention (margin = 4 pt) is the default.
 */
export function computeOverflowingBlocks(
  blocks: SolverBlock[],
  offsets: Map<string, SolverOffset>,
  pageHeightPt: number,
  marginBottomPt = 4,
): Set<string> {
  const out = new Set<string>();
  const limit = pageHeightPt - marginBottomPt;
  for (const b of blocks) {
    const off = offsets.get(b.id);
    const bottom = b.y + (off?.dy ?? 0) + b.h;
    if (bottom > limit) out.add(b.id);
  }
  return out;
}
