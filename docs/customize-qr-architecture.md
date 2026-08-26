# QREndless — Customize QR Tool: Complete Code Architecture A-to-Z

> **Total Codebase:** 26 files · 45,957 lines · 0 missed modules · 0 modifications  
> **Scope:** Pure documentation of the EXISTING architecture. No updates, no changes.

---

## Table of Contents

| # | Section | Lines | File |
|---|---------|-------|------|
| A | Central State — customize-store.ts | 1,484 | src/lib/customize-store.ts |
| B | Rendering Engine — qr-custom-renderer.ts | 10,057 | src/lib/qr-custom-renderer.ts |
| C | SVG Preview Generator — qr-preview-svg.ts | 1,384 | src/lib/qr-preview-svg.ts |
| D | Design JSON Save/Load — design-file.ts | 381 | src/lib/design-file.ts |
| E | SVG Frame Templates — qr-frame-templates.ts | 4,497 | src/lib/qr-frame-templates.ts |
| F | Logo Presets + Text Engine — logo-presets.ts | 1,185 | src/lib/logo-presets.ts |
| G | Custom Options Hook — use-custom-options.ts | 162 | src/lib/use-custom-options.ts |
| H | Font Lazy Loader — lazy-fonts.ts | 29 | src/lib/lazy-fonts.ts |
| I | Auto-Save System — auto-save.ts | 282 | src/lib/auto-save.ts |
| J | Visual Scaling — qr-visual-utils.ts | 162 | src/lib/qr-visual-utils.ts |
| K | QR Generator + Export — qr-generator.ts | 1,226 | src/lib/qr-generator.ts |
| L | QR Validation — qr-validation.ts | 38 | src/lib/qr-validation.ts |
| M | Security — secure-utils.ts | 109 | src/lib/secure-utils.ts |
| N | Shared Types — shared-types.ts | 28 | src/lib/shared-types.ts |
| O | QR Types + Categories — qr-types.ts | 13,760 | src/lib/qr-types.ts |
| P | Animation Variants — animation-variants.ts | 51 | src/lib/animation-variants.ts |
| Q | Main Orchestrator — CustomizeQRApp.tsx | 1,422 | src/components/qr/CustomizeQRApp.tsx |
| R | Live Preview — CustomizeQRPreview.tsx | 1,330 | src/components/qr/CustomizeQRPreview.tsx |
| S | 15-Tab Panel — CustomizeDownloadPanel.tsx | 2,672 | src/components/qr/CustomizeDownloadPanel.tsx |
| T | Download Page — CustomizeDownloadPage.tsx | 1,376 | src/components/qr/CustomizeDownloadPage.tsx |
| U | Download Popup — CustomizeDownloadPopup.tsx | 948 | src/components/qr/CustomizeDownloadPopup.tsx |
| V | Dynamic Form — CustomizeDynamicForm.tsx | 1,008 | src/components/qr/CustomizeDynamicForm.tsx |
| W | Category Grid — CustomizeCategoryGrid.tsx | 340 | src/components/qr/CustomizeCategoryGrid.tsx |
| X | Type List — CustomizeTypeList.tsx | 279 | src/components/qr/CustomizeTypeList.tsx |
| Y | Landing Page — CustomizeLandingPage.tsx | 1,456 | src/components/qr/CustomizeLandingPage.tsx |
| Z | Print Size Selector — PrintSizeSelector.tsx | 291 | src/components/qr/PrintSizeSelector.tsx |
| ∞ | Cross-Cutting Concerns | — | Multiple files |

---

## A. Central State — `customize-store.ts` (1,484 lines)

### Purpose
World-class QR code customization state management. Separate from `qr-store` — fully independent Customize mode. 61 Dot Styles, 38 Finder Styles, 25 Premium SVG Frame Styles, 30+ Style Templates, Advanced Logo, Effects, Patterns, Undo/Redo, Real-time Scannability Score, Environment Simulator, Advanced Export, Print Specifications, Animated GIF Export, URL State Compression, Keyboard Shortcuts, Smart Palette from Logo.

### Type System

| Type | Definition | Count |
|------|-----------|-------|
| `AppStep` | `'choose-type' \| 'enter-data' \| 'download'` | 3 |
| `DownloadView` | `'customize' \| 'download'` | 2 |
| `DotStyle` | square, rounded, circle, dot, square-outline, circle-outline, diamond-outline, drop, capsule, rounded-extra, bubble, squircle, wave, leaf, star, diamond, heart, cross, hexagon, octagon, triangle, arrow + 40 premium styles | **61** |
| `FinderStyle` | All 40 original minus `rounded-diamond` + `shield-rounded` (removed as broken) = **38** |
| `FinderInnerStyle` | square, circle, dot, diamond, cross, naza, eyelet, flower, rounded-extra, gear, compass, sparkle, etc | **20** |
| `GradientType` | linear, radial, conic, diamond, sweep | **5** |
| `FrameStyle` | 25 SVG template IDs + classic canvas frame names | **25+** |
| `StyleTemplate` | 30+ brand-inspired presets (FollowGrad, LinkusBlue, MidnightOcean, etc) | **30+** |
| `LogoBgShape` | circle, square, rounded-square, hexagon, none | **5** |
| `BackgroundPattern` | none, dots, lines, crosshatch, waves, circles, diamonds, grid | **8** |
| `DotArrangement` | checkerboard, stripes, concentric, spiral, random, diagonal, grid | **7** |
| `CustomizeTab` | style, dot, finder, gradient, bg-gradient, bg-pattern, logo, frame, shadow, glow, emboss, noise, export, print, scannability | **15** |

### Numeric Clamping Helper

```typescript
function clamp(value: number, min: number, max: number): number {
  if (typeof value !== 'number' || Number.isNaN(value)) return min;
  return Math.min(Math.max(value, min), max);
}
```

**Why:** Before this helper, only 4 fields were clamped (qrMargin, frameTextSize, frameTextArc, frameTextLetterSpacing). Every other numeric field accepted NaN and negatives — which could allocate gigabytes of canvas memory or draw NaN-sized shapes.

### Complete Clamping Ranges (36 fields)

