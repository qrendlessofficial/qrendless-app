'use client';

/**
 * ReorderableGrid — responsive grid with REAL drag & drop reordering.
 * ─────────────────────────────────────────────────────────────────────────────
 * Replaces framer-motion's <Reorder.Group axis="y"> on grid layouts. That old
 * pattern could only drag VERTICALLY — moving a card sideways inside a
 * multi-column grid was impossible, so reordering felt broken.
 *
 * Two complementary gestures, both wired to the same reorder callback:
 *
 *   1. HOLD + DRAG (desktop, mouse): native HTML5 drag. Pick any card up,
 *      hover another slot, release — the card lands there. The hovered slot
 *      is highlighted the whole way so the drop target is never a guess.
 *   2. TAP-TO-SWAP (every device, keyboard accessible): click/tap a card to
 *      pick it up (it lifts with a ring), then click/tap any other card —
 *      the two swap positions instantly. Tap the picked card again to put
 *      it down. No long-press timing games, no fighting touch scrolling.
 *
 * Cards animate into their new positions with framer-motion `layout` (FLIP),
 * keyed by a STABLE identity (never the array index) so React + motion always
 * track the right element.
 *
 * NOTE: buttons inside a card must stopPropagation() on their click handlers
 * so they don't trigger the pick gesture.
 *
 * Memory/perf: pure DOM, no ghost elements, no leaked listeners — every
 * handler lives on the rendered cell and dies with it.
 */

import { KeyboardEvent, ReactNode, useCallback, useRef, useState } from 'react';
import { motion } from 'framer-motion';

export type ReorderableGridProps<T> = {
  /** Ordered items (array order = current visual order). */
  items: T[];
  /** Called with the new array after every drag/tap-swap. */
  onReorder: (next: T[]) => void;
  /** STABLE identity per item (e.g. source page number / upload id). */
  getKey: (item: T, index: number) => string;
  /** Card content. `dragging` is true for the card being dragged (HTML5). */
  renderItem: (item: T, index: number, dragging: boolean) => ReactNode;
  /** Extra non-reorderable node rendered inside the grid (e.g. "Add more"). */
  footer?: ReactNode;
  /** Disable all reordering (e.g. while processing). */
  disabled?: boolean;
  /** Grid column classes (defaults to the shared 2/3/4-column layout). */
  className?: string;
  /** Accessible label for the grid region. */
  ariaLabel?: string;
};

export function ReorderableGrid<T>({
  items,
  onReorder,
  getKey,
  renderItem,
  footer,
  disabled = false,
  className = 'grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-3',
  ariaLabel = 'Reorderable items',
}: ReorderableGridProps<T>) {
  // Tap-to-swap: index of the picked-up card (null = nothing picked).
  const [picked, setPicked] = useState<number | null>(null);
  // HTML5 drag: source index (render state) + hovered drop target.
  const [dragging, setDragging] = useState<number | null>(null);
  const [hoverTarget, setHoverTarget] = useState<number | null>(null);
  // Imperative source index for drag handlers (never read during render).
  const dragFromRef = useRef<number | null>(null);

  const commitMove = useCallback(
    (from: number, to: number) => {
      if (from === to || from < 0 || to < 0 || from >= items.length || to >= items.length) return;
      const next = items.slice();
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      onReorder(next);
    },
    [items, onReorder]
  );

  // ─── HTML5 drag (desktop) ────────────────────────────────────────────────────
  const handleDragStart = useCallback(
    (index: number) => (e: React.DragEvent<HTMLDivElement>) => {
      if (disabled) { e.preventDefault(); return; }
      dragFromRef.current = index;
      setDragging(index);
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', String(index));
    },
    [disabled]
  );

  const handleDragOver = useCallback(
    (index: number) => (e: React.DragEvent<HTMLDivElement>) => {
      if (dragFromRef.current === null || dragFromRef.current === index) return;
      e.preventDefault(); // allow drop
      e.dataTransfer.dropEffect = 'move';
      setHoverTarget(index);
    },
    []
  );

  const handleDrop = useCallback(
    (index: number) => (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      const from = dragFromRef.current;
      dragFromRef.current = null;
      setDragging(null);
      setHoverTarget(null);
      if (from !== null && from !== index) commitMove(from, index);
    },
    [commitMove]
  );

  const handleDragEnd = useCallback(() => {
    dragFromRef.current = null;
    setDragging(null);
    setHoverTarget(null);
  }, []);

  // ─── Tap-to-swap (mouse + touch + keyboard) ─────────────────────────────────
  const handlePick = useCallback(
    (index: number) => {
      if (disabled) return;
      setPicked((prev) => {
        if (prev === null) return index; // pick up
        if (prev === index) return null; // put back down
        commitMove(prev, index); // swap into the tapped slot
        return null;
      });
    },
    [commitMove, disabled]
  );

  const handleCellKeyDown = useCallback(
    (e: KeyboardEvent<HTMLDivElement>, index: number) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      handlePick(index);
    },
    [handlePick]
  );

  return (
    <div role="list" aria-label={ariaLabel} className={className}>
      {items.map((item, index) => {
        const isPicked = picked === index;
        const isTarget = hoverTarget === index && dragging !== null && dragging !== index;
        return (
          <motion.div
            key={getKey(item, index)}
            layout
            transition={{ type: 'spring', stiffness: 520, damping: 42 }}
            role="listitem"
          >
            {/* Interaction layer — plain DOM so native HTML5 drag events pass
                through untouched (framer-motion intercepts drag props). */}
            <div
              data-grid-cell={index}
              draggable={!disabled}
              onDragStart={handleDragStart(index)}
              onDragOver={handleDragOver(index)}
              onDrop={handleDrop(index)}
              onDragEnd={handleDragEnd}
              onClick={() => handlePick(index)}
              onKeyDown={(e) => handleCellKeyDown(e, index)}
              tabIndex={disabled ? -1 : 0}
              aria-label={`Position ${index + 1}. ${isPicked ? 'Picked up — tap another item to swap positions, or tap again to cancel.' : 'Activate to pick up and reorder.'}`}
              className={
                'relative h-full outline-none cursor-grab active:cursor-grabbing focus-visible:ring-2 focus-visible:ring-primary/60 ' +
                (isPicked ? 'z-10 ring-2 ring-primary shadow-lg' : '') +
                (isTarget ? 'z-10 outline-2 outline-dashed outline-primary' : '')
              }
            >
              {renderItem(item, index, dragging === index)}
            </div>
          </motion.div>
        );
      })}
      {footer}
    </div>
  );
}

export default ReorderableGrid;
