// Unit tests for the pure derived-layout solver, the image placement clamp
// and the EXIF orientation reader (all pure functions — no DOM, no React).
//
// Run with: bun test src/lib/__tests__/doc-stage-solver.test.ts

import {
  describe, expect, test,
} from 'bun:test';
import {
  defaultImageRect, readJpegExifOrientation, solveDerivedLayout,
  SMART_WRAP_MIN_PT,
  type SolverBlock, type SolverObstacle,
} from '../doc-stage';

const blk = (id: string, x: number, y: number, w: number, h: number, h0 = h, canPush = true): SolverBlock => ({
  id, x, y, w, h, h0, canPush,
});
const obs = (x: number, y: number, w: number, h: number, mode: SolverObstacle['mode'], rotation = 0): SolverObstacle => ({
  x, y, w, h, mode, rotation,
});

describe('solveDerivedLayout — determinism', () => {
  test('same input gives the same output', () => {
    const blocks = [blk('a', 36, 40, 500, 60), blk('b', 36, 110, 500, 80), blk('c', 36, 200, 500, 50)];
    const images = [obs(100, 90, 200, 120, 'push')];
    const r1 = solveDerivedLayout(blocks, images);
    const r2 = solveDerivedLayout(blocks, images);
    expect([...r1.entries()]).toEqual([...r2.entries()]);
  });

  test('running it twice (feeding nothing back) changes nothing', () => {
    const blocks = [blk('a', 36, 40, 500, 60, 40), blk('b', 36, 120, 500, 90)];
    const images = [obs(80, 100, 160, 100, 'smart')];
    const once = solveDerivedLayout(blocks, images);
    // The solver's output is purely additive offsets — a second run on the
    // SAME inputs (never on the moved geometry) must be identical.
    const twice = solveDerivedLayout(blocks, images);
    expect([...once.entries()]).toEqual([...twice.entries()]);
  });
});

describe('solveDerivedLayout — flow rule', () => {
  test('grow then revert returns exact zero offsets', () => {
    const base = [blk('a', 36, 40, 500, 60), blk('b', 36, 112, 500, 80), blk('c', 36, 204, 500, 50)];
    const zero = solveDerivedLayout(base, []);
    for (const v of zero.values()) { expect(v.dy).toBe(0); expect(v.dx).toBe(0); expect(v.dw).toBe(0); }
    // a grows by 23pt (h 60 → 83, h0 stays 60)
    const grown = solveDerivedLayout([{ ...base[0], h: 83 }, base[1], base[2]], []);
    expect(grown.get('b')?.dy).toBeCloseTo(23, 6);
    expect(grown.get('c')?.dy).toBeCloseTo(23, 6);
    expect(grown.get('a')?.dy).toBe(0);
    // revert
    const reverted = solveDerivedLayout(base, []);
    expect([...reverted.entries()]).toEqual([...zero.entries()]);
  });

  test('side-by-side columns never affect each other', () => {
    const left = blk('L', 36, 40, 240, 100);
    const right = blk('R', 300, 40, 240, 100);
    const grownLeft = { ...left, h: 160 };
    const out = solveDerivedLayout([grownLeft, right], []);
    expect(out.get('R')?.dy).toBe(0);
    expect(out.get('L')?.dy).toBe(0);
    expect(out.get('R')?.dx).toBe(0);
  });

  test('two columns growing together are counted once below them', () => {
    const l = blk('L', 36, 40, 240, 100);
    const r = blk('R', 300, 40, 240, 100);
    const full = blk('F', 36, 152, 500, 50); // below both
    const out = solveDerivedLayout([{ ...l, h: 130 }, { ...r, h: 140 }, full], []);
    const dyL = out.get('F')?.dy ?? 0;
    expect(dyL).toBeGreaterThan(0);
    // NOT the sum of both growths — the max of the two flow constraints
    // (pitch is 12 for both columns: 30+12−12 and 40+12−12 → max 40).
    expect(dyL).toBeCloseTo(Math.max(30, 40), 1);
    expect(dyL).toBeLessThan(30 + 40 + 1);
  });

  test('user text boxes never push', () => {
    const original = { ...blk('orig', 36, 40, 500, 60), h: 120 }; // grew 60
    const userBox = blk('user', 36, 112, 500, 50, 50, false); // origin new
    const below = blk('below', 36, 170, 500, 50);
    const out = solveDerivedLayout([original, userBox, below], []);
    // The ORIGINAL paragraph's own growth still pushes 'below' by exactly
    // that growth (60) — the user box adds nothing on top of it.
    expect(out.get('below')?.dy).toBeCloseTo(60, 6);
    // Manual test 3 — typing INSIDE the user box alone. The FLOW rule still
    // respects canPush (orig/below keep their natural pitch), but FIX 1 —
    // vertical COLLISION repair applies regardless of canPush: the grown user
    // box (50 → 160, bottom 272) physically overlaps 'below' (top 170), so
    // 'below' is floored under it with the 4 pt block gap (never overlap).
    const typing = solveDerivedLayout([blk('orig', 36, 40, 500, 60), { ...userBox, h: 160 }, below], []);
    expect(typing.get('below')?.dy).not.toBe(0);
    expect(170 + (typing.get('below')?.dy ?? 0)).toBeCloseTo(112 + 160 + 4, 6);
    expect(typing.get('orig')?.dy).toBe(0);
    expect(typing.get('user')?.dy).toBe(0);
  });
});