| Field | Min | Max |
|-------|-----|-----|
| dotSizeRatio | 0.1 | 1.0 |
| dotGapSize | 0 | 0.5 |
| dotCornerRadius | 0 | 1.0 |
| finderScale | 0.5 | 1.5 |
| logoSize | 5 | 50 |
| logoPadding | 0 | 20 |
| logoOpacity | 0 | 1.0 |
| logoBorderWidth | 0 | 20 |
| logoTextSize | 0.5 | 1.5 |
| logoTextGradientAngle | 0 | 360 |
| logoTextOutlineWidth | 0 | 8 |
| logoTextShadowBlur | 0 | 20 |
| logoTextShadowOffsetX | −10 | 10 |
| logoTextShadowOffsetY | −10 | 10 |
| logoTextGlowSize | 0 | 30 |
| logoTextLetterSpacing | −3 | 12 |
| bgPatternOpacity | 0 | 1.0 |
| bgPatternScale | 0.1 | 5.0 |
| framePadding | 0 | 100 |
| frameBorderWidth | 0 | 20 |
| frameCornerRadius | 0 | 100 |
| frameTextSize | 0.3 | 1.5 |
| frameTextArc | 80 | 360 |
| frameTextLetterSpacing | −2 | 10 |
| shadowBlur | 0 | 100 |
| shadowOffsetX | −50 | 50 |
| shadowOffsetY | −50 | 50 |
| glowIntensity | 0 | 100 |
| glowSpread | 0 | 50 |
| embossDepth | 0 | 10 |
| noiseIntensity | 0 | 0.5 |
| exportScale | 1 | 8 |
| exportDPI | 72 | 600 |
| qrMargin | 0 | 5 |
| downloadSize | 64 | 4096 |
| finderGradientAngle | 0 | 360 |
| fgGradientAngle | 0 | 360 |
| singleDotPatternRatio | 0 | 1 |

### State Fields (~90+)

**Content & Navigation:**
- `encodedContent` — the final encoded QR data string
- `selectedTypeId` — currently selected QR type ID (number | null)
- `formData` — Record<string, string> of form field values
- `step` — AppStep ('choose-type' | 'enter-data' | 'download')
- `selectedCategoryId` — currently selected category ID (number | null)
- `searchQuery` — search text for type filtering

**Download & Quality:**
- `downloadFormat` — DownloadFormat ('png' | 'jpg' | 'webp' | 'png-transparent' | 'svg' | 'pdf' | 'eps')
- `downloadSize` — pixel size (64–4096), default 1536
- `errorCorrectionLevel` — 'L' | 'M' | 'Q' | 'H'
- `filename` — output filename string
- `includeDate` — boolean, append date to filename
- `qrMargin` — quiet zone modules (0–5)

**Colors:**
- `foregroundColor` — hex string, default '#000000'
- `backgroundColor` — hex string, default '#ffffff'

**Dot Styling (7 fields):**
- `dotStyle`, `dotSizeRatio`, `dotGapSize`, `dotCornerRadius`, `dotColorEnabled`, `dotColor`

**Dot Arrangement (4 fields):**
- `dotArrangementEnabled`, `dotArrangement`, `dotArrangementStyle1`, `dotArrangementStyle2`

**Single Dot Pattern (3 fields):**
- `singleDotPatternEnabled`, `singleDotPattern`, `singleDotPatternRatio`

**Finder Styling (6 fields):**
- `finderStyle`, `finderInnerStyle`, `finderScale`, `finderColorEnabled`, `finderColor`, `innerEyeColorEnabled`, `innerEyeColor`

**Finder Gradient (6 fields):**
- `finderGradientEnabled`, `finderGradientType`, `finderGradientStartColor`, `finderGradientEndColor`, `finderGradientAngle`, `finderGradientMidColor`

**Foreground Gradient (6 fields):**
- `fgGradientEnabled`, `fgGradientType`, `fgGradientStartColor`, `fgGradientEndColor`, `fgGradientAngle`, `fgGradientMidColor`

**Background Gradient (4 fields):**
- `bgGradientEnabled`, `bgGradientType`, `bgGradientStartColor`, `bgGradientEndColor`

**Background Pattern (4 fields):**
- `bgPattern`, `bgPatternColor`, `bgPatternOpacity`, `bgPatternScale`

**Logo (12 fields):**
- `logoEnabled`, `logoDataUrl`, `logoSize`, `logoPadding`, `logoBgColor`, `logoRounded`, `logoBgShape`, `logoBorderEnabled`, `logoBorderColor`, `logoBorderWidth`, `logoOpacity`, `logoShadowEnabled`

**Logo Text Mode (6 fields):**
- `logoMode` ('image' | 'text' | 'preset'), `logoText`, `logoTextFont`, `logoTextColor`, `logoTextBold`, `logoTextItalic`, `logoTextSize`

**Premium Text Logo (19 fields):**
- `logoCustomFontFamily`, `logoCustomFontSrc`, `logoCustomFontLabel`
- `logoTextGradientEnabled`, `logoTextGradientType`, `logoTextGradientStops`, `logoTextGradientAngle`
- `logoTextOutlineEnabled`, `logoTextOutlineColor`, `logoTextOutlineWidth`
- `logoTextShadowEnabled`, `logoTextShadowColor`, `logoTextShadowBlur`, `logoTextShadowOffsetX`, `logoTextShadowOffsetY`
- `logoTextGlowEnabled`, `logoTextGlowColor`, `logoTextGlowSize`
- `logoTextLetterSpacing`

**Frame (16 fields):**
- `frameEnabled`, `frameStyle`, `frameColor`, `frameTextColor`, `frameText`, `framePadding`, `frameBorderWidth`, `frameCornerRadius`
- `frameTextFont`, `frameTextSize`, `frameTextBold`, `frameTextItalic`, `frameTextUppercase`, `frameTextCurve`, `frameTextArc`, `frameTextPosition`, `frameTextLetterSpacing`

**Effects (4 fields):** `shadowEnabled`, `shadowColor`, `shadowBlur`, `shadowOffsetX`, `shadowOffsetY`
**Glow (4 fields):** `glowEnabled`, `glowColor`, `glowIntensity`, `glowSpread`
**Emboss+Noise (4 fields):** `embossEnabled`, `embossDepth`, `noiseEnabled`, `noiseIntensity`

**Export (4 fields):** `exportScale`, `exportDPI`, `exportTransparentBg`, `exportAntiAlias`
**Print (4 fields):** `printBleedEnabled`, `printBleedSize`, `printCropMarks`, `printSafeZone`

**View (2 fields):** `downloadView` (DownloadView), `activeTab` (CustomizeTab)

