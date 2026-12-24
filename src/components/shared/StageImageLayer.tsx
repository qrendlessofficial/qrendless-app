'use client';

// StageImageLayer — the PowerPoint image-object layer for the Edit PDF page
// stage (image section ONLY; the notepad text engine is untouched by this file).
//
//   · Pointer Events + setPointerCapture dragging (never slips off cursor,
//     works with mouse, pen and touch; state lives in refs for 60fps)
//   · 8 resize handles (corners aspect-locked, Shift = free stretch; edges
//     free on one axis) — rotation-aware math on rotated images
//   · top rotation stem with a live degree badge and 45° magnets
//   · PowerPoint smart snap guides: 6 px threshold against the page edges,
//     page center X/Y, print margins, sibling images and text blocks, drawn
//     as 1px magenta lines across the page
//   · minimal floating pill: Smart Wrap | Push Below | Float Over |
//     Duplicate | Delete
//   · onReflow() fires during every gesture so the host re-runs the Word-
//     style text reflow live — text slides out from under the image.

import { useRef, useState } from 'react';
import {
  Copy, Trash2, Layers, Stamp, MoveVertical, FlipHorizontal, FlipVertical, Lock, Unlock, Crop,
} from '@/components/shared/sprite-icons';
import {
  type StageImageObj, type BlockGeom, type ResizeHandleId,
  resizeBox, rotateDelta, pointerAngleDeg, magnetDeg,
  snapAxis, collectSnapTargets,
} from '@/lib/doc-stage';

const HANDLE_PX = 10;
const MIN_SIZE_PT = 12;
const ACCENT = '#7c3aed'; // matches the editor's existing selection violet

const HANDLES: Array<{ id: ResizeHandleId; style: React.CSSProperties }> = [
  { id: 'nw', style: { left: -HANDLE_PX / 2, top: -HANDLE_PX / 2, cursor: 'nwse-resize' } },
  { id: 'n', style: { left: 'calc(50% - ' + HANDLE_PX / 2 + 'px)', top: -HANDLE_PX / 2, cursor: 'ns-resize' } },
  { id: 'ne', style: { right: -HANDLE_PX / 2, top: -HANDLE_PX / 2, cursor: 'nesw-resize' } },
  { id: 'e', style: { right: -HANDLE_PX / 2, top: 'calc(50% - ' + HANDLE_PX / 2 + 'px)', cursor: 'ew-resize' } },
  { id: 'se', style: { right: -HANDLE_PX / 2, bottom: -HANDLE_PX / 2, cursor: 'nwse-resize' } },
  { id: 's', style: { left: 'calc(50% - ' + HANDLE_PX / 2 + 'px)', bottom: -HANDLE_PX / 2, cursor: 'ns-resize' } },
  { id: 'sw', style: { left: -HANDLE_PX / 2, bottom: -HANDLE_PX / 2, cursor: 'nesw-resize' } },
  { id: 'w', style: { left: -HANDLE_PX / 2, top: 'calc(50% - ' + HANDLE_PX / 2 + 'px)', cursor: 'ew-resize' } },
];

export interface StageImageLayerProps {
  /** Images on the CURRENT page, array order = z-order (last on top). */
  images: StageImageObj[];
  pxPerPt: number;
  pageWpt: number;
  pageHpt: number;
  selectedIds: string[];
  /** Natural (unreflowed) block geometry for snap targets. */
  snapBlocks: BlockGeom[];
  marginPt?: number;
  onSelect: (id: string, additive: boolean) => void;
  /** Replace the page's images. commit=false during gestures, true once at the end. */
  onChange: (next: StageImageObj[], commit: boolean) => void;
  /** Host re-runs text reflow (called during gestures after every change). */
  onReflow: () => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
  /** FIX 6 — Crop action for the single-image action pill (wired to the
   *  host's startCrop). Absent → the pill omits the Crop button. */
  onCrop?: (id: string) => void;
  /** FIX 5 — id of the image currently in crop mode: rendered at FULL
   *  opacity with pointer-events:none so the host's SVG crop frame is
   *  directly visible and draggable over it. */
  cropObjId?: string | null;
}