describe('solveDerivedLayout — image modes', () => {
  const text = blk('t', 36, 40, 500, 120);

  test('float ignores images', () => {
    const out = solveDerivedLayout([text], [obs(50, 50, 400, 200, 'float')]);
    expect(out.get('t')?.dy).toBe(0);
    expect(out.get('t')?.dx).toBe(0);
    expect(out.get('t')?.dw).toBe(0);
  });

  test('push moves the block below the picture (no overlap)', () => {
    const img = obs(60, 60, 400, 150, 'push');
    const out = solveDerivedLayout([text], [img]);
    const dy = out.get('t')?.dy ?? 0;
    const newTop = 40 + dy;
    expect(newTop).toBeGreaterThanOrEqual(img.y + img.h + 12);
    // picture bottom is above the text top → no overlap
    expect(img.y + img.h).toBeLessThanOrEqual(newTop);
  });

  test('smart leaves no overlap with the picture (wrap or push)', () => {
    const img = obs(40, 60, 200, 120, 'smart');
    const out = solveDerivedLayout([text], [img]);
    const dx = out.get('t')?.dx ?? 0;
    const dy = out.get('t')?.dy ?? 0;
    const dw = out.get('t')?.dw ?? 0;
    const newLeft = 36 + dx;
    const newTop = 40 + dy;
    const newRight = newLeft + 500 + dw;
    const overlapX = newLeft < img.x + img.w && newRight > img.x;
    const overlapY = newTop < img.y + img.h && newTop + 120 > img.y;
    expect(overlapX && overlapY).toBe(false);
  });

  test('smart wraps beside when enough width stays free', () => {
    // image on the left, block 500 wide → wrap leaves 500 − 210+10 = 300 ≥ max(225, 110)
    const img = obs(36, 60, 200, 120, 'smart');
    const out = solveDerivedLayout([text], [img]);
    expect(out.get('t')?.dx).toBe(img.x + img.w + 10 - 36);
    expect(out.get('t')?.dw).toBe(-((img.x + img.w + 10) - 36));
    expect(out.get('t')?.dy).toBe(0);
  });

  test('smart falls back to push when there is not enough free width', () => {
    // wide image: free width after wrapping = 500 − 410 = 90 < max(225, 110)
    const img = obs(36, 60, 400, 120, 'smart');
    const out = solveDerivedLayout([text], [img]);
    expect(out.get('t')?.dx).toBe(0);
    expect(out.get('t')?.dw).toBe(0);
    const newTop = 40 + (out.get('t')?.dy ?? 0);
    expect(newTop).toBeGreaterThanOrEqual(img.y + img.h + 12);
  });

  test('narrow slivers never happen: free width floor is honored', () => {
    const img = obs(36, 60, 360, 120, 'smart'); // leaves 500−370+10... wraps at 130 ≥ 110
    const out = solveDerivedLayout([text], [img]);
    if ((out.get('t')?.dx ?? 0) !== 0) {
      const freeW = 500 + (out.get('t')?.dw ?? 0);
      expect(freeW).toBeGreaterThanOrEqual(Math.max(0.45 * 500, SMART_WRAP_MIN_PT) - 0.001);
    }
  });

  test('rotated images use their bounding box', () => {
    // a 100×300 image rotated 90° occupies a 300×100 bounding box
    const img = obs(40, 50, 100, 300, 'push', 90);
    const t2 = blk('t2', 30, 60, 500, 100);
    const out = solveDerivedLayout([t2], [img]);
    const newTop = 60 + (out.get('t2')?.dy ?? 0);
    // The 100×300 box rotated 90° becomes a 300×100 bbox about the SAME
    // center (90, 200): top 150, bottom 250 — the unrotated bottom (350)
    // and the unrotated height (bottom 350) both differ from this.
    expect(newTop).toBeCloseTo(250 + 12, 1);
    expect(newTop).toBeLessThan(350);
  });
});