**Generation Result (7 fields):** `qrDataUrl`, `qrSvgString`, `qrGenerated`, `qrGenerating`, `qrGenerationTime`, `qrVersion`, `qrModuleCount`, `qrDataLength`

**Undo/Redo (3 fields):** `undoHistory`, `redoHistory`, `undoIndex`

### Key Methods

| Method | Purpose |
|--------|---------|
| `setXxx()` (for every field) | Individual setter with clamping for numeric fields |
| `goBack()` | Navigate step backward |
| `resetAllSettings()` | Reset visual settings but keep content |
| `resetToDefaults()` | Full reset to initial state |
| `_pushUndoSnapshot()` | Capture entire state into undoHistory (max 30 snapshots) |
| `undo()` / `redo()` | Navigate undo/redo stack, regenerates QR |
| `generateFromFormData()` | Encode data using type's `encodeData` function → `encodedContent` |

### Auto-Save Integration
```typescript
createAutoSave(useCustomizeStore, 'qrendless-autosave-customize');
```
- No exclude list — all fields are serializable; `qrDataUrl` is transient but included
- 4MB max localStorage size
- 500ms debounce on every state change
- Armed on first restore/dismiss via `useAutoSaveRestore` hook

---

## B. Rendering Engine — `qr-custom-renderer.ts` (10,057 lines)

### Purpose
Canvas-based premium QR renderer with SVG export. The heart of the Customize tool — transforms CustomQROptions into pixel-perfect QR codes with 61 dot styles, 38 finder styles, 20 inner styles, gradients, logos, frames, effects, and 7-format export.

### Architecture
- Lazy-loads `qrcode` library: `let _qrcode; async function getQRCode() { ... }`
- LZ-String URL state compression for share links
- SVG Template Frame detection: `isSvgTemplateFrame(frameStyle)` → boolean
- SVG_TEMPLATE_FRAME_IDS = Set(QR_FRAME_TEMPLATES.map(t => t.id))

### CustomQROptions Interface (~50 fields)

| Group | Fields |
|-------|--------|
| QR Core | data, errorCorrectionLevel, size |
| Colors | foregroundColor, backgroundColor |
| Dot | dotStyle, dotSizeRatio, dotGapSize, dotCornerRadius |
| Dot Color | dotColorEnabled, dotColor |
| Dot Arrangement | dotArrangementEnabled, dotArrangement, dotArrangementStyle1, dotArrangementStyle2 |
| Single Pattern | singleDotPatternEnabled, singleDotPattern, singleDotPatternRatio |
| Finder | finderStyle, finderInnerStyle, finderScale, finderColorEnabled, finderColor, innerEyeColorEnabled, innerEyeColor |
| Finder Gradient | finderGradientEnabled, finderGradientType, finderGradientStartColor, finderGradientEndColor, finderGradientAngle, finderGradientMidColor |
| FG Gradient | fgGradientEnabled, fgGradientType, fgGradientStartColor, fgGradientEndColor, fgGradientAngle, fgGradientMidColor |
| BG Gradient | bgGradientEnabled, bgGradientType, bgGradientStartColor, bgGradientEndColor |
| BG Pattern | bgPattern, bgPatternColor, bgPatternOpacity, bgPatternScale |
| Logo | logoEnabled, logoDataUrl, logoSize, logoPadding, logoBgColor, logoRounded, logoBgShape, logoBorderEnabled, logoBorderColor, logoBorderWidth, logoOpacity, logoShadowEnabled |
| Frame | frameEnabled, frameStyle, frameColor, frameTextColor, frameText, framePadding, frameBorderWidth, frameCornerRadius, frameTextFont, frameTextSize, frameTextBold, frameTextItalic, frameTextUppercase, frameTextCurve, frameTextArc, frameTextPosition, frameTextLetterSpacing |
| Shadow | shadowEnabled, shadowColor, shadowBlur, shadowOffsetX, shadowOffsetY |
| Glow | glowEnabled, glowColor, glowIntensity, glowSpread |
| Emboss+Noise | embossEnabled, embossDepth, noiseEnabled, noiseIntensity |
| Quiet Zone | qrMargin |
| Advanced Export | transparentBg, antiAlias, dpi |

### Exported Functions

| Function | Signature | Purpose |
|----------|-----------|---------|
| `generateCustomQR` | (options) → Promise<CustomQRResult> | Main Canvas generation |
| `generateCustomSVG` | (options) → Promise<string> | SVG string generation |
| `downloadCustomFormat` | (options, format, filename) → Promise<void> | Multi-format download (7 formats) |
| `copyCustomToClipboard` | (options) → Promise<void> | Copy PNG to clipboard |
| `isSvgTemplateFrame` | (frameStyle) → boolean | SVG template vs Canvas frame detection |

### CustomQRResult Interface
```typescript
{
  dataUrl: string;       // base64 PNG data URL
  svgString: string;     // SVG markup string
  matrix: boolean[][];   // raw QR matrix for EPS generation
  version: number;       // QR version (1-40)
  moduleCount: number;   // modules per side
  dataLength: number;    // bytes of encoded data
  generationTime: number; // ms taken
}
```

### Rendering Pipeline (13 stages)

1. **QR Matrix Generation** — `getQRCode().create(text, { errorCorrectionLevel })` → boolean[][]
2. **Canvas Creation** — `document.createElement('canvas')` at options.size × options.size
3. **Background Drawing** — solid color OR gradient (5 types) OR pattern (8 patterns)
4. **Data Dot Drawing** — 61 styles × arrangement × pattern × separate color × gap × corner radius
5. **Finder Pattern Drawing** — 38 outer × 20 inner × gradient × separate color × scale
6. **Logo Drawing** — image/text with bg shape (5) × border × shadow × opacity
7. **Shadow Effect** — canvas filter: offsetX + offsetY + blur + color
8. **Glow Effect** — multi-pass shadow with intensity + spread
9. **Emboss Effect** — directional highlight/shadow with depth
10. **Noise Effect** — random pixel noise with intensity (0–0.5)
11. **SVG Template Frame** — if `isSvgTemplateFrame()`: QR → base64 → inject into SVG template
12. **Classic Canvas Frame** — else: drawFrame() with border + CTA text + curve/arc
13. **Export** — PNG/JPG/WebP/SVG/PDF/EPS/Transparent PNG via format-specific pipeline

