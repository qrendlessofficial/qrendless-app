---
Task ID: 4-5
Agent: Eye/Inner-Eye Polish Agent
Task: Polish all eye frames and inner eyes in Canvas + SVG; add 6 new finder styles and 4 new inner eye styles

Work Log:
- Read worklog.md to understand prior context (24-dots task added 24 dot patterns; QR-DOT-RENDER-UPGRADE-1 fixed bubble + synced SVG micro-overlaps across ~60 dot cases). User complaint: "lots of dots incorrect like bubble dots" and "all eyes and inner eyes more optimized polish and clean fully optimized".
- Audited existing 4 functions in qr-custom-renderer.ts (8102+ lines):
  • drawFinderPattern (Canvas eye frame) @ line 2065 — 40 existing cases; most already use ctx.fill('evenodd') correctly; defensive bg-clear after evenodd is a safety net for data dots in finder area
  • drawFinderInner (Canvas inner eye) @ line 2930 — 24 existing cases; hollow-square and hollow-circle correctly use evenodd for ring shape
  • svgFinderPattern (SVG eye frame) @ line 6174 — 40 existing cases; MOST used "outer-fill + bg-clear" hack with two separate elements, causing anti-aliasing seams at boundary
  • svgFinderInner (SVG inner eye) @ line 6771 — 24 existing cases; mostly simple polygons/paths
- Updated customize-store.ts:
  • FinderStyle enum: added 6 new members (gem-eye, crystal-eye, orbit-eye, ribbon-eye, pill-eye, beveled-eye). Total: 40 → 46
  • FinderInnerStyle enum: added 4 new members (gem, orbit, flower-4, ring-solid). Total: 20 → 24
  • Updated comments "40 options" → "46 options" and "20 options" → "24 options"
- Added 5 new Canvas helper functions near existing helpers (line ~700):
  • addGemSubpath(ctx, cx, cy, r) — 6-point elongated hexagon (matches `crystal` dot shape)
  • gemPath(ctx, cx, cy, r) — wrapper that begins a new path then draws the gem shape (for bg-clear step)
  • addHexagramSubpath(ctx, cx, cy, r) — Star of David (two overlapping triangles drawn same direction → non-zero fill = solid star)
  • addBeveledSquareSubpath(ctx, x, y, size, bevel) — square with 45° chamfered corners
  • addRibbonSubpath(ctx, x, y, size, r, notchW, notchH) — rounded rect with triangular notch cut from top-center
- Added 8 new SVG helper functions near existing svg helpers (line ~6900):
  • svgGemPoints(cx, cy, r) — polygon points string for gem shape
  • svgHexagramPath(cx, cy, r) — path data for hexagram (two triangles)
  • svgBeveledSquarePath(x, y, size, bevel) — path data for beveled square
  • svgRibbonPath(x, y, size, r, notchW, notchH) — path data for ribbon shape
  • svgRoundedRectPath(x, y, w, h, r) — path data for rounded rect (replaces rx/ry attrs for evenodd use)
  • svgGemPath(cx, cy, r) — path data for single gem subpath
  • svgDiamondPath(cx, cy, half) — path data for 4-point diamond
  • svgFlower4Path(cx, cy, r) — wrapper for svgFlowerPath with 4 petals
- Added shape-rendering="geometricPrecision" to the SVG finder group `<g>` wrapper (line 6283)
- POLISHED SVG eye frames — replaced "outer-fill + bg-clear inner" hack with single evenodd path:
  • circle: 2 arcs (outer disc + inner cutout) in single evenodd path
  • square: 2 rect subpaths (outer + inner cutout) in single evenodd path
  • rounded: 2 svgRoundedRectPath subpaths in single evenodd path
  • diamond: 2 svgDiamondPath subpaths in single evenodd path
  • leaf: 2 svgLeafPath subpaths in single evenodd path
  • hexagon: 2 hex polygon subpaths (built inline) in single evenodd path
  • octagon: 2 octagon polygon subpaths (built inline) in single evenodd path
  • pentagon: 2 pentagon polygon subpaths (built inline) in single evenodd path
  • heart: 2 svgHeartPath subpaths in single evenodd path
  • star: 2 star polygon subpaths (built inline) in single evenodd path — ALSO fixed Canvas/SVG parity (SVG was solid star, Canvas was ring; now both are rings)
  • petal: 2 svgFlowerPath subpaths in single evenodd path
  • square-circle, circle-square, rounded-circle, rounded-square: ring via evenodd (matches their Canvas counterparts)
  • diamond-ring: 2 svgDiamondPath subpaths in single evenodd path
  • hexagon-ring: 2 hex polygon subpaths in single evenodd path
  • square-ring: 2 rect subpaths in single evenodd path
  • star-star: 2 star polygon subpaths in single evenodd path
  • blob: 2 svgBlobPath subpaths in single evenodd path
  • default fallback: evenodd square ring