describe('solveDerivedLayout — randomized overlap safety', () => {
  test('random layouts never create new overlaps between blocks that did not overlap originally', () => {
    let seed = 12345;
    const rand = () => {
      // deterministic LCG so failures reproduce
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };
    for (let iter = 0; iter < 300; iter++) {
      const blocks: SolverBlock[] = [];
      const n = 2 + Math.floor(rand() * 8);
      for (let i = 0; i < n; i++) {
        const w = 120 + rand() * 260;
        const canPush = rand() > 0.25;
        // Growth (h ≠ h0) is only injected into PUSHING blocks: a grown
        // user text box floats over neighbours BY DESIGN (PowerPoint
        // semantics), which is an input change, not a solver-created
        // overlap.
        const h = Math.round(20 + rand() * 90);
        const h0 = canPush ? Math.round(20 + rand() * 90) : h;
        blocks.push(blk(`b${i}`, Math.round(rand() * 480), Math.round(rand() * 700), Math.round(w), h, h0, canPush));
      }
      const obstacles: SolverObstacle[] = [];
      const m = Math.floor(rand() * 3);
      for (let i = 0; i < m; i++) {
        obstacles.push(obs(
          Math.round(rand() * 400),
          Math.round(rand() * 700),
          Math.round(60 + rand() * 220),
          Math.round(40 + rand() * 160),
          (['smart', 'push', 'float'] as const)[Math.floor(rand() * 3)],
          rand() > 0.7 ? 45 : 0,
        ));
      }
      const rects = (inBlocks: SolverBlock[], inOffsets: Map<string, { dx: number; dy: number; dw: number }>) => {
        const out: Array<{ id: string; x: number; y: number; r: number; b: number }> = [];
        for (const b of inBlocks) {
          const o = inOffsets.get(b.id) ?? { dx: 0, dy: 0, dw: 0 };
          const x = b.x + o.dx;
          const y = b.y + o.dy;
          out.push({ id: b.id, x, y, r: x + b.w + o.dw, b: y + b.h });
        }
        return out;
      };
      const after = rects(blocks, solveDerivedLayout(blocks, obstacles));
      // "Originally" = the INPUT geometry (the stored natural positions —
      // what an untouched document renders). The zero-offset solve of the
      // pristine layout IS this, computed once for the comparison below.
      const before = rects(blocks, new Map());
      for (let i = 0; i < before.length; i++) {
        for (let j = i + 1; j < before.length; j++) {
          const A = before[i];
          const B = before[j];
          const overlappedBefore = A.x < B.r && B.x < A.r && A.y < B.b && B.y < A.b;
          if (overlappedBefore) continue;
          const A2 = after[i];
          const B2 = after[j];
          const overlapNow = A2.x < B2.r && B2.x < A2.r && A2.y < B2.b && B2.y < A2.b;
          // tolerance: pure side-wrap (dx/dw) layouts may sit closer; only
          // flag VERTICAL overlap creation, which is what users see as merged text
          if (overlapNow && A2.y < B2.b - 0.5 && B2.y < A2.b - 0.5) {
            expect(false).toBe(true); // no new overlap allowed
          }
        }
      }
    }
  });
});