### Dot Style Categories (61 total)

**The Classics (4):** square, rounded, circle, dot
**Outlines (3):** square-outline, circle-outline, diamond-outline
**Soft & Fluid (7):** drop, capsule, rounded-extra, bubble, squircle, wave, leaf
**Stars & Gems (8):** star, diamond, heart, cross, hexagon, octagon, triangle, arrow
**Premium Outlines (8):** leaf-outline, star-outline, heart-outline, cross-outline, hexagon-outline, octagon-outline, triangle-outline, arrow-outline
**Premium Special (33):** naza, eyelet, flower, gear, compass, sparkle, mosaic, weave, tribal, leaf-fill, star-fill, heart-fill, cross-fill, hexagon-fill, octagon-fill, triangle-fill, arrow-fill, petal, flame, crystal, vortex, ring, dash, ribbon, thunder, ripple, morse, dot-ring, shield-eye, barcode, braille, zen, origami

### Finder Outer Style Categories (38 total)

**The Classics (4):** square, rounded, circle, dot
**Outlines (3):** square-outline, circle-outline, diamond-outline
**Premium (31):** crown-eye, scallop, gear-eye, sun-eye, leaf-eye, compass-eye, flower-eye, naza-eye, eyelet-eye, star-eye, heart-eye, cross-eye, hexagon-eye, octagon-eye, triangle-eye, arrow-eye, petal-eye, flame-eye, crystal-eye, vortex-eye, ring-eye, dash-eye, ribbon-eye, thunder-eye, ripple-eye, morse-eye, shield-eye, barcode-eye, braille-eye, zen-eye, origami-eye

*(Note: `rounded-diamond` and `shield-rounded` were removed during stress testing — they produced broken/asymmetric renders)*

### Finder Inner Style Categories (20 total)

square, circle, dot, diamond, cross, naza, eyelet, flower, rounded-extra, gear, compass, sparkle, mosaic, weave, leaf, star, heart, hexagon, octagon, triangle

### SVG Frame Injection Pipeline

When `isSvgTemplateFrame(frameStyle)` returns **true**:
1. Canvas renders QR **without** frame drawing (skips drawFrame())
2. Canvas output converted to base64 PNG data URL
3. SVG template's `<!-- QR_PLACEHOLDER -->` replaced with `<image href="data:image/png;base64,...">`
4. CTA text injected: if `textPath` → `<textPath>`, else → `<text>` centered in textViewBox
5. Dynamic colors injected by replacing CSS class defaults (`.frame-color`, `.background-color`, `.text-color`)
6. If `hasBakedText` → skip additional text injection (template already has hand-crafted vector text)
7. Final SVG rendered to PNG/PDF/SVG via format-specific pipeline

### Download Format Support (7 formats)

| Format | Engine | Notes |
|--------|--------|-------|
| PNG | canvas.toDataURL('image/png') | Standard raster |
| JPG | canvas.toDataURL('image/jpeg', 0.92) | Quality 92% |
| WebP | canvas.toDataURL('image/webp', 0.90) | Quality 90% |
| SVG | generateCustomSVG() → SVG string | Native vector |
| PDF | jsPDF + canvas image embedding | Print-ready |
| EPS | Raw PostScript string from QR matrix | Professional print |
| Transparent PNG | canvas.toDataURL('image/png') without background fill | No BG |

---

## C. SVG Preview Generator — `qr-preview-svg.ts` (1,384 lines)

### Purpose
Produces clean, crisp, high-contrast inline SVG previews for every DotStyle, FinderStyle, and FinderInnerStyle. These previews appear in the CustomizeDownloadPanel selector grids so users can SEE the actual shape they're picking.

### Design Rules
- **Foreground:** #0f172a (slate-900 — slightly softer than pure black)
- **Background:** #ffffff (pure white)
- **ViewBox:** 40×40 for every preview
- **shape-rendering:** "geometricPrecision" on root <svg>
- **Self-contained:** No external CSS/classes
- **Faithful match:** Proportions identical to actual Canvas renderer in qr-custom-renderer.ts

### Shared Constants
```typescript
const FG = '#0f172a';
const BG = '#ffffff';
const SIZE = 40;
const M = 4;            // outer margin
const INNER = SIZE - 2 * M; // drawable area = 32
```

### Math Helpers (mirrors qr-custom-renderer.ts)
- `starPoints(cx, cy, outerR, innerR, points)` → SVG polygon points string
- `hexPoints(cx, cy, r)` → 6-point hexagon
- `octPoints(cx, cy, r)` → 8-point octagon
- `triPoints(cx, cy, r)` → 3-point triangle
- `diamondPoints(cx, cy, rw, rh)` → 4-point diamond
- `arcPath(cx, cy, r, startAngle, endAngle)` → SVG arc path

### Exported Functions

| Function | Input | Output | Count |
|----------|-------|--------|-------|
| `dotPreviewSvg(style)` | DotStyle | Inline SVG string | **61** styles |
| `finderPreviewSvg(style)` | FinderStyle | Inline SVG string | **38** styles |
| `finderInnerPreviewSvg(style)` | FinderInnerStyle | Inline SVG string | **20** styles |

---

## D. Design JSON Save/Load — `design-file.ts` (381 lines)

### Purpose
Browser-only design persistence. No server calls. Single source of truth for design-file format. Both "Save Design" (single JSON) and "Download Design Package" (ZIP of JSON + logo.png) use it.

### Schema Versioning
```typescript
const DESIGN_SCHEMA_VERSION = 1;
```
Bumped when serialized shape changes in backwards-incompatible way. On load, mismatch shows toast warning but still attempts restore.

### DESIGN_FIELDS Catalog (85 fields)
Every visual + content state field, excluding:
- **Runtime-only:** qrDataUrl, qrSvgString, qrGenerated, qrModuleCount, qrDataLength, qrGenerating, qrGenerationTime, qrVersion
- **Navigation:** step, selectedCategoryId
- **Undo/Redo:** undoHistory, redoHistory, undoIndex
- **View:** downloadView, activeTab, searchQuery

Fields include: encodedContent, selectedTypeId, formData, downloadFormat, downloadSize, errorCorrectionLevel, filename, includeDate, qrMargin, foregroundColor, backgroundColor, + ALL dot/finder/gradient/logo/frame/effect/export/print fields listed in Section A.

