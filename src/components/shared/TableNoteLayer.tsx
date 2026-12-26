'use client';

// TableNoteLayer — interactive table + sticky-note objects for the Edit PDF
// page stage (Insert + menu section ONLY).
//
//   · Table: CSS-grid of contenteditable cells — click any cell to type,
//     row/column add/delete from the selected grip bar, drag to move via the
//     grip, resizes through the host's generic bottom-right handle.
//   · Sticky note: yellow annotation card with a drag grip, collapse toggle
//     and inline comment textarea. Export inclusion is controlled by the
//     host's "Include sticky notes" toggle (the layer itself always shows it).
//
// The layer ROOT is pointer-events:none and click-through — the notepad text
// blocks, image layer and canvas below keep working completely untouched.
// Geometry updates are patched through onChange(commit) so Undo/Redo and the
// pdf-lib export see exactly the same objects.

import { useRef } from 'react';
import {
  ChevronDown, ChevronUp, Grip, Move, Plus, Trash2, X, Minus,
} from '@/components/shared/sprite-icons';

const ACCENT = '#7c3aed';
const TABLE_BORDER = '#475569';

export interface TablePatch {
  rows?: number;
  cols?: number;
  cells?: string[];
}
export interface NotePatch {
  x?: number;
  y?: number;
  text?: string;
  collapsed?: boolean;
}

export interface TableNoteLayerProps {
  pxPerPt: number;
  pageWpt: number;
  pageHpt: number;
  selectedIds: string[];
  onSelect: (id: string, additive: boolean) => void;
  /** Patch one object; commit=true records history (blur / gesture end). */
  onPatch: (id: string, patch: Record<string, unknown>, commit: boolean) => void;
  onDelete: (id: string) => void;
  tables: Array<{
    id: string; page: number; x: number; y: number; w: number; h: number;
    rows: number; cols: number; cells: string[]; color: string;
  }>;
  notes: Array<{
    id: string; page: number; x: number; y: number; w: number; h: number;
    text: string; color: string; collapsed?: boolean;
  }>;
}

type DragState =
  | { kind: 'move-table'; id: string; startClientX: number; startClientY: number; origX: number; origY: number; moved: boolean }
  | { kind: 'move-note'; id: string; startClientX: number; startClientY: number; origX: number; origY: number; moved: boolean };

