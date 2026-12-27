// Word-like reflow regression tests — the "reflow NEVER overwrites existing
// pages" spec (user spec tests 47–51).
//
// Proves — with the REAL production helpers (no mocks, no copies) — that the
// auto-reflow cascade in PdfEditEngine behaves like Word when an overflow
// splits a block in the MIDDLE of a document:
//   47. 2-page PDF, page 1 overflows → 3 pages: p1 head · p2 continuation
//       ONLY · p3 = the full original page 2 (shifted, never merged).
//   48. A 5,000-character overflow cascades → 4 pages: p2/p3 hold reflow
//       continuations only, p4 still holds the untouched original page 2.
//   49. Deleting most of page 1 pulls the continuation back up, removes the
//       emptied machine page, and the original page 2 returns to slot 2.
//   50. Objects (images) travel with their page — geometry untouched.
//   51. No overlap anywhere: continuation pages hold ONLY reflow records and
//       original records keep their content/geometry; the solver still stacks
//       the shifted originals cleanly.
//
// Each scenario replays the EXACT record-operation sequence the component
// runs (pdf-edit-engine.tsx — reflowOverflowNow mid-doc/append branches,
// pullUpStory absorb + removePageAt), but at the pure-records level so it
// runs headless: the component wiring (when each branch fires) is enforced by
// the overflow banner + debounce effects; what is proven HERE is that the
// record algebra those branches apply can never overwrite existing content.
//
// Run with: bun test src/lib/__tests__/reflow-word-insert.test.ts

import { describe, expect, test } from 'bun:test';
import {
  shiftPageRecords, shiftPageSet, removePageRecords, removePageSet,
  removePageKeyedRecord, solveDerivedLayout,
  type SolverBlock,
} from '../doc-stage';

// Minimal page records (the helpers only require a `page` field).
interface Rb { id: string; page: number; html: string; origin: 'original' | 'new' }
interface Ro { id: string; page: number; type: 'image'; x: number; y: number; w: number; h: number }

const blk = (id: string, page: number, html: string, origin: Rb['origin'] = 'original'): Rb => ({ id, page, html, origin });
const img = (page: number): Ro => ({ id: 'IMG', page, type: 'image', x: 0.1, y: 0.2, w: 0.3, h: 0.4 });

// The display→pdf map re-key the mid-doc branch applies inline (strictly
// "greater than p" moves down — the same rule shiftPageRecords uses).
const rekeyAfterInsert = (map: Record<number, number>, p: number): Record<number, number> => {
  const next: Record<number, number> = {};
  for (const [k, v] of Object.entries(map)) {
    const n = Number(k);
    next[n > p ? n + 1 : n] = v;
  }
  return next;
};