### Numeric Clamp Ranges (30+ fields)
Applied to EVERY numeric value in loaded JSON before it reaches the store. Defense-in-depth: store setters also clamp, but JSON load uses `set()` in a few places, so clamping happens here too.

Same 36 ranges as listed in Section A's clamping table.

### Key Functions

| Function | Signature | Purpose |
|----------|-----------|---------|
| `serializeDesignState` | (store: DesignStoreLike) → Record<string, unknown> | Build JSON object from store state |
| `applyDesignState` | (storeApi, raw, filename?) → LoadResult | Apply parsed JSON to store with clamping + setter-first strategy |
| `downloadDesignJson` | (design, filename) → void | Trigger browser download of .json file |
| `readDesignFile` | (file: File) → Promise<unknown> | Read + parse uploaded JSON file |

### LoadResult Interface
```typescript
{
  applied: boolean;           // True if at least one field was applied
  logoMissing: boolean;       // Logo enabled but logoDataUrl missing (warns for image-mode)
  versionMismatch: boolean;   // schemaVersion was different from current
  fileVersion: number | null; // schemaVersion found in file
  clampedCount: number;       // Number of numeric values clamped into range
  warnings: string[];         // Non-fatal warnings for toast display
  filename?: string;          // Loaded filename for success messages
}
```

### Apply Strategy (3-tier fallback)
1. **Dedicated setter first:** Try `setDotStyle(value)`, `setDownloadSize(value)`, etc. — preserves undo tracking + store clamping
2. **Direct setState fallback:** `storeApi.setState({[key]: value})` — for fields without dedicated setters (e.g., selectedTypeId)
3. **Skip on failure:** One bad field doesn't abort entire load. Logger warning issued.

### Logo-Missing Detection
- If `logoEnabled === true` AND `logoMode !== 'text'` AND `logoDataUrl` is empty/missing → `logoMissing = true`
- Text-mode logos don't need stored logoDataUrl: the panel regenerates from logoText + font fields on mount

---

## E. SVG Frame Templates — `qr-frame-templates.ts` (4,497 lines)

### Purpose
Enterprise-grade SVG template injection for QR code frames. Adding a new frame = adding one object to QR_FRAME_TEMPLATES. Zero code changes needed.

### QRFrameTemplate Interface
```typescript
{
  id: string;                      // Unique identifier
  name: string;                    // Display name
  svgTemplate: string;             // Raw SVG with placeholders
  qrViewBox: { x, y, width, height }; // QR injection position
  textViewBox: { x, y, width, height }; // CTA text position
  textPath?: string;               // SVG path d-attribute for curved text
  category?: string;               // UI grouping category
  hasBakedText?: boolean;          // Template has pre-rendered calligraphy text
}
```

### 25 SVG Frame Templates by Category

| Category | Templates |
|----------|-----------|
| Modern | rounded-pill-frame, badge-circle-frame, modern-square-frame, minimal-frame, sleek-bar-frame |
| Professional | stamp-circle, certificate-frame, corporate-frame, official-seal-frame |
| Premium | premium-script-calligraphy, premium-script-modern, premium-ribbon, premium-vintage |
| Showcase | showcase-frame-1, showcase-frame-2, showcase-frame-3 |
| Showcase2/3 | additional showcase variants |
| WiFi | wifi-scan-frame |
| Social | social-share-frame |
| Payment | payment-qr-frame |

### Template Placeholders
- `<!-- QR_PLACEHOLDER -->` — replaced with base64 <image> element
- `<!-- TEXT_PLACEHOLDER -->` — replaced with <text> or <textPath> element
- CSS classes: `.frame-color`, `.background-color`, `.text-color` — dynamic color injection

### Frame Font Catalog (25 + 1 signature)

| Category | Fonts |
|----------|-------|
| Sans-Serif (10) | Inter, Poppins, Montserrat, Roboto, Open Sans, Lato, Raleway, Nunito, Quicksand, Archivo |
| Serif (5) | Playfair Display, Merriweather, Lora, Cormorant Garamond, PT Serif |
| Display (6) | Bebas Neue, Anton, Archivo Black, Righteous, Audiowide, Bungee |
| Script (5) | Permanent Marker, Pacifico, Lobster, Dancing Script, Great Vibes |
| Monospace (2) | JetBrains Mono, Fira Code |
| Modern (4) | Russo One, Source Code Pro, Rubik, Jost + Questrial, Oswald |

### Helper Functions
- `resolveFontFamily(fontKey)` → CSS font-family stack string
- `framePreviewHtml(templateId)` → HTML for selector grid thumbnails
- `FRAME_FONTS_GOOGLE_URL` → URL for dynamic Google Font <link> injection
- Each font stack ends in system fallback (Georgia/serif or Arial/sans-serif or cursive)

---

## F. Logo Presets + Text Engine — `logo-presets.ts` (1,185 lines)

### Purpose
Pre-made brand & icon SVG logos for quick QR center insertion without file upload, plus a full text-to-logo SVG generation engine with premium gradient, outline, shadow, glow, and letter spacing.

### LogoPreset Interface
```typescript
{
  key: string;               // Stable identifier (persisted as logoPresetKey)
  label: string;             // Human-readable label
  category: LogoPresetCategory; // 'social'|'tech'|'utility'|'lifestyle'|'emoji'
  svg: string;               // Raw SVG markup (no XML prolog)
}
```

### 38 Logo Presets

| Category | Count | Presets |
|----------|-------|---------|
| Social | 7 | Facebook, Instagram, WhatsApp, X/Twitter, LinkedIn, YouTube, Telegram |
| Tech | 8 | GitHub, Apple, Android, Windows, Chrome, React, Node.js, Python |
| Utility | 7 | WiFi, Email, Phone, Map, Cart, Lock, Heart |
| Lifestyle | 8 | Music, Camera, Coffee, Book, Fitness, Globe, Plane, Bike |
| Emoji | 8 | Smiley, Star, Fire, Heart-Eyes, Thumbs-Up, Rocket, Crown, Sun |

### Logo Text Engine

**LOGO_TEXT_FONTS:** 35 fonts organized by category:
- Sans: Inter, Poppins, Montserrat, Roboto, Open Sans, Lato, Raleway, Nunito, Work Sans, Quicksand, Archivo, Rubik, Jost, Questrial, Oswald
- Serif: Playfair Display, Merriweather, Lora, Cormorant Garamond, PT Serif
- Display: Bebas Neue, Anton, Archivo Black, Righteous, Audiowide, Bungee, Russo One
- Script: Permanent Marker, Pacifico, Lobster, Dancing Script, Great Vibes, Sacramento
- Mono: JetBrains Mono, Fira Code, Source Code Pro

