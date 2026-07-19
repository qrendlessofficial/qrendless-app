# Task 1 - Fix 14 Premium Outer Eye Styles

## Agent: Main Agent

## Work Completed

### Removals
- Removed `rounded-diamond` and `shield-rounded` from:
  - `customize-store.ts` (FinderStyle type + doc comment)
  - `CustomizeDownloadPanel.tsx` (FINDER_STYLES array + section label 40→38)
  - `qr-custom-renderer.ts` (canvas drawFinderPattern + SVG svgFinderPattern)
  - `qr-preview-svg.ts` (finderContent function)

### Fixes Applied (12 styles × 3 renderers each = 36 code blocks)

| Style | Key Fix |
|-------|---------|
| crown-eye | Symmetric 3-peak layout, proportional peakH=0.7×ms |
| scallop | Kept as-is (already good) |
| gear-eye | Pronounced tooth profile, toothDepth=0.55×ms |
| sun-eye | Wider rays (10 rays, 0.25 angular width) |
| starburst-ring | Matching star inner cutout (not circle) |
| dot-matrix | Larger dots (0.35×ms), wider spacing, corner dots |
| wave-frame | Higher amplitude (0.5×ms), 4 waves, wavy inner cutout |
| chevron-eye | Wider (2.5×ms) and deeper (0.8×ms) V-cuts |
| star-8-ring | Matching star inner cutout |
| drop-eye | Contained within bounds, centered properly |
| cross-rounded | Wider arms (3×ms) |
| morse-frame | Pattern scaled to fill fullSize exactly |

### Lint: No new errors introduced