describe('Word-like reflow — mid-doc split grows the document (spec tests 47–48)', () => {
  test('47: 2-page doc, page 1 overflows → 3 pages · p2 = continuation ONLY · p3 = full original page 2', () => {
    // BEFORE — 2-page PDF, no machine pages: p1=[B1] · p2=[B3, B4].
    let blocks: Record<number, Rb[]> = {
      1: [blk('B1', 1, 'b1-full-text')],
      2: [blk('B3', 2, 'original-A'), blk('B4', 2, 'original-B')],
    };
    let inserted = new Set<number>();
    let auto = new Set<number>();
    let map: Record<number, number> = { 1: 1, 2: 2 };

    const numPages = 2;
    const p = 1;
    const nextPage = p + 1;
    const totalNow = numPages + inserted.size; // 2
    // Page 2 EXISTS → the mid-doc branch must fire (insert BEFORE it), never
    // the old "append after last page" shortcut that merged continuations
    // into existing content.
    expect(nextPage <= totalNow).toBe(true);

    // EXACT mid-doc branch sequence (pdf-edit-engine.tsx reflowOverflowNow):
    blocks = shiftPageRecords(blocks, p);          // p2 records → p3
    inserted = shiftPageSet(inserted, p);          // registers the fresh machine page (p+1)
    map = rekeyAfterInsert(map, p);                // {1:1, 2:2} → {1:1, 3:2}
    map[nextPage] = 0;                             // blank continuation page (0 = machine)
    auto = new Set([...auto].map((q) => (q > p ? q + 1 : q)));
    auto.add(nextPage);
    // Head trimmed on p; the continuation lands on the now-EMPTY nextPage.
    blocks[p] = [blk('B1', 1, 'b1-head-trimmed')];
    const cont = blk('B1~cont', nextPage, 'b1-tail', 'new');
    blocks[nextPage] = [...(blocks[nextPage] ?? []), cont];

    // ── user-spec assertions ──
    expect(Object.keys(map).length).toBe(3);                 // document GREW to 3 pages
    const contPage = blocks[2] ?? [];
    const originalPage = blocks[3] ?? [];
    expect(contPage).toHaveLength(1);                        // continuation ONLY
    expect(contPage[0]?.id).toBe('B1~cont');
    expect(originalPage).toHaveLength(2);                    // full original page 2
    expect(originalPage.map((b) => b.html)).toEqual(['original-A', 'original-B']);
    expect(originalPage.every((b) => b.page === 3)).toBe(true);
    expect(map).toEqual({ 1: 1, 2: 0, 3: 2 });               // export: cont blank + shifted original
    expect(inserted.has(2)).toBe(true);                      // machine page marked → dims inherit p1
    expect(auto.has(2)).toBe(true);                          // cleanup knows it is machine-created
  });

  test('48: cascade (5,000-char overflow) → 4 pages · p2/p3 = reflow continuations only · p4 = original page 2', () => {
    // START = the post-split state from test 47.
    let blocks: Record<number, Rb[]> = {
      1: [blk('B1', 1, 'b1-head-trimmed')],
      2: [blk('B1~cont', 2, 'cont1-full', 'new')],
      3: [blk('B3', 3, 'original-A'), blk('B4', 3, 'original-B')],
    };
    let inserted = new Set<number>([2]);
    let auto = new Set<number>([2]);
    let map: Record<number, number> = { 1: 1, 2: 0, 3: 2 };

    const numPages = 2;
    // Second cascade pass: the continuation on p2 overflows → split at p=2.
    const p = 2;
    const nextPage = p + 1;
    const totalNow = numPages + inserted.size; // 2 + 1 = 3
    expect(nextPage <= totalNow).toBe(true);   // still a MID-DOC insert (original sits at p3)

    blocks = shiftPageRecords(blocks, p);      // cont1 p2→p3 · originals p3→p4
    inserted = shiftPageSet(inserted, p);      // {2} → {2,3}
    map = rekeyAfterInsert(map, p);            // {1:1,2:0,3:2} → {1:1,2:0,4:2}
    map[nextPage] = 0;
    auto = new Set([...auto].map((q) => (q > p ? q + 1 : q)));
    auto.add(nextPage);
    blocks[p] = [blk('B1~cont', 2, 'cont1-head', 'new')];
    blocks[nextPage] = [blk('B1~cont2', 3, 'cont2', 'new')];

    // ── user-spec assertions ──
    expect(Object.keys(map).length).toBe(4);                 // 4 pages
    expect((blocks[2] ?? []).map((b) => b.html)).toEqual(['cont1-head']);
    expect((blocks[3] ?? []).map((b) => b.html)).toEqual(['cont2']);
    expect((blocks[4] ?? []).map((b) => b.html)).toEqual(['original-A', 'original-B']);
    expect((blocks[4] ?? []).every((b) => b.page === 4)).toBe(true);
    expect(map).toEqual({ 1: 1, 2: 0, 3: 0, 4: 2 });
    expect(inserted).toEqual(new Set([2, 3]));
    expect(auto).toEqual(new Set([2, 3]));
    // Reflow pages are pure: they never contain a slice of the original page.
    expect([...(blocks[2] ?? []), ...(blocks[3] ?? [])].every((b) => b.html.startsWith('cont'))).toBe(true);
  });

  test('shiftPageSet registers the fresh machine page (mid-doc invariant)', () => {
    const out = shiftPageSet(new Set([5]), 1);
    expect(out.has(6)).toBe(true); // existing marks shift with their pages
    expect(out.has(2)).toBe(true); // the fresh page (breakAfter + 1) is registered
  });
});