### Key Functions

| Function | Purpose |
|----------|---------|
| `svgToDataUrl(svg)` | Convert SVG string → `data:image/svg+xml;base64,...` URL |
| `textToLogoDataUrl(text, font, color, bold, italic, size)` | Generate SVG text logo → data URL |
| `getLogoDataUrl(presetKey)` | Lazy conversion of preset SVG → data URL |
| `preloadLogoFont(fontKey)` | Call document.fonts.load() for text logo fonts |
| `loadCustomFont(src, family, label)` | Dynamic custom font from uploaded .ttf/.otf/.woff |
| `parseCustomFontInput(file)` | Extract font metadata from uploaded font file |
| `sanitizeFontFamilyName(name)` | Strip dangerous chars from font names |
| `validateCssColor(color)` | Ensure color is valid CSS hex/rgb/hsl |
| `colorToHex(color)` | Convert any CSS color → #RRGGBB hex |

### Premium Text Logo Features
- **Custom font:** User-uploaded .ttf/.otf/.woff → loadCustomFont() → canvas rendering
- **Gradient:** 5 types (linear/radial/conic/diamond/sweep) with angle + stops array
- **Outline:** Color + width (0–8px)
- **Shadow:** Color + blur (0–20px) + offsetX/Y (−10 to 10)
- **Glow:** Color + size (0–30px)
- **Letter spacing:** −3 to 12px

---

## G. Custom Options Hook — `use-custom-options.ts` (162 lines)

### Purpose
**Single source of truth** for building CustomQROptions. Before this hook, `buildCustomOptions()` was duplicated across 3 components. Each copy drifted — preview and download produced DIFFERENT renders.

### Hook Signature
```typescript
function useCustomOptions(): () => CustomQROptions
```

### Architecture
- Subscribes to `useCustomizeStore` once
- Returns memoized `buildCustomOptions()` callback via `useCallback`
- ALWAYS includes every customization field the renderer knows about
- Every consumer (Preview, DownloadPage, DownloadPopup, DownloadPanel) MUST use it

### Field Coverage
Maps ALL 50+ store fields → CustomQROptions properties with exact naming:
- Content: data → encodedContent, errorCorrectionLevel, size → downloadSize
- Colors: foregroundColor, backgroundColor
- Dot + Arrangement + Pattern: 16 fields
- Finder + Gradient: 13 fields
- Gradients: fg + bg (10 fields)
- Pattern: 4 fields
- Logo: 12 fields
- Frame: 16 fields
- Effects: shadow (5), glow (4), emboss (2), noise (2)
- Quiet zone: qrMargin
- Export: transparentBg → exportTransparentBg, antiAlias → exportAntiAlias, dpi → exportDPI

---

## H. Font Lazy Loader — `lazy-fonts.ts` (29 lines)

### Function
```typescript
function loadCustomizeFonts(): void
```
On-demand Google Fonts stylesheet injection. Called when Customize tool is activated. Saves ~50 HTTP requests on initial page load.

### Architecture
- Module-level flags: `fontsLoaded`, `fontsLoading` (prevent double-load)
- Creates `<link rel="stylesheet">` with 35 Google Fonts URL
- Injected into `document.head`

### 35 Fonts
Poppins, Montserrat, Inter, Roboto, Open Sans, Lato, Raleway, Nunito, Work Sans, Playfair Display, Merriweather, Lora, Cormorant Garamond, PT Serif, Bebas Neue, Anton, Archivo Black, Righteous, Audiowide, Bungee, Russo One, Permanent Marker, Pacifico, Lobster, Dancing Script, Great Vibes, Sacramento, JetBrains Mono, Fira Code, Source Code Pro, Rubik, Jost, Questrial, Oswald, Quicksand

---

## I. Auto-Save System — `auto-save.ts` (282 lines)

### Purpose
Universal draft persistence for every tool. 100% browser-based, works offline, zero server calls.

### Envelope Format
```json
{ "v": 1, "ts": 1700000000000, "state": { ...all serializable fields... } }
```

### Core Functions

| Function | Purpose |
|----------|---------|
| `createAutoSave(store, key, options?)` | Subscribe to store, debounce 500ms, serialize, write localStorage (max 4MB) |
| `restoreAutoSave(store, key, options?)` | Read + parse envelope, merge into store, arm saves |
| `peekAutoSave(key)` | Read metadata ONLY (hasData + timestamp) without applying |
| `armAutoSave(key)` | Arm future saves without applying state |
| `clearAutoSave(key)` | Remove draft from localStorage |

### Customize Integration
```typescript
createAutoSave(useCustomizeStore, 'qrendless-autosave-customize');
```
- No exclude list, 4MB max, 500ms debounce
- useAutoSaveRestore hook → draftAge, restoreDraft(), dismissDraft(), clearDraft(), sharedDesignLoaded, triggerReset()

---

## J. Visual Scaling — `qr-visual-utils.ts` (162 lines)

### SIZE_VISUAL_ANCHORS (10 anchor points)

| Size (px) | Fraction | Preset |
|-----------|----------|--------|
| 0 | 0.10 | Zero |
| 21 | 0.15 | Tiny |
| 64 | 0.18 | Min |
| 256 | 0.25 | S |
| 512 | 0.35 | M |
| 1024 | 0.48 | L |
| 1536 | 0.60 | XL |
| 2048 | 0.74 | 2K |
| 3840 | 0.92 | 4K |
| 4096 | 0.95 | Max |

### Exported Functions
- `downloadSizeToVisualFraction(size)` — piecewise-linear px → fraction
- `visualFractionToDownloadSize(fraction)` — inverse for drag-to-resize
- `downloadSizeToVisualPercent(size)` — for CSS width
- `getSizeLabel(size)` — {label: 'S'|'M'|'L'|'XL'|'2K'|'4K'|'4K+', desc}
- `pxToMm(px)` / `mmToPx(mm)` — 300 DPI conversion
- `calculateScanDistance(qrSizePx)` — estimated scan distance string
- `recommendECC(qrSizePx)` — smart ECC (<25mm→H, <50mm→Q, <100mm→M, else→L)
- `getPrintSizeCategory(mm)` — {emoji, label}
- `getNextSizeUp(current)` / `getNextSizeDown(current)` — SIZE_STEPS stepping
- `SIZE_MIN = 0`, `SIZE_MAX = 4096`