- ADDED 6 new Canvas finder styles (drawFinderPattern) after `hexagon-ring` case:
  • gem-eye: 6-point elongated hexagon (gem-cut) outer + inner cutout via evenodd + defensive bg-clear + inner eye
  • crystal-eye: solid 6-pointed star (hexagram with non-zero fill) + bg-cutout (smaller solid star) + inner eye
  • orbit-eye: outer thin circle ring (stroke) + 3 satellite dots at 120° intervals (start at top) + inner eye
  • ribbon-eye: rounded-rect outer with triangular notch at top-center (addRibbonSubpath) + rounded-rect inner cutout via evenodd + defensive bg-clear + inner eye
  • pill-eye: outer pill (rx=fullSize/2 → circle in square bbox) + inner pill cutout via evenodd + defensive bg-clear + inner eye
  • beveled-eye: outer beveled square (chamfered corners) + inner beveled square cutout via evenodd + defensive bg-clear + inner eye
- ADDED 6 new SVG finder styles (svgFinderPattern) — lock-step with Canvas:
  • gem-eye: single evenodd path with 2 svgGemPath subpaths + inner eye
  • crystal-eye: solid hexagram (default nonzero fill) + bg-cutout hexagram + inner eye
  • orbit-eye: stroke circle + 3 satellite circles + inner eye
  • ribbon-eye: single evenodd path with svgRibbonPath + svgRoundedRectPath subpaths + inner eye
  • pill-eye: single evenodd path with 2 svgRoundedRectPath subpaths (rx=fullSize/2) + inner eye
  • beveled-eye: single evenodd path with 2 svgBeveledSquarePath subpaths + inner eye
- ADDED 4 new Canvas inner eye styles (drawFinderInner) after `starburst` case:
  • gem: 6-point elongated hexagon (matches `crystal` dot)
  • orbit: small central dot (r*0.32) + 3 satellite dots (r*0.26) at 120° intervals (orbit radius r*0.62)
  • flower-4: 4-petal flower via flowerPath helper
  • ring-solid: solid disc with smaller bg-cutout (annulus/ring shape) via evenodd with 2 arcs (inner anticlockwise)
- ADDED 4 new SVG inner eye styles (svgFinderInner) — lock-step with Canvas:
  • gem: `<polygon points="svgGemPoints">`
  • orbit: 4 `<circle>` elements (1 center + 3 satellites)
  • flower-4: `<path d="svgFlower4Path">`
  • ring-solid: `<path fill-rule="evenodd">` with 2 arcs (opposite sweep flags)
- Updated CustomizeDownloadPanel.tsx:
  • FINDER_STYLES array: appended 6 new entries with emoji icons (💎 🔮 🪐 🎀 💊 ⬣)
  • FINDER_INNER_STYLES array: appended 4 new entries with emoji icons (💎 🪐 🌸 ⭕)
  • Updated header comments: "40 Finder Styles" → "46 Finder Styles", "20 Finder Inner Styles" → "24 Finder Inner Styles"
- Verified hollow-square and hollow-circle inner eyes (per task D):
  • hollow-square: inset = size * 0.28 (Canvas + SVG) — kept as is, correctly centered
  • hollow-circle: Canvas uses evenodd with 2 arcs (inner r*0.55 anticlockwise); SVG uses stroke approach (r*0.45 stroke-width) — both produce visually identical rings, kept as is
- Verification:
  • bun run lint: PASS — 0 errors, 3 pre-existing unrelated warnings (TanStack Virtual ×2, Cloudflare worker ×1)
  • bunx tsc --noEmit: shows only PRE-EXISTING TypeScript errors (DotStyle mismatches at lines 5842-6179, frame option type issues at 8475-8580, missing qr-code-styling module, missing CornerSquareType/CornerDotType exports, zxing-worker private property access) — NONE caused by my changes
  • dev server: clean compiles (146-368ms), HTTP 200, no errors in dev.log

Stage Summary:
- Polish: 18 existing SVG eye-frame cases converted from "outer-fill + bg-clear" hack to single evenodd path with two subpaths — eliminates anti-aliasing seams at outer/inner boundary. Canvas cases already used evenodd correctly; defensive bg-clear kept as safety net for data dots.
- Parity: Fixed Canvas↔SVG mismatch in `star` finder (Canvas was ring via evenodd, SVG was solid star; now both are rings via evenodd with two star polygon subpaths).
- shape-rendering="geometricPrecision" added to SVG finder `<g>` for crisper edge rendering.
- New finder styles: 6 added (gem-eye, crystal-eye, orbit-eye, ribbon-eye, pill-eye, beveled-eye) in both Canvas + SVG with identical geometry math.
- New inner eye styles: 4 added (gem, orbit, flower-4, ring-solid) in both Canvas + SVG with identical geometry math.
- Total styles: Finder 40→46, Inner Eye 20→24.
- Files modified: src/lib/customize-store.ts, src/lib/qr-custom-renderer.ts, src/components/qr/CustomizeDownloadPanel.tsx.
- Lint: 0 errors. Dev server: clean compiles, HTTP 200.