type DragState =
  | { kind: 'move'; id: string; startClientX: number; startClientY: number; orig: StageImageObj; moved: boolean }
  | { kind: 'resize'; id: string; handle: ResizeHandleId; startClientX: number; startClientY: number; orig: StageImageObj; free: boolean; moved: boolean }
  | { kind: 'rotate'; id: string; startClientX: number; startClientY: number; orig: StageImageObj; startPointerAngle: number; moved: boolean };

export default function StageImageLayer({
  images, pxPerPt, pageWpt, pageHpt, selectedIds, snapBlocks,
  marginPt = 36, onSelect, onChange, onReflow, onDuplicate, onDelete, onCrop, cropObjId,
}: StageImageLayerProps) {
  const dragRef = useRef<DragState | null>(null);
  const layerRef = useRef<HTMLDivElement | null>(null);
  const [guides, setGuides] = useState<{ xs: number[]; ys: number[] }>({ xs: [], ys: [] });
  const [rotatingId, setRotatingId] = useState<string | null>(null);
  // FIX 6 — the action pill is clamped inside [8px, containerWidth − pillWidth − 8px]
  // so it can never clip off the left/right edge of the page. The pill width is
  // measured after mount (it depends on the active buttons).
  const [pillW, setPillW] = useState(0);
  const measurePill = (el: HTMLDivElement | null) => {
    if (!el) return;
    const w = el.offsetWidth;
    if (w > 0 && Math.abs(w - pillW) > 1) setPillW(w);
  };
  const containerW = Math.max(1, pageWpt * (pxPerPt || 1));
  // NOTE — the pill is a child of the IMAGE WRAPPER (position:absolute inside
  // it), so its CSS `left` is wrapper-relative. The clamp targets PAGE space
  // [8px, containerWidth − pillWidth − 8px]: clamp the pill's PAGE-relative
  // center, then convert back to wrapper-relative left (translateX(-50%)
  // re-centers on the computed value).
  const pillLeftPx = (img: StageImageObj): number => {
    const ppt = pxPerPt || 1;
    const wrapperLeft = img.x * ppt;
    const center = wrapperLeft + (img.w * ppt) / 2;
    const half = pillW / 2;
    const min = 8 + half;
    const max = Math.max(min, containerW - 8 - half);
    return Math.min(Math.max(center, min), max) - wrapperLeft;
  };

  const capturePointer = (e: React.PointerEvent) => {
    // Capture on the event target (image wrapper / handle) — it stays
    // hit-testable even though the layer ROOT is pointer-events:none so
    // empty page areas fall through to text blocks and the host overlay.
    try { (e.currentTarget as Element).setPointerCapture?.(e.pointerId); } catch { /* released already */ }
  };

  const startMove = (e: React.PointerEvent, img: StageImageObj) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.stopPropagation();
    e.preventDefault();
    // FINAL PHASE 15c — locked images stay clickable (so the toolbar's
    // unlock control is reachable) but never start a move gesture.
    if (img.locked) { onSelect(img.id, e.shiftKey); return; }
    onSelect(img.id, e.shiftKey);
    capturePointer(e);
    dragRef.current = {
      kind: 'move', id: img.id,
      startClientX: e.clientX, startClientY: e.clientY,
      orig: { ...img }, moved: false,
    };
  };

  const startResize = (e: React.PointerEvent, img: StageImageObj, handle: ResizeHandleId) => {
    if (img.locked) return; // FINAL PHASE 15c — locked images cannot resize
    e.stopPropagation();
    e.preventDefault();
    capturePointer(e);
    dragRef.current = {
      kind: 'resize', id: img.id, handle,
      startClientX: e.clientX, startClientY: e.clientY,
      orig: { ...img },
      free: handle.length !== 2 ? true : e.shiftKey,
      moved: false,
    };
  };

  const startRotate = (e: React.PointerEvent, img: StageImageObj) => {
    if (img.locked) return; // FINAL PHASE 15c — locked images cannot rotate
    e.stopPropagation();
    e.preventDefault();
    capturePointer(e);
    const c = boxCenterPx(img);
    dragRef.current = {
      kind: 'rotate', id: img.id,
      startClientX: e.clientX, startClientY: e.clientY,
      orig: { ...img },
      startPointerAngle: pointerAngleDeg(c.x, c.y, e.clientX, e.clientY) - (img.rotation % 360),
      moved: false,
    };
    setRotatingId(img.id);
  };

  const boxCenterPx = (img: StageImageObj) => {
    const rect = layerRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return {
      x: rect.left + ((img.x + img.w / 2) / pageWpt) * rect.width,
      y: rect.top + ((img.y + img.h / 2) / pageHpt) * rect.height,
    };
  };

  const patch = (id: string, fields: Partial<StageImageObj>, commit: boolean) => {
    const next = images.map((im) => (im.id === id ? { ...im, ...fields } : im));
    onChange(next, commit);
    onReflow();
  };

  const onLayerPointerMove = (e: React.PointerEvent) => {
    const st = dragRef.current;
    if (!st) return;
    const rect = layerRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return;
    const dxPt = ((e.clientX - st.startClientX) / rect.width) * pageWpt;
    const dyPt = ((e.clientY - st.startClientY) / rect.height) * pageHpt;
    const targets = collectSnapTargets(images, snapBlocks, pageWpt, pageHpt, marginPt, st.id);
    const thrX = 6 / (pxPerPt || 1);
    const thrY = thrX;

    if (st.kind === 'move') {
      if (Math.abs(e.clientX - st.startClientX) + Math.abs(e.clientY - st.startClientY) > 2) st.moved = true;
      let nx = st.orig.x + dxPt;
      let ny = st.orig.y + dyPt;
      const sx = snapAxis(nx, st.orig.w, targets.xs, thrX);
      const sy = snapAxis(ny, st.orig.h, targets.ys, thrY);
      nx = Math.min(Math.max(-st.orig.w * 0.4, sx.value), pageWpt - st.orig.w * 0.6);
      ny = Math.min(Math.max(-st.orig.h * 0.4, sy.value), pageHpt - st.orig.h * 0.6);
      setGuides({ xs: sx.guide != null ? [sx.guide] : [], ys: sy.guide != null ? [sy.guide] : [] });
      patch(st.id, { x: nx, y: ny }, false);
    } else if (st.kind === 'resize') {
      if (Math.abs(dxPt) + Math.abs(dyPt) > 0.5) st.moved = true;
      const local = rotateDelta(dxPt, dyPt, st.orig.rotation || 0);
      const free = st.handle.length !== 2 ? true : (st.free !== e.shiftKey);
      const box = resizeBox(st.orig, st.handle, local.dx, local.dy, free, MIN_SIZE_PT, MIN_SIZE_PT);
      patch(st.id, { x: box.x, y: box.y, w: box.w, h: box.h }, false);
    } else {
      // rotate — live degree badge, 45° magnets
      const c = boxCenterPx(st.orig);
      const deg = pointerAngleDeg(c.x, c.y, e.clientX, e.clientY) - st.startPointerAngle;
      const snapped = magnetDeg(((deg % 360) + 360) % 360);
      st.moved = true;
      patch(st.id, { rotation: Math.round(snapped * 10) / 10 }, false);
    }
  };

  const endGesture = () => {
    const st = dragRef.current;
    dragRef.current = null;
    setRotatingId(null);
    setGuides({ xs: [], ys: [] });
    if (st && st.moved) patch(st.id, {}, true); // commit final position → history
  };

  const selectedSet = new Set(selectedIds);

  return (
    <div
      ref={layerRef}
      className="absolute inset-0 select-none"
      style={{ touchAction: 'none', pointerEvents: 'none' }}
      onPointerMove={onLayerPointerMove}
      onPointerUp={endGesture}
      onPointerCancel={endGesture}
    >
      {/* Smart-guide lines (1px magenta, full page) */}
      {guides.xs.map((g, i) => (
        <div key={`gx${i}`} className="absolute" style={{ left: g * pxPerPt - 0.5, top: 0, width: 1, height: pageHpt * pxPerPt, background: '#ec4899', zIndex: 40, pointerEvents: 'none' }} />
      ))}
      {guides.ys.map((g, i) => (
        <div key={`gy${i}`} className="absolute" style={{ top: g * pxPerPt - 0.5, left: 0, height: 1, width: pageWpt * pxPerPt, background: '#ec4899', zIndex: 40, pointerEvents: 'none' }} />
      ))}

      {images.map((img) => {
        const sel = selectedSet.has(img.id);
        // FIX 5 — the image in crop mode stays FULLY opaque and click-through:
        // the host's SVG crop frame (4-strip dimmed mask + draggable rect) must
        // be directly visible and must receive every pointer event.
        const cropping = cropObjId === img.id;
        return (
          <div
            key={img.id}
            data-stage-image={img.id}
            className="absolute"
            style={{
              left: img.x * pxPerPt,
              top: img.y * pxPerPt,
              width: img.w * pxPerPt,
              height: img.h * pxPerPt,
              transform: img.rotation ? `rotate(${img.rotation}deg)` : undefined,
              touchAction: 'none',
              pointerEvents: cropping ? 'none' : 'auto', // only the images themselves intercept clicks
              zIndex: 20,
              cursor: 'move',
            }}
            onPointerDown={(e) => startMove(e, img)}
          >
            <img
              src={img.src}
              alt="Placed image"
              draggable={false}
              style={{
                width: '100%', height: '100%',
                // FIX 3 — the image in crop mode is ALWAYS fully visible:
                // opacity 1, visibility visible, click-through — the host's
                // SVG crop frame (4-strip dimmed mask + draggable rect) sits
                // directly over it and receives every pointer event.
                opacity: cropping ? 1 : img.opacity,
                visibility: 'visible',
                pointerEvents: 'none',
                display: 'block',
                // FINAL PHASE 15b — flip preview mirrors about the box center,
                // the exact transform the PDF export reproduces with
                // scale(±1, ±1) in stage-image-export.
                transform: img.flipH && img.flipV
                  ? 'scale(-1, -1)'
                  : img.flipH
                    ? 'scaleX(-1)'
                    : img.flipV
                      ? 'scaleY(-1)'
                      : undefined,
              }}
            />
            {/* selection ring — hidden the moment the image is deselected */}
            {sel && (
              <div className="absolute inset-0 pointer-events-none" style={{ outline: `1.5px solid ${ACCENT}` }} />
            )}
            {/* hover affordance on unselected images — whisper-quiet */}
            {!sel && (
              <div className="absolute inset-0 pointer-events-none opacity-0 hover:opacity-100 transition-opacity duration-150" style={{ outline: '1px solid rgba(124,58,237,0.20)' }} />
            )}

            {sel && (
              <>
                {img.locked ? (
                  /* FINAL PHASE 15c — a locked image shows only the unlock
                     control: no resize handles, no rotate stem, no destructive
                     actions while it is protected. */
                  <div
                    role="toolbar"
                    aria-label="Locked image options"
                    className="absolute flex items-center gap-0.5 rounded-full border border-slate-200 bg-white px-1.5 py-1"
                    style={{
                      top: -44, left: pillLeftPx(img), transform: 'translateX(-50%)',
                      boxShadow: '0 4px 14px rgba(15,23,42,0.14)', zIndex: 35,
                      touchAction: 'none',
                    }}
                    ref={measurePill}
                    onPointerDown={(e) => e.stopPropagation()}
                  >
                    <span className="px-1 text-[10px] font-semibold text-slate-500">Locked</span>
                    <PillBtn title="Unlock" onClick={() => patch(img.id, { locked: false }, true)}>
                      <Unlock className="h-3.5 w-3.5" />
                    </PillBtn>
                  </div>
                ) : (
                  <>
                {HANDLES.map((h) => (
                  <div
                    key={h.id}
                    onPointerDown={(e) => startResize(e, img, h.id)}
                    style={{
                      position: 'absolute', width: HANDLE_PX, height: HANDLE_PX,
                      borderRadius: 9999, background: '#ffffff',
                      border: `1.5px solid ${ACCENT}`, zIndex: 25, touchAction: 'none',
                      ...h.style,
                    }}
                  />
                ))}
                {/* rotation stem + grab handle */}
                <div style={{ position: 'absolute', left: '50%', top: -26, width: 1.5, height: 26, background: ACCENT, transform: 'translateX(-50%)', pointerEvents: 'none' }} />
                <div
                  onPointerDown={(e) => startRotate(e, img)}
                  style={{
                    position: 'absolute', left: '50%', top: -34, width: 14, height: 14,
                    marginLeft: -7, borderRadius: 9999, background: '#ffffff',
                    border: `1.5px solid ${ACCENT}`, cursor: 'grab', zIndex: 25, touchAction: 'none',
                  }}
                />
                {rotatingId === img.id && (
                  <div
                    className="absolute rounded-full text-white"
                    style={{ left: '50%', top: -50, transform: 'translateX(-50%)', fontSize: 11, padding: '1px 8px', zIndex: 30, pointerEvents: 'none', background: ACCENT }}
                  >
                    {Math.round(img.rotation)}°
                  </div>
                )}

                {/* minimal floating pill — layout modes + duplicate + delete.
                    Sits ABOVE the rotation stem (top:-84) so the rotate grab
                    handle at top:-34 stays fully exposed — the old -46 position
                    geometrically covered the handle with the pill (both centered
                    at left:50%) and made rotation impossible to grab. */}
                <div
                  role="toolbar"
                  aria-label="Image options"
                  className="absolute flex items-center gap-0.5 rounded-full border border-slate-200 bg-white px-1.5 py-1"
                  style={{
                    top: -84, left: pillLeftPx(img), transform: 'translateX(-50%)',
                    boxShadow: '0 4px 14px rgba(15,23,42,0.14)', zIndex: 35,
                    touchAction: 'none',
                  }}
                  ref={measurePill}
                  onPointerDown={(e) => e.stopPropagation()}
                >
                  <PillBtn title="Auto-adjust text (smart wrap)" active={img.layout === 'smart'} onClick={() => patch(img.id, { layout: 'smart' }, true)}>
                    <Layers className="h-3.5 w-3.5" />
                  </PillBtn>
                  <PillBtn title="Push text below" active={img.layout === 'push'} onClick={() => patch(img.id, { layout: 'push' }, true)}>
                    <MoveVertical className="h-3.5 w-3.5" />
                  </PillBtn>
                  <PillBtn title="Float over text (logo / stamp)" active={img.layout === 'float'} onClick={() => patch(img.id, { layout: 'float' }, true)}>
                    <Stamp className="h-3.5 w-3.5" />
                  </PillBtn>
                  <div style={{ width: 1, height: 16, background: '#e2e8f0', margin: '0 2px' }} />
                  {/* FINAL PHASE 15b — flip H/V (preview + export stay 1:1) and
                      15c — lock (blocks move/resize/rotate/delete/nudge). */}
                  <PillBtn title="Flip horizontal" active={img.flipH} onClick={() => patch(img.id, { flipH: !img.flipH }, true)}>
                    <FlipHorizontal className="h-3.5 w-3.5" />
                  </PillBtn>
                  <PillBtn title="Flip vertical" active={img.flipV} onClick={() => patch(img.id, { flipV: !img.flipV }, true)}>
                    <FlipVertical className="h-3.5 w-3.5" />
                  </PillBtn>
                  <div style={{ width: 1, height: 16, background: '#e2e8f0', margin: '0 2px' }} />
                  {/* FIX 6 — Crop lives in the image's own action pill (the
                      generic toolbar never renders for an image-only
                      selection, so this is THE single Crop entry point). */}
                  {onCrop && (
                    <PillBtn title="Crop image" onClick={() => onCrop(img.id)}>
                      <Crop className="h-3.5 w-3.5" />
                    </PillBtn>
                  )}
                  <div style={{ width: 1, height: 16, background: '#e2e8f0', margin: '0 2px' }} />
                  <PillBtn title="Lock (no move / resize / delete)" active={img.locked} onClick={() => patch(img.id, { locked: true }, true)}>
                    <Lock className="h-3.5 w-3.5" />
                  </PillBtn>
                  <div style={{ width: 1, height: 16, background: '#e2e8f0', margin: '0 2px' }} />
                  <PillBtn title="Duplicate" onClick={() => onDuplicate(img.id)}>
                    <Copy className="h-3.5 w-3.5" />
                  </PillBtn>
                  <PillBtn title="Delete" danger onClick={() => onDelete(img.id)}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </PillBtn>
                </div>
              </>
                )}
              </>
            )}
          </div>
        );
      })}
    </div>
  );
}

function PillBtn({ children, title, active, danger, onClick }: {
  children: React.ReactNode; title: string; active?: boolean; danger?: boolean; onClick: () => void;
}) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      className={
        'flex h-6 min-w-6 items-center justify-center rounded-full px-1 transition-colors ' +
        (active
          ? 'bg-[#7c3aed] text-white'
          : danger
            ? 'text-red-500 hover:bg-red-50'
            : 'text-slate-600 hover:bg-slate-100')
      }
      onPointerDown={(e) => e.stopPropagation()}
      onClick={onClick}
    >
      {children}
    </button>
  );
}