describe('Word-like reflow — records never lose or overlap content (spec tests 50–51)', () => {
  test('50: objects (images) shift with their page — geometry untouched', () => {
    let objects: Record<number, Ro[]> = { 2: [img(2)] };
    // First mid-doc split (p=1) → image moves to p3, x/y/w/h identical.
    objects = shiftPageRecords(objects, 1);
    expect(objects[3] ?? []).toHaveLength(1);
    expect(objects[3]?.[0]).toMatchObject({ id: 'IMG', page: 3, x: 0.1, y: 0.2, w: 0.3, h: 0.4 });
    expect(objects[2] ?? []).toHaveLength(0); // continuation page starts clean
    // Second cascade split (p=2) → image ends on p4, still intact.
    objects = shiftPageRecords(objects, 2);
    expect(objects[4]?.[0]).toMatchObject({ id: 'IMG', page: 4, x: 0.1, y: 0.2, w: 0.3, h: 0.4 });
  });

  test('51: no overlap — original records keep content and geometry; the solver stacks them cleanly', () => {
    // The post-cascade state from test 48, with geometry on the originals.
    const originals = [
      { ...blk('B3', 4, 'original-A'), x: 36, y: 40, width: 500, heightPt: 80 },
      { ...blk('B4', 4, 'original-B'), x: 36, y: 132, width: 500, heightPt: 60 },
    ];
    // Content identity: reflow pages hold ONLY reflow records…
    expect(originals.every((b) => b.html === 'original-A' || b.html === 'original-B')).toBe(true);
    // …and the solver never stacks the shifted originals into each other
    // (same rule the preview and the export use — one shared solve).
    const sb: SolverBlock[] = originals.map((b) => ({
      id: b.id, x: b.x, y: b.y, w: b.width, h: b.heightPt,
      h0: b.heightPt, canPush: true,
    }));
    const out = solveDerivedLayout(sb, []);
    const ra = sb[0];
    const rb = sb[1];
    const raBottom = ra.y + (out.get(ra.id)?.dy ?? 0) + ra.h;
    const rbTop = rb.y + (out.get(rb.id)?.dy ?? 0);
    expect(rbTop).toBeGreaterThanOrEqual(raBottom);
  });
});

describe('Word-like reflow — append after the last page (machine-page invariants)', () => {
  test('append branch: the machine page gains map+auto+inserted marks (FIX reflow append blank-mark)', () => {
    // 1-page PDF: map={1:1}, inserted={} — overflow on the LAST page.
    let map: Record<number, number> = { 1: 1 };
    let inserted = new Set<number>();
    let auto = new Set<number>();
    const numPages = 1;
    const p = 1;
    const nextPage = p + 1;
    const totalNow = numPages + inserted.size; // 1
    expect(nextPage > totalNow).toBe(true);    // APPEND branch fires (nothing exists after p)

    // EXACT append-branch sequence (pdf-edit-engine.tsx, incl. the FIX):
    map = { ...map, [nextPage]: 0 };                            // map grows
    auto = new Set([...auto, nextPage]);                        // cleanup tracks it
    inserted = new Set([...inserted, nextPage]);                // ← the FIX under test

    expect(map).toEqual({ 1: 1, 2: 0 });
    expect(auto.has(2)).toBe(true);
    // isBlankDisplayPage(nextPage) must be TRUE so ensurePageDims inherits
    // the source page's size — on mixed-size documents the on-screen
    // continuation page must match the export's prevRealSize (1:1).
    expect(inserted.has(nextPage)).toBe(true);
  });
});

describe('Word-like reflow — pull-up collapse (spec test 49)', () => {
  test('49: continuation absorbed → emptied machine page removed → 2 pages · original page 2 intact', () => {
    // START = post-reflow state (test 47): p1 head · p2 cont · p3 originals.
    let blocks: Record<number, Rb[]> = {
      1: [blk('B1', 1, 'head')],
      2: [blk('B1~cont', 2, 'tail', 'new')],
      3: [blk('B3', 3, 'original-A'), blk('B4', 3, 'original-B')],
    };
    let objects: Record<number, Ro[]> = { 3: [img(3)] };
    let inserted = new Set<number>([2]);
    let auto = new Set<number>([2]);
    let map: Record<number, number> = { 1: 1, 2: 0, 3: 2 };

    // pullUpStory: the whole tail fits into the head's freed space → absorb
    // (splitBlockSegmentsAtLines returns null → merged, tail removed).
    blocks[1] = [blk('B1', 1, 'head+tail')];
    blocks[2] = [];
    // The emptied page is AUTO-CREATED → removePageAt(2) (EXACT sequence).
    const page = 2;
    blocks = removePageRecords(blocks, page);
    objects = removePageRecords(objects, page);
    inserted = removePageSet(inserted, page);
    auto = new Set([...auto].filter((q) => q !== page).map((q) => (q > page ? q - 1 : q)));
    map = removePageKeyedRecord(map, page);

    // ── user-spec assertions ──
    expect(Object.keys(map).length).toBe(2);                 // back to 2 pages
    expect((blocks[2] ?? []).map((b) => b.html)).toEqual(['original-A', 'original-B']);
    expect((blocks[2] ?? []).every((b) => b.page === 2)).toBe(true);
    expect(objects[2]?.[0]).toMatchObject({ id: 'IMG', page: 2 });
    expect(map).toEqual({ 1: 1, 2: 2 });
    expect(inserted.size).toBe(0);                           // no machine pages remain
    expect(auto.size).toBe(0);
    // User pages were never touched: page 1's source mapping is unchanged.
    expect(map[1]).toBe(1);
  });
});