export default function TableNoteLayer({
  pxPerPt, pageWpt, pageHpt, selectedIds, onSelect, onPatch, onDelete, tables, notes,
}: TableNoteLayerProps) {
  const dragRef = useRef<DragState | null>(null);
  const layerRef = useRef<HTMLDivElement | null>(null);
  const selectedSet = new Set(selectedIds);

  const capture = (e: React.PointerEvent) => {
    try { (e.currentTarget as Element).setPointerCapture?.(e.pointerId); } catch { /* released */ }
  };

  const startMove = (e: React.PointerEvent, id: string, x: number, y: number, kind: 'move-table' | 'move-note') => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.stopPropagation();
    e.preventDefault();
    onSelect(id, e.shiftKey);
    capture(e);
    dragRef.current = { kind, id, startClientX: e.clientX, startClientY: e.clientY, origX: x, origY: y, moved: false };
  };

  const onMove = (e: React.PointerEvent) => {
    const st = dragRef.current;
    if (!st) return;
    const rect = layerRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return;
    const dxPt = ((e.clientX - st.startClientX) / rect.width) * pageWpt;
    const dyPt = ((e.clientY - st.startClientY) / rect.height) * pageHpt;
    if (Math.abs(e.clientX - st.startClientX) + Math.abs(e.clientY - st.startClientY) > 2) st.moved = true;
    const nx = Math.min(Math.max(-40, st.origX + dxPt), pageWpt - 24);
    const ny = Math.min(Math.max(0, st.origY + dyPt), pageHpt - 12);
    onPatch(st.id, { x: nx, y: ny }, false);
  };

  const endMove = () => {
    const st = dragRef.current;
    dragRef.current = null;
    if (st && st.moved) onPatch(st.id, {}, true);
  };

  const clampCellText = (t: string) => t.replace(/\r/g, '');

  return (
    <div
      ref={layerRef}
      className="absolute inset-0 select-none"
      style={{ touchAction: 'none', pointerEvents: 'none' }}
      onPointerMove={onMove}
      onPointerUp={endMove}
      onPointerCancel={endMove}
    >
      {tables.map((t) => {
        const sel = selectedSet.has(t.id);
        const cellCount = Math.max(1, t.rows * t.cols);
        const cells = Array.from({ length: cellCount }, (_, i) => clampCellText(t.cells?.[i] ?? ''));
        const patchCell = (idx: number, value: string) => {
          const next = [...(t.cells ?? [])];
          while (next.length < cellCount) next.push('');
          next[idx] = value;
          onPatch(t.id, { cells: next }, false);
        };
        return (
          <div
            key={t.id}
            data-table-obj={t.id}
            className="absolute"
            style={{
              left: t.x * pxPerPt,
              top: t.y * pxPerPt,
              width: t.w * pxPerPt,
              height: t.h * pxPerPt,
              zIndex: 18,
              pointerEvents: 'none',
            }}
          >
            {/* Grip bar: select + drag + row/col ops (the grid below stays a
                pure typing surface — cell clicks never start a drag) */}
            <div
              className="absolute flex items-center gap-1 rounded-t-md border border-b-0 px-1"
              style={{
                left: 0, top: -22, height: 22,
                background: sel ? '#f5f3ff' : '#f8fafc',
                borderColor: sel ? ACCENT : '#e2e8f0',
                pointerEvents: 'auto', touchAction: 'none', cursor: 'move',
              }}
              onPointerDown={(e) => startMove(e, t.id, t.x, t.y, 'move-table')}
            >
              <Grip className="h-3.5 w-3.5 text-slate-400" />
              <Move className="h-3 w-3 text-slate-400" />
              <span className="text-[10px] font-bold text-slate-500 px-0.5">{t.rows}×{t.cols}</span>
              {sel && (
                <span className="flex items-center gap-0.5">
                  <button
                    type="button"
                    title="Add row"
                    aria-label="Add table row"
                    className="inline-flex h-4 w-4 items-center justify-center rounded text-slate-600 hover:bg-violet-100"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={() => {
                      const nextCells = [...(t.cells ?? [])];
                      for (let c = 0; c < t.cols; c++) nextCells.push('');
                      onPatch(t.id, { rows: t.rows + 1, cells: nextCells }, true);
                    }}
                  >
                    <Plus className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    title="Remove row"
                    aria-label="Remove table row"
                    className="inline-flex h-4 w-4 items-center justify-center rounded text-slate-600 hover:bg-violet-100 disabled:opacity-40"
                    disabled={t.rows <= 1}
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={() => {
                      const keep = (t.rows - 1) * t.cols;
                      onPatch(t.id, { rows: t.rows - 1, cells: (t.cells ?? []).slice(0, keep) }, true);
                    }}
                  >
                    <Minus className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    title="Add column"
                    aria-label="Add table column"
                    className="inline-flex h-4 w-4 items-center justify-center rounded text-slate-600 hover:bg-violet-100"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={() => {
                      const old = t.cells ?? [];
                      const next: string[] = [];
                      for (let r = 0; r < t.rows; r++) {
                        for (let c = 0; c < t.cols; c++) next.push(old[r * t.cols + c] ?? '');
                        next.push('');
                      }
                      onPatch(t.id, { cols: t.cols + 1, cells: next }, true);
                    }}
                  >
                    <Plus className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    title="Remove column"
                    aria-label="Remove table column"
                    className="inline-flex h-4 w-4 items-center justify-center rounded text-slate-600 hover:bg-violet-100 disabled:opacity-40"
                    disabled={t.cols <= 1}
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={() => {
                      const old = t.cells ?? [];
                      const nc = Math.max(1, t.cols - 1);
                      const next: string[] = [];
                      for (let r = 0; r < t.rows; r++) {
                        for (let c = 0; c < nc; c++) next.push(old[r * t.cols + c] ?? '');
                      }
                      onPatch(t.id, { cols: nc, cells: next }, true);
                    }}
                  >
                    <Minus className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    title="Delete table"
                    aria-label="Delete table"
                    className="inline-flex h-4 w-4 items-center justify-center rounded text-red-500 hover:bg-red-50"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={() => onDelete(t.id)}
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </span>
              )}
            </div>
            {/* Grid body */}
            <div
              className="grid h-full w-full overflow-hidden bg-white"
              style={{
                gridTemplateColumns: `repeat(${t.cols}, 1fr)`,
                gridTemplateRows: `repeat(${t.rows}, 1fr)`,
                border: `1px solid ${t.color || TABLE_BORDER}`,
                outline: sel ? `1.5px solid ${ACCENT}` : 'none',
                pointerEvents: 'auto',
              }}
            >
              {cells.map((val, i) => (
                <div
                  key={i}
                  contentEditable="true"
                  suppressContentEditableWarning
                  spellCheck={false}
                  data-table-cell={i}
                  className="overflow-hidden px-1 py-0.5 text-[11px] leading-tight text-slate-900 focus:outline-none focus:ring-1 focus:ring-inset focus:ring-violet-400"
                  style={{ border: `1px solid ${t.color || TABLE_BORDER}`, minHeight: 8, minWidth: 8 }}
                  onFocus={() => { if (!sel) onSelect(t.id, false); }}
                  onInput={(e) => patchCell(i, (e.currentTarget as HTMLDivElement).innerText.replace(/\n+$/, ''))}
                  onBlur={(e) => {
                    patchCell(i, (e.currentTarget as HTMLDivElement).innerText.replace(/\n+$/, ''));
                    onPatch(t.id, {}, true); // commit → history
                  }}
                >{val}</div>
              ))}
            </div>
          </div>
        );
      })}

      {notes.map((n) => {
        const sel = selectedSet.has(n.id);
        return (
          <div
            key={n.id}
            data-note-obj={n.id}
            className="absolute shadow-[0_3px_10px_rgba(0,0,0,0.22)]"
            style={{
              left: n.x * pxPerPt,
              top: n.y * pxPerPt,
              width: n.w * pxPerPt,
              height: (n.collapsed ? 26 : n.h) * pxPerPt,
              zIndex: 30,
              pointerEvents: 'auto',
              background: n.color || '#fde047',
              borderRadius: 6,
              touchAction: 'none',
              outline: sel ? `1.5px solid ${ACCENT}` : 'none',
            }}
          >
            {/* Header: drag grip + collapse + delete */}
            <div
              className="flex cursor-move items-center gap-1 border-b border-amber-500/40 px-1.5"
              style={{ height: 22, touchAction: 'none' }}
              onPointerDown={(e) => startMove(e, n.id, n.x, n.y, 'move-note')}
            >
              <Grip className="h-3.5 w-3.5 text-amber-800/50" />
              <span className="flex-1 truncate text-[10px] font-bold text-amber-900/80">Sticky note</span>
              <button
                type="button"
                title={n.collapsed ? 'Expand note' : 'Collapse note'}
                aria-label={n.collapsed ? 'Expand sticky note' : 'Collapse sticky note'}
                className="inline-flex h-4 w-4 items-center justify-center rounded text-amber-900/70 hover:bg-amber-200/70"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={() => onPatch(n.id, { collapsed: !n.collapsed }, true)}
              >
                {n.collapsed ? <ChevronDown className="h-3 w-3" /> : <ChevronUp className="h-3 w-3" />}
              </button>
              <button
                type="button"
                title="Delete note"
                aria-label="Delete sticky note"
                className="inline-flex h-4 w-4 items-center justify-center rounded text-amber-900/70 hover:bg-amber-200/70"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={() => onDelete(n.id)}
              >
                <X className="h-3 w-3" />
              </button>
            </div>
            {!n.collapsed && (
              <textarea
                value={n.text}
                placeholder="Type a review comment…"
                aria-label="Sticky note text"
                className="h-[calc(100%-22px)] w-full resize-none rounded-b-md bg-transparent px-1.5 py-1 text-[11px] leading-snug text-amber-950 placeholder:text-amber-900/40 focus:outline-none"
                onChange={(e) => onPatch(n.id, { text: e.target.value }, false)}
                onBlur={() => onPatch(n.id, {}, true)}
                onPointerDown={(e) => e.stopPropagation()}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