---

## K. QR Generator + Export — `qr-generator.ts` (1,226 lines)

### Key Functions (used by Customize tool)
- `generateQR(text, options)` → QRGenerationResult — base QR generation
- `sanitizeFilename(filename)` — remove special chars
- `stripAlphaFromColor(color)` — #RRGGBBAA → #RRGGBB
- `fallbackCopyTextToClipboard(text)` — execCommand('copy') fallback
- `copyRawData(text)` — copy QR data string to clipboard
- `downloadQR(dataUrl, filename, format)` — trigger browser download
- PDF via jsPDF, EPS via PostScript from QR matrix

---

## L. QR Validation — `qr-validation.ts` (38 lines)

### Logic
```typescript
type ValidationResult = 'valid' | 'near-capacity' | 'invalid';
```
Checks: encodedContent non-empty, qrDataUrl valid data URL, qrGenerated true, dataBytes within capacity (L:2953, M:2331, Q:1663, H:1273). If >70% of limit → 'near-capacity'.

---

## M. Security — `secure-utils.ts` (109 lines)

### ID Generation
- `secureId(length=12)` — crypto.getRandomValues + rejection sampling, 72 bits entropy
- `timestampedSecureId()` — `t${Date.now().toString(36)}-${secureId(8)}`

### SVG Sanitization
- `sanitizeSVG(svg)` — remove <script>, on* handlers, javascript: URLs, data:text/html URLs

### HTML Sanitization
- `sanitizeHtmlSync(html)` — remove dangerous tags + event handlers + injection URLs

---

## N. Shared Types — `shared-types.ts` (28 lines)

| Type | Definition |
|------|-----------|
| `AppStep` | `'choose-type' \| 'enter-data' \| 'download'` |
| `ErrorCorrection` | `'L' \| 'M' \| 'Q' \| 'H'` |
| `DownloadFormat` | `'png' \| 'jpg' \| 'webp' \| 'png-transparent' \| 'svg' \| 'pdf' \| 'eps'` |

---

## O. QR Types + Categories — `qr-types.ts` (13,760 lines)

### Lazy Loading
```typescript
let _QR_TYPES: QRType[] | null = null;
function getQRTypes(): QRType[] {
  if (!_QR_TYPES) { _QR_TYPES = [ ...1469 types... ]; }
  return _QR_TYPES;
}
```

### 39 Categories · 1469 Types
Communication (24), Social Media (22), Payment (25), Business & Marketing (28), Networking & Identity (25), Events & Venues (17), Education (25), Healthcare & Wellness (25), Food & Restaurant (162), Smart Packaging (107), Government (24), Real Estate (96), Automotive (102), Legal & Compliance (22), Environment (24), Personal & Lifestyle (17), Creative & Design (69), Security & Verification (22), Gaming & Esports (77), Travel & Tourism (22), + 19 more categories

---

## P. Animation Variants — `animation-variants.ts` (51 lines)

| Variant | Definition |
|---------|-----------|
| `fadeUp` | hidden: {opacity:0, y:24}, visible: custom delay stagger |
| `staggerContainer` | hidden: {}, visible: {staggerChildren: 0.06} |
| `staggerChild` | hidden: {opacity:0, y:16}, visible: {opacity:1, y:0} |
| `listContainerVariants` | hidden: {opacity:0}, visible: {staggerChildren: 0.03} |
| `listItemVariants` | hidden: {opacity:0, y:8}, visible: {opacity:1, y:0} |
| `searchResultVariants` | hidden: {opacity:0, x:-10}, visible: custom delay |

---

## Q. Main Orchestrator — `CustomizeQRApp.tsx` (1,422 lines)

### Step Composition

| Step | Left Panel | Right Panel |
|------|-----------|-------------|
| choose-type | — | CustomizeCategoryGrid → CustomizeTypeList |
| enter-data | CustomizeDynamicForm | CustomizeQRPreview |
| download (customize) | CustomizeDownloadPanel | CustomizeQRPreview |
| download (download) | — | CustomizeDownloadPage |

### QR Generation Pipeline
1. Store change → debounced 300ms timer
2. Timer fires → startTransition → setQRGenerating(true)
3. generateCustomQR(buildCustomOptions())
4. setQRResult(dataUrl, svgString, version, moduleCount, dataLength, generationTime)
5. If isSvgTemplateFrame → SVG template post-processing
6. Canvas cleanup: width=0, height=0

### Font Loading on Mount
- loadCustomizeFonts() → 35 Google Fonts
- FRAME_FONTS_GOOGLE_URL → frame text fonts <link>

### Keyboard Shortcuts
- Ctrl+Z → undo(), Ctrl+Shift+Z → redo()

### Share Design
- Store → LZ-String → ?d=<compressed> (max 8000 chars)

---

## R. Live Preview — `CustomizeQRPreview.tsx` (1,330 lines)

### Drag Resize System
- 8 HandlePosition types: tl, tr, bl, br, t, r, b, l
- Pointer events for cross-device support
- Visual fraction → download size conversion
- SIZE_MIN to SIZE_MAX clamping

### Scannability Badge
- valid (green), near-capacity (amber), invalid (red)
- Shows QR version, module count, data length

### Canvas Cleanup
```typescript
canvas.width = 0; canvas.height = 0; canvas = null;
```

---

## S. 15-Tab Panel — `CustomizeDownloadPanel.tsx` (2,672 lines)

### 15 Tabs
1. Style — 30+ templates
2. Dot — 61 styles + size/gap/corner + color + arrangement + pattern
3. Finder — 38 outer + 20 inner + scale + color + gradient
4. Gradient — FG gradient (5 types × 3 colors × angle)
5. BG Gradient — background gradient
6. BG Pattern — 8 patterns × color/opacity/scale
7. Logo — 3 modes × 38 presets × premium text features
8. Frame — 25+ SVG + classic frames + CTA text
9. Shadow — color × blur × offset
10. Glow — color × intensity × spread
11. Emboss — depth
12. Noise — intensity
13. Export — scale × DPI × transparent × anti-alias
14. Print — bleed/crop/safe zone
15. Scannability — environment + scan distance + ECC

---