describe('defaultImageRect — placement clamp', () => {
  test('a tall phone photo stays inside the page and within 40%w × 50%h', () => {
    const r = defaultImageRect(900, 2000, 612, 792, 306, 400);
    expect(r.w).toBeLessThanOrEqual(612 * 0.4 + 0.01);
    expect(r.h).toBeLessThanOrEqual(792 * 0.5 + 0.01);
    expect(r.x).toBeGreaterThanOrEqual(0);
    expect(r.y).toBeGreaterThanOrEqual(0);
    expect(r.x + r.w).toBeLessThanOrEqual(612 + 0.01);
    expect(r.y + r.h).toBeLessThanOrEqual(792 + 0.01);
  });

  test('a tiny icon is never smaller than ~28 pt', () => {
    const r = defaultImageRect(10, 10, 612, 792, 100, 100);
    expect(Math.max(r.w, r.h)).toBeGreaterThanOrEqual(28);
    expect(r.x).toBeGreaterThanOrEqual(0);
    expect(r.x + r.w).toBeLessThanOrEqual(612);
  });

  test('a drop at the page edge is clamped fully inside', () => {
    const r = defaultImageRect(400, 300, 612, 792, 612, 792);
    expect(r.x + r.w).toBeLessThanOrEqual(612 + 0.01);
    expect(r.y + r.h).toBeLessThanOrEqual(792 + 0.01);
  });
});

describe('readJpegExifOrientation — EXIF reader', () => {
  const jpegWithExif = (orientation: number, endian: 'le' | 'be' = 'le'): Uint8Array => {
    const bytes: number[] = [0xff, 0xd8]; // SOI
    const tiff: number[] = [];
    if (endian === 'le') {
      tiff.push(0x49, 0x49);
      tiff.push(0x2a, 0x00, 0x08, 0x00, 0x00, 0x00); // magic 42 + IFD offset 8
      tiff.push(0x01, 0x00); // 1 entry
      tiff.push(0x12, 0x01); // tag 0x0112 (orientation)
      tiff.push(0x03, 0x00); // type SHORT
      tiff.push(0x01, 0x00, 0x00, 0x00); // count 1
      tiff.push(orientation, 0x00, 0x00, 0x00); // value
    } else {
      tiff.push(0x4d, 0x4d);
      tiff.push(0x00, 0x2a, 0x00, 0x00, 0x00, 0x08); // magic 42 + IFD offset 8
      tiff.push(0x00, 0x01); // 1 entry
      tiff.push(0x01, 0x12); // tag 0x0112 (orientation)
      tiff.push(0x00, 0x03); // type SHORT
      tiff.push(0x00, 0x00, 0x00, 0x01); // count 1
      tiff.push(0x00, orientation, 0x00, 0x00); // value
    }
    tiff.push(0x00, 0x00, 0x00, 0x00); // next IFD = 0
    const payload = [0x45, 0x78, 0x69, 0x66, 0x00, 0x00, ...tiff]; // "Exif\0\0"
    bytes.push(0xff, 0xe1); // APP1
    const len = payload.length + 2;
    bytes.push((len >> 8) & 0xff, len & 0xff);
    bytes.push(...payload);
    bytes.push(0xff, 0xda, 0x00, 0x02); // SOS marker stub
    return new Uint8Array(bytes);
  };

  test('reads orientation 6 (little endian)', () => {
    expect(readJpegExifOrientation(jpegWithExif(6))).toBe(6);
  });

  test('reads orientation 8 (big endian)', () => {
    expect(readJpegExifOrientation(jpegWithExif(8, 'be'))).toBe(8);
  });

  test('returns 1 for an unrotated flag', () => {
    expect(readJpegExifOrientation(jpegWithExif(1))).toBe(1);
  });

  test('returns 0 without EXIF and for non-JPEG bytes', () => {
    expect(readJpegExifOrientation(new Uint8Array([0xff, 0xd8, 0xff, 0xdb, 0x00, 0x04, 0x00, 0x00]))).toBe(0);
    expect(readJpegExifOrientation(new Uint8Array([0x89, 0x50, 0x4e, 0x47]))).toBe(0);
    expect(readJpegExifOrientation(new Uint8Array([]))).toBe(0);
  });
});