## T. Download Page — `CustomizeDownloadPage.tsx` (1,376 lines)

### Features
- Size presets (S/M/L/XL/2K/4K)
- ECC selector (L/M/Q/H)
- 7-format grid
- PDF paper sizes (A4/A5/Letter/Card)
- Filename + date toggle
- Quick actions (copy data, share URL)
- Design JSON save/load

---

## U. Download Popup — `CustomizeDownloadPopup.tsx` (948 lines)

Compact popup for quick format selection with size/ECC controls.

---

## V. Dynamic Form — `CustomizeDynamicForm.tsx` (1,008 lines)

- 15 field types with validation
- Collapsible sections per field.section
- Live preview regeneration
- Auto-encode via encodeData
- Password toggle, URL auto-prefix
- "Generate despite warnings" alert dialog

---

## W. Category Grid — `CustomizeCategoryGrid.tsx` (340 lines)

- Sticky search bar + popular types + recent types (localStorage max 10)
- Responsive grid (1→2→3→4→5 columns)
- Category cards with active/inactive badges

---

## X. Type List — `CustomizeTypeList.tsx` (279 lines)

- Subcategory grouping with headers
- Type cards with popular badge
- Back navigation + search + Coming Soon panel

---

## Y. Landing Page — `CustomizeLandingPage.tsx` (1,456 lines)

- Hero + feature highlights + FAQ accordion + related tools + premium footer
- Framer Motion animations

---

## Z. Print Size Selector — `PrintSizeSelector.tsx` (291 lines)

- Zoom +/− + direct px input + size pills + 10 print presets
- Smart ECC recommendation + "Fix ECC" button
- Status bar (mm, scan distance, ECC)
- Accent color support (primary | emerald)

---

## ∞. Cross-Cutting Concerns

### Data Flow Architecture

```
User Input → customize-store (Zustand)
    → useCustomOptions() → CustomQROptions
    → qr-custom-renderer → Canvas/SVG
    → data URL → Preview/Download
```

### Persistence Stack

```
customize-store → auto-save.ts → localStorage (4MB max, 500ms debounce)
design-file.ts → serializeDesignState() → .json export
design-file.ts → applyDesignState() → .json import (85 fields, 36 clamps)
tool-collections.ts → LZ-String URL share (max 8000 chars)
```

### Undo/Redo System

```
Any setter → _pushUndoSnapshot() → undoHistory[] (max 30)
undo()/redo() → restore snapshot → regenerate QR
```

### Security Layers

| Layer | Module | Protection |
|-------|--------|-----------|
| ID Generation | secure-utils | crypto.getRandomValues + rejection sampling |
| SVG Sanitization | secure-utils | Strip <script>, on* handlers, javascript: URLs |
| HTML Sanitization | secure-utils | Strip dangerous tags + event handlers |
| Font Names | logo-presets | sanitizeFontFamilyName |
| Color Validation | logo-presets | validateCssColor + colorToHex |
| Numeric Defense | customize-store + design-file | clamp() on every setter + JSON load |
| Color Strip | qr-generator | stripAlphaFromColor prevents 8-char hex crash |
| Download Safety | download-utils | Safari detection + fallback |

### Font Loading Architecture

```
Page Mount → loadCustomizeFonts() (35 Google Fonts)
           → FRAME_FONTS_GOOGLE_URL (frame text fonts)
           → preloadLogoFont() (text logo fonts)
           → loadCustomFont() (user-uploaded .ttf/.otf/.woff)
```

### Component Dependency Graph

```
CustomizeQRApp
    ├── HeroHeader
    ├── CustomizeCategoryGrid
    ├── CustomizeTypeList
    ├── CustomizeDynamicForm
    ├── CustomizeQRPreview
    ├── CustomizeDownloadPanel (15 tabs)
    ├── CustomizeDownloadPage
    ├── CustomizeDownloadPopup
    ├── PrintSizeSelector
    ├── UploadJsonButton
    └── QRErrorBoundary
```

### Rendering Path Decision Tree

```
generateCustomQR(options)
    → Get QR matrix (qrcode library)
    → Create Canvas (options.size)
    → Draw Background (solid/gradient/pattern)
    → Draw Data Dots (61 styles × arrangement × pattern × color)
    → Draw Finder Patterns (38 × 20 × scale × color × gradient)
    → Draw Logo (image/text × shape × border × shadow × opacity)
    → Apply Effects (shadow/glow/emboss/noise)
    → Apply Frame? → SVG Template → post-process OR Canvas → drawFrame()
    → Export → PNG/JPG/WebP/SVG/PDF/EPS/Transparent PNG
```

---

## Appendix: File Size Summary

| File | Lines | Category |
|------|-------|----------|
| qr-types.ts | 13,760 | Type Definitions |
| qr-custom-renderer.ts | 10,057 | Rendering |
| qr-frame-templates.ts | 4,497 | Frame Templates |
| qr-preview-svg.ts | 1,384 | SVG Previews |
| CustomizeDownloadPanel.tsx | 2,672 | UI - Panel |
| customize-store.ts | 1,484 | State |
| CustomizeQRApp.tsx | 1,422 | UI - Orchestrator |
| CustomizeLandingPage.tsx | 1,456 | UI - Landing |
| CustomizeDownloadPage.tsx | 1,376 | UI - Download |
| CustomizeQRPreview.tsx | 1,330 | UI - Preview |
| qr-generator.ts | 1,226 | Generation |
| logo-presets.ts | 1,185 | Logo Engine |
| CustomizeDynamicForm.tsx | 1,008 | UI - Form |
| CustomizeDownloadPopup.tsx | 948 | UI - Popup |
| design-file.ts | 381 | Persistence |
| CustomizeCategoryGrid.tsx | 340 | UI - Categories |
| PrintSizeSelector.tsx | 291 | UI - Size |
| auto-save.ts | 282 | Persistence |
| CustomizeTypeList.tsx | 279 | UI - Type List |
| qr-visual-utils.ts | 162 | Visual Scaling |
| use-custom-options.ts | 162 | Hook |
| secure-utils.ts | 109 | Security |
| qr-validation.ts | 38 | Validation |
| animation-variants.ts | 51 | Animation |
| shared-types.ts | 28 | Types |
| lazy-fonts.ts | 29 | Font Loading |
| **TOTAL** | **45,957** | **26 files** |

---

*Document generated from complete source code analysis. Zero modifications. Zero missed modules.*
