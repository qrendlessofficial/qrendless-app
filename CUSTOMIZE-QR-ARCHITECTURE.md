# QRForge PRO — Customize QR Code Architecture (A-to-Z)

> Complete technical reference for rebuilding the Customize QR module from scratch.

---

## 📁 File Map (10 Core Files)

```
src/
├── lib/
│   ├── customize-store.ts          ← Zustand state (982 lines)
│   ├── qr-custom-renderer.ts       ← Canvas rendering engine (5598 lines)
│   ├── qr-frame-templates.ts       ← 21 SVG frame templates (950 lines)
│   ├── qr-visual-utils.ts          ← Visual scaling math (241 lines)
│   ├── qr-validation.ts            ← Content validation (38 lines)
│   └── qr-types.ts                 ← 40+ QR type definitions (huge, shared)
│
├── components/qr/
│   ├── CustomizeQRApp.tsx          ← Main app shell + 3-step flow (635 lines)
│   ├── CustomizeCategoryGrid.tsx   ← Category selection grid (394 lines)
│   ├── CustomizeTypeList.tsx       ← Type list within category (307 lines)
│   ├── CustomizeDynamicForm.tsx    ← Dynamic form per QR type (1200+ lines)
│   ├── CustomizeQRPreview.tsx      ← QR preview (3 modes) (1200+ lines)
│   ├── CustomizeDownloadPanel.tsx  ← 14-tab customization panel (2050+ lines)
│   ├── CustomizeDownloadPopup.tsx  ← Download page (2 modes) (1013 lines)
│   └── PrintSizeSelector.tsx       ← Interactive size editor (324 lines)
│
└── app/
    └── page.tsx                    ← Entry point (routes to CustomizeQRApp)
```

---

## 1. APP FLOW — 3 Steps

```
choose-type ──→ enter-data ──→ download
     │               │              │
     │               │              ├── Customize tab (DEFAULT)
     │               │              └── Download tab
     │               │
     │               ├── Desktop: Form (left) + QR Preview (right)
     │               └── Mobile: Form + Compact preview (bottom strip)
     │
     ├── Desktop: Category Grid (left) + Type List (right)
     └── Mobile: Full-screen category grid → type list
```

**Navigation (`goBack`):**
- `download` → `enter-data`
- `enter-data` → `choose-type` (resets form, QR, search)
- `choose-type` + category selected → deselect category

---

## 2. STATE MANAGEMENT — `customize-store.ts`

### 2.1 Core Types

```typescript
type AppStep = 'choose-type' | 'enter-data' | 'download'

type DotStyle = 'square' | 'rounded' | 'circle' | ... // 42 options
type FinderStyle = 'square' | 'rounded' | 'circle' | ... // 40 options
type FinderInnerStyle = 'square' | 'circle' | 'diamond' | ... // 20 options
type FrameStyle = 'rounded-pill-frame' | 'badge-circle-frame' | ... // 22 options
type StyleTemplate = 'minimal' | 'ocean' | 'sunset' | ... // 30+ options
type GradientType = 'linear' | 'radial'
type LogoBgShape = 'rounded' | 'circle' | 'square' | 'hexagon' | 'diamond' | 'shield'
type BackgroundPattern = 'none' | 'dots' | 'lines' | 'grid' | ... // 10 options
type EnvironmentMode = 'normal' | 'sunlight' | 'dark-room'
type ColorProfile = 'rgb' | 'cmyk'
type CustomizeTab = 'dots' | 'finder' | 'colors' | 'gradient' | 'logo' | 'frame' |
                    'shadow-fx' | 'glow-fx' | 'templates' | 'scan-assure' |
                    'animate' | 'print-pro' | 'export-pro' | 'shortcuts'  // 14 tabs
```

### 2.2 State Fields (grouped by function)

#### Navigation & Selection
| Field | Type | Default | Purpose |
|-------|------|---------|---------|
| `step` | AppStep | 'choose-type' | Current step in 3-step flow |
| `selectedCategoryId` | number\|null | null | Active category |
| `selectedTypeId` | number\|null | null | Selected QR type |
| `searchQuery` | string | '' | Type search filter |
| `customizeTab` | CustomizeTab | 'dots' | Active customization tab |

#### Form & Content
| Field | Type | Default | Purpose |
|-------|------|---------|---------|
| `formData` | Record\<string,string\> | {} | Dynamic form values |
| `encodedContent` | string | '' | Final encoded QR string |

#### QR Generation Results
| Field | Type | Default | Purpose |
|-------|------|---------|---------|
| `qrDataUrl` | string\|null | null | Generated QR as data URL |
| `qrSvgString` | string\|null | null | Generated QR as SVG string |
| `qrGenerated` | boolean | false | Whether QR was generated |
| `qrGenerating` | boolean | false | Currently generating |
| `qrGenerationTime` | number\|null | null | Generation time in ms |
| `qrVersion` | number\|null | null | QR version number |
| `qrModuleCount` | number\|null | null | Modules per side |
| `qrDataLength` | number\|null | null | Data length in bytes |

#### Download Settings
| Field | Type | Default | Purpose |
|-------|------|---------|---------|
| `downloadFormat` | 'png'\|'svg'\|'pdf'\|'eps'\|'jpg'\|'webp'\|'png-transparent' | 'png' | Export format |
| `downloadSize` | number | 512 | Export pixel size |
| `errorCorrectionLevel` | 'L'\|'M'\|'Q'\|'H' | 'H' | ECC level |
| `qrMargin` | number | 4 | Quiet zone (0-5 modules) |
| `filename` | string | 'qrforge-custom-qr' | Export filename |
| `includeDate` | boolean | false | Append date to filename |

#### Basic Colors
| Field | Type | Default | Purpose |
|-------|------|---------|---------|
| `foregroundColor` | string | '#000000' | QR foreground |
| `backgroundColor` | string | '#ffffff' | QR background |

#### Dot/Module Style (42 options)
| Field | Type | Default | Range | Purpose |
|-------|------|---------|-------|---------|
| `dotStyle` | DotStyle | 'square' | 42 options | Shape of each module |
| `dotSizeRatio` | number | 1.0 | 0.3–1.0 | Module size relative to cell |
| `dotGapSize` | number | 0.08 | 0–0.3 | Gap between modules |
| `dotCornerRadius` | number | 0.3 | 0–0.5 | Corner radius for rounded |

#### Finder/Eye Style (40 options)
| Field | Type | Default | Range | Purpose |
|-------|------|---------|-------|---------|
| `finderStyle` | FinderStyle | 'square' | 40 options | Outer eye shape |
| `finderInnerStyle` | FinderInnerStyle | 'square' | 20 options | Inner eye shape |
| `finderScale` | number | 1.0 | 0.8–1.3 | Eye size multiplier |
| `finderColor` | string\|null | null | — | Override eye color (null=fg) |
| `finderInnerColor` | string\|null | null | — | Override inner eye color |
| `finderCornerRadius` | number | 0.3 | — | Eye corner radius |
| `finderOffset` | number | 0 | — | Inward offset for eyes |

#### Dots Gradient
| Field | Type | Default | Purpose |
|-------|------|---------|---------|
| `fgGradientEnabled` | boolean | false | Enable fg gradient |
| `fgGradientType` | 'linear'\|'radial' | 'linear' | Gradient type |
| `fgGradientStartColor` | string | '#059669' | Start color |
| `fgGradientEndColor` | string | '#10b981' | End color |
| `fgGradientAngle` | number | 135 | Angle (degrees) |
| `fgGradientMidColor` | string\|null | null | Optional mid-stop color |

#### Finder Gradient (same structure as fgGradient*)
- `finderGradientEnabled`, `finderGradientType`, `finderGradientStartColor`, `finderGradientEndColor`, `finderGradientAngle`, `finderGradientMidColor`

#### Background Gradient
- `bgGradientEnabled`, `bgGradientType`, `bgGradientStartColor`, `bgGradientEndColor`

#### Background Pattern
| Field | Type | Default | Purpose |
|-------|------|---------|---------|
| `bgPattern` | BackgroundPattern | 'none' | 10 pattern options |
| `bgPatternColor` | string | '#e5e7eb' | Pattern color |
| `bgPatternOpacity` | number | 0.15 | Pattern opacity (0–0.5) |
| `bgPatternScale` | number | 1.0 | Pattern scale (0.5–2.0) |

#### Logo Overlay
| Field | Type | Default | Range | Purpose |
|-------|------|---------|-------|---------|
| `logoEnabled` | boolean | false | — | Show logo overlay |
| `logoDataUrl` | string\|null | null | — | Uploaded logo image |
| `logoFileName` | string\|null | null | — | Original filename |
| `logoSize` | number | 20 | 5–40 | Logo % of QR area |
| `logoPadding` | number | 6 | 0–20 | Padding around logo |
| `logoBgColor` | string | '#ffffff' | — | Logo background color |
| `logoRounded` | boolean | true | — | Round logo clip |
| `logoBgShape` | LogoBgShape | 'rounded' | 6 options | Background shape |
| `logoBorderEnabled` | boolean | false | — | Show border |
| `logoBorderColor` | string | '#e5e7eb' | — | Border color |
| `logoBorderWidth` | number | 2 | 0–6 | Border width |
| `logoOpacity` | number | 1.0 | 0–1 | Logo opacity |
| `logoShadowEnabled` | boolean | false | — | Drop shadow |
| `logoShadowColor` | string | '#000000' | — | Shadow color |
| `logoShadowBlur` | number | 4 | 0–20 | Shadow blur |
| `logoShadowOffsetX` | number | 2 | -10–10 | Shadow X offset |
| `logoShadowOffsetY` | number | 2 | -10–10 | Shadow Y offset |

#### Frame
| Field | Type | Default | Purpose |
|-------|------|---------|---------|
| `frameEnabled` | boolean | false | Show frame |
| `frameStyle` | FrameStyle | 'rounded-pill-frame' | 22 frame styles |
| `frameColor` | string | '#1f2937' | Frame color |
| `frameTextColor` | string | '#ffffff' | CTA text color |
| `frameText` | string | 'SCAN ME' | CTA text |
| `framePadding` | number | 16 | Frame padding |
| `frameBorderWidth` | number | 3 | Frame border width |
| `frameCornerRadius` | number | 12 | Frame corner radius |

#### Shadow Effect
| Field | Type | Default | Purpose |
|-------|------|---------|---------|
| `shadowEnabled` | boolean | false | Drop shadow |
| `shadowColor` | string | 'rgba(0,0,0,0.25)' | Shadow color |
| `shadowBlur` | number | 10 | Blur radius |
| `shadowOffsetX` | number | 4 | X offset |
| `shadowOffsetY` | number | 4 | Y offset |

#### Glow Effect
| Field | Type | Default | Purpose |
|-------|------|---------|---------|
| `glowEnabled` | boolean | false | Glow effect |
| `glowColor` | string | '#10b981' | Glow color |
| `glowIntensity` | number | 15 | Glow intensity |
| `glowSpread` | number | 4 | Glow spread |

#### Emboss Effect
| Field | Type | Default | Purpose |
|-------|------|---------|---------|
| `embossEnabled` | boolean | false | Emboss effect |
| `embossDepth` | number | 2 | Emboss depth |

#### Noise Effect
| Field | Type | Default | Purpose |
|-------|------|---------|---------|
| `noiseEnabled` | boolean | false | Noise effect |
| `noiseIntensity` | number | 0.05 | Noise intensity |

#### Advanced Export
| Field | Type | Default | Purpose |
|-------|------|---------|---------|
| `exportScale` | number | 4 | Scale 1x–10x |
| `exportDPI` | number | 300 | DPI (72/150/300/600) |
| `exportTransparentBg` | boolean | false | Transparent background |
| `exportAntiAlias` | boolean | true | Anti-aliasing |

#### Print Specifications
| Field | Type | Default | Purpose |
|-------|------|---------|---------|
| `printBleedEnabled` | boolean | false | Bleed area |
| `printBleedSize` | number | 3 | Bleed size (mm) |
| `printCropMarks` | boolean | false | Crop marks |
| `printSafeZone` | boolean | false | Safe zone indicator |
| `printColorProfile` | 'rgb'\|'cmyk' | 'rgb' | Color profile |
| `printCmykWarning` | boolean | false | Neon color warning |
| `printWhiteInkOpacity` | number | 0 | White ink (transparent stickers) |
| `printEmbossPreview` | boolean | false | Emboss preview |

#### Animation
| Field | Type | Default | Purpose |
|-------|------|---------|---------|
| `animateEnabled` | boolean | false | Animation export |
| `animateGradientRotation` | boolean | false | Rotate gradient |
| `animateGlowPulse` | boolean | false | Pulse glow |
| `animateLogoBounce` | boolean | false | Bounce logo |
| `animateSpeed` | number | 3 | Speed (1–5) |
| `animateFrames` | number | 30 | Frame count (10–60) |
| `animateGenerating` | boolean | false | Generating GIF |

#### Scannability
| Field | Type | Default | Purpose |
|-------|------|---------|---------|
| `scannabilityScore` | number | 100 | 0–100 score |
| `scannabilityResult` | ScannabilityResult\|null | null | Full result with warnings |
| `environmentMode` | EnvironmentMode | 'normal' | Light simulation mode |

#### System
| Field | Type | Default | Purpose |
|-------|------|---------|---------|
| `showSizeEditor` | boolean | false | Size editor open |
| `activeTemplate` | StyleTemplate\|null | null | Applied template |
| `previewZoom` | number | 1.0 | Preview zoom level |
| `isSliderDragging` | boolean | false | Slider drag guard |
| `shortcutsEnabled` | boolean | true | Keyboard shortcuts |
| `extractedColors` | string[] | [] | Smart palette colors |
| `copiedStyle` | Record\|null | null | Copy/paste style buffer |

### 2.3 Undo/Redo System

**Tracked keys (46 fields):** All visual customization fields are tracked. System fields (step, formData, etc.) are NOT tracked.

```
MAX_UNDO_HISTORY = 30
Slider drag guard: pushUndo() is NO-OP while isSliderDragging=true
```

**Flow:**
1. Before any visual change → call `pushUndo()` (saves snapshot of 46 tracked fields)
2. `undo()` → pops from undoStack, pushes current to redoStack, applies snapshot
3. `redo()` → pops from redoStack, pushes current to undoStack, applies snapshot
4. `canUndo()` / `canRedo()` → check stack lengths

### 2.4 Smart Palette from Logo

```
applySmartPalette(colors: string[]):
  - colors[0] → foregroundColor + fgGradientStartColor
  - colors[1] → backgroundColor
  - colors[2] → fgGradientEndColor + finderGradientEndColor
  - Enables fgGradient + finderGradient if 3+ colors
```

### 2.5 Copy/Paste Style

```
copyStyle() → saves all 46 tracked fields to copiedStyle
pasteStyle() → pushes current to undo, applies copiedStyle fields
```

---

## 3. RENDERING ENGINE — `qr-custom-renderer.ts`

### 3.1 Key Exports

| Export | Signature | Purpose |
|--------|-----------|---------|
| `CustomQROptions` | Interface | All rendering options (mirrors store fields) |
| `CustomQRResult` | Interface | `{ success, dataUrl?, error? }` |
| `generateCustomQR` | `(options) → Promise<CustomQRResult>` | Main generation function |
| `generateCustomQROnCanvas` | `(options) → Promise<HTMLCanvasElement>` | Returns raw canvas |
| `generateCustomSVG` | `(options) → string` | Returns SVG string |
| `generateFramedQR` | `(canvas, template, colors...) → Promise<string>` | SVG frame injection |
| `rasterizeSvgToCanvas` | `(svg, pixelSize) → Promise<HTMLCanvasElement>` | SVG→Canvas |
| `downloadCustomPNG` | `(options) → Promise<void>` | Trigger browser download |
| `copyCustomToClipboard` | `(options) → Promise<boolean>` | Copy to clipboard |
| `applyStyleTemplate` | `(template) → Partial<CustomQROptions>` | Template→options map |
| `isSvgTemplateFrame` | `(frameStyle) → boolean` | Check if frame uses SVG template |
| `generateAnimatedGIF` | `(options) → Promise<Blob>` | Animated GIF export |
| `generatePrintReadyPNG` | `(options) → Promise<Blob>` | Print-ready with bleed/marks |
| `extractColorsFromImage` | `(dataUrl) → Promise<string[]>` | Smart palette extraction |
| `compressStateToURL` | `(state) → string` | LZ-String compress |
| `decompressStateFromURL` | `(compressed) → Record` | LZ-String decompress |

### 3.2 Generation Pipeline

```
generateCustomQR(options)
  │
  ├── 1. QRCode.toCanvas() → raw QR canvas (using 'qrcode' library)
  │     - Generates base QR with error correction
  │     - Returns module data (which cells are dark/light)
  │
  ├── 2. Create output canvas (options.size × options.size)
  │     - Fill background (solid or gradient)
  │     - Apply background pattern if enabled
  │
  ├── 3. Draw each module with custom dot style
  │     - Skip finder pattern areas
  │     - Apply gradient fill if enabled
  │     - 42 dot style rendering functions
  │
  ├── 4. Draw finder patterns with custom style
  │     - 40 finder style rendering functions
  │     - Apply finder gradient if enabled
  │     - Apply finder offset if enabled
  │
  ├── 5. Apply logo overlay (if enabled)
  │     - Draw logo background shape
  │     - Clip and draw logo image
  │     - Apply border, shadow, opacity
  │
  ├── 6. Apply shadow/glow effects (post-processing)
  │     - Shadow: Canvas filter or manual compositing
  │     - Glow: Canvas shadow with color
  │     - Emboss: Convolution kernel
  │     - Noise: Random pixel manipulation
  │
  ├── 7. If frame enabled AND isSvgTemplateFrame:
  │     → generateFramedQR() injects QR into SVG template
  │     → rasterizeSvgToCanvas() converts back to canvas
  │
  └── 8. Return { success: true, dataUrl: canvas.toDataURL() }
```

### 3.3 Dot Style Rendering (42 styles)

Each dot style is a function that draws one module on the canvas:

```typescript
// Example: 'circle' style
ctx.beginPath();
ctx.arc(cx, cy, halfSize * dotSizeRatio, 0, Math.PI * 2);
ctx.fill();

// Example: 'star' style — 5-pointed star path
// Example: 'heart' style — bezier curves
// Example: 'rounded-extra' — larger corner radius
// Example: 'dots-grid' — 2×2 grid of tiny circles
```

**Gap rendering:** `dotGapSize` shrinks each module by that fraction, creating visible gaps.

### 3.4 Finder Pattern Rendering (40 styles)

Finder patterns are drawn as 3 concentric shapes (outer ring, gap, inner dot):

```
Finder = [Outer Shape] → [Hollow Center] → [Inner Shape]

Examples:
- 'square': 3 nested squares
- 'circle': 3 nested circles  
- 'leaf': 3 rounded-leaf shapes
- 'square-circle': square outer + circle inner
- 'dots-ring': ring of small dots
```

### 3.5 Frame Template System

**21 SVG templates** defined in `qr-frame-templates.ts`:

```typescript
interface QRFrameTemplate {
  id: string;                    // e.g., 'rounded-pill-frame'
  name: string;                  // e.g., 'Rounded Pill'
  svgTemplate: string;           // Raw SVG with CSS classes
  qrViewBox: { x, y, w, h };    // Where QR image is placed
  textViewBox: { x, y, w, h };  // Where CTA text is placed
}
```

**SVG template injection flow:**
1. Canvas generates QR code → base64 PNG
2. SVG template loaded → CSS classes replaced with user colors
3. `<!-- QR_PLACEHOLDER -->` → `<image href="data:image/png;base64,...">`
4. `<!-- TEXT_PLACEHOLDER -->` → `<text>SCAN ME</text>`
5. Final SVG rasterized back to canvas for download

### 3.6 Style Templates (30+ presets)

```typescript
applyStyleTemplate('ocean') → {
  dotStyle: 'circle',
  foregroundColor: '#0369a1',
  backgroundColor: '#f0f9ff',
  finderStyle: 'rounded',
  fgGradientEnabled: true,
  fgGradientStartColor: '#0284c7',
  fgGradientEndColor: '#06b6d4',
  // ... more overrides
}
```

---

## 4. COMPONENTS

### 4.1 CustomizeQRApp.tsx — Main Shell

**Responsibilities:**
- Renders the 3-step flow with `AnimatePresence` transitions
- Manages QR regeneration on option changes (debounced)
- Handles global keyboard shortcuts (Ctrl+S, Ctrl+C, Ctrl+Z, Ctrl+Y)
- Error boundary wrapper

**Step rendering:**
| Step | Desktop Layout | Mobile Layout |
|------|---------------|---------------|
| `choose-type` | CategoryGrid (left) + TypeList (right) | Full-screen CategoryGrid → TypeList |
| `enter-data` | DynamicForm (left) + QRPreview full (right) | DynamicForm + Compact preview strip |
| `download` | CustomizeDownloadPage (full screen) | CustomizeDownloadPage (full screen) |

**QR regeneration hook:**
```typescript
useEffect(() => {
  if (step === 'download') return; // Don't auto-regenerate on download step
  const timer = setTimeout(() => {
    generateCustomQR(buildOptions()).then(result => {
      if (result.success) setQRResult({ dataUrl: result.dataUrl, ... });
    });
  }, 150); // 150ms debounce
  return () => clearTimeout(timer);
}, [encodedContent, foregroundColor, backgroundColor, dotStyle, ...]); // all visual options
```

**Keyboard shortcuts:**
| Shortcut | Action |
|----------|--------|
| Ctrl+S | Download |
| Ctrl+C | Copy to clipboard |
| Ctrl+Z | Undo |
| Ctrl+Y | Redo |

### 4.2 CustomizeCategoryGrid.tsx — Category Selection

**Features:**
- Grid of category cards with icons and type counts
- Search bar with real-time filtering
- Popular types row (horizontal scroll)
- Framer Motion staggered animation
- Uses `CATEGORIES` and `searchTypes()` from `qr-types.ts`

**Props:** None (reads from store directly)

### 4.3 CustomizeTypeList.tsx — Types Within Category

**Features:**
- List of QR type cards for selected category
- Search within category
- Back button to category grid
- Each card shows: icon, name, description, popular badge

**Props:** None (reads from store directly)

### 4.4 CustomizeDynamicForm.tsx — Data Entry Form

**Features:**
- Dynamic fields based on `selectedTypeId` → `FormConfig` from `qr-types.ts`
- Field types: text, email, url, textarea, tel, select, checkbox, color
- Real-time QR generation on field changes (debounced 300ms)
- Validation per field type
- Collapsible optional sections
- "Customize QR Code" button → sets step to 'download'

**Form encoding logic:**
Each QR type has an `encode` function that converts `formData` → `encodedContent` string:
```
URL type: formData.url → "https://example.com"
WiFi type: formData.ssid + formData.password + formData.encryption → "WIFI:T:WPA;S:MyWiFi;P:password;;"
vCard type: formData.firstName + formData.lastName + ... → "BEGIN:VCARD\nVERSION:3.0\n..."
```

### 4.5 CustomizeQRPreview.tsx — QR Preview (3 Modes)

| Mode | Prop | Where Used | Layout |
|------|------|-----------|--------|
| **Showcase** | `showcase` | Download page left panel | Full gradient bg, badges, size box, drag resize |
| **Compact** | `compact` | Enter-data mobile strip | Small QR + info panel |
| **Full** | (default) | Enter-data desktop sidebar | Card layout with stats |

**Showcase mode features:**
- Indigo gradient background
- Top badges: LIVE, VALID, Scannability%
- Size visualization box (logarithmic scaling from `qr-visual-utils.ts`)
- Drag-to-resize handles (8 positions: 4 corners + 4 edges)
- Zoom controls (+/-)
- Size info strip: px, mm, print category, scan distance

**Scannability check:**
```typescript
useEffect(() => {
  // Decode QR image with jsQR library
  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const code = jsQR(imageData.data, imageData.width, imageData.height);
  
  if (code) {
    setScannabilityScore(100);
    setScannabilityResult({ score: 100, scannable: true, warnings: [], decodedContent: code.data });
  } else {
    // Estimate score based on: logo size, contrast, dot style, ECC level
    const estimated = estimateScannability({ ... });
    setScannabilityScore(estimated.score);
    setScannabilityResult({ ...estimated, scannable: false });
  }
}, [qrDataUrl, qrGenerated, logoEnabled, ...]);
```

### 4.6 CustomizeDownloadPanel.tsx — 14-Tab Customization Panel

**Tab Configuration:**
```
| # | Key | Label | Icon | Content |
|---|-----|-------|------|---------|
| 1 | dots | Dots | Grid3X3 | 42 dot styles + size/gap/radius sliders |
| 2 | finder | Eyes | Eye | 40 finder styles + 20 inner styles + scale/offset |
| 3 | colors | Colors | Droplets | FG/BG pickers + 16 palette presets |
| 4 | gradient | Gradient | Layers | FG/Finder/BG gradients (type, colors, angle) |
| 5 | logo | Logo | ImagePlus | Upload, size, padding, shape, border, shadow |
| 6 | frame | Frame | Frame | 22 frame styles + color, text, padding |
| 7 | shadow-fx | Shadow | Sun | Drop shadow (color, blur, offset) |
| 8 | glow-fx | Glow | Sparkles | Glow (color, intensity, spread) |
| 9 | templates | Templates | Crown | 30+ one-click style templates |
| 10 | scan-assure | Scan | ScanLine | Scannability score + warnings |
| 11 | animate | Animate | Zap | GIF animation (gradient rotation, glow pulse, logo bounce) |
| 12 | print-pro | Print | Printer | Bleed, crop marks, safe zone, CMYK, white ink |
| 13 | export-pro | Export | FileOutput | Scale 1x-10x, DPI, transparent BG, anti-alias |
| 14 | shortcuts | Keys | Monitor | Keyboard shortcut reference |
```

**Keyboard shortcuts within panel:**
| Key | Action |
|-----|--------|
| 1–9 | Switch to tab 1–9 |
| E | Download/Export |
| S | Save to history |
| Ctrl+C | Copy style |
| Ctrl+V | Paste style |

**Header:** Back button + "Customize & Download" title

### 4.7 CustomizeDownloadPopup.tsx — Download Page

**Layout (Desktop):**
```
┌──────────────────────┬──────────────────────────┐
│  QR Showcase (45%)   │  Right Panel (55%)        │
│  ┌────────────────┐  │  ┌──────────────────────┐ │
│  │ [Back]          │  │  │ [Customize] [Download]│ │
│  │                 │  │  │                      │ │
│  │   QR Preview    │  │  │  Tab Content:        │ │
│  │   (showcase)    │  │  │  - Customize panel   │ │
│  │                 │  │  │  OR                  │ │
│  │                 │  │  │  - Download form     │ │
│  │ 🛡️ privacy line │  │  │                      │ │
│  └────────────────┘  │  └──────────────────────┘ │
└──────────────────────┴──────────────────────────┘
```

**Layout (Mobile):**
```
┌──────────────────────────┐
│  QR Showcase (35vh)      │
│  ┌────────────────────┐  │
│  │ [Back]   QR Preview│  │
│  └────────────────────┘  │
├──────────────────────────┤
│  Rounded top overlay     │
│  [Customize] [Download]  │
│  Tab Content (scrollable)│
│  🛡️ privacy line         │
└──────────────────────────┘
```

**Default mode:** `'customize'` (shows CustomizeDownloadPanel first)

**Download tab content (`DownloadPageContent`):**
- QR Ready header with type/ECC/size info
- Size selector (S/M/L/XL/4K + custom editor)
- Quality selector (L/M/Q/H)
- Quiet Zone selector (0–5)
- Format selector (PNG/JPG/WebP/Trans./SVG/PDF/EPS)
- Filename input + date checkbox
- Download button with progress bar
- Quick actions: Copy, Share, WhatsApp, Print, Save, Copy Mode
- Technical details (collapsible)

### 4.8 PrintSizeSelector.tsx — Interactive Size Editor

**Features:**
- Quick presets: S(256), M(512), L(1024), XL(2048), 4K(4096)
- Print presets: Business Card(25mm), Badge(35mm), Sticker(51mm), ..., Banner(600mm)
- Custom mm input with +/- buttons
- Auto ECC recommendation based on size
- Uses `pxToMm()`, `mmToPx()`, `recommendECC()` from `qr-visual-utils.ts`

---

## 5. UTILITY LIBRARIES

### 5.1 qr-visual-utils.ts — Visual Scaling Math

**Key concept:** Download size (px) → visual box percentage using **logarithmic scaling** so small print sizes show clear visual differences.

```
Anchor points:
  64px  → 18%    256px → 25%    512px → 35%
  1024px → 48%   1536px → 60%   2048px → 74%   3840px → 92%
```

| Function | Purpose |
|----------|---------|
| `downloadSizeToVisualPercent(px)` | px → CSS width % |
| `pxToMm(px)` | Pixels → millimeters (at 300 DPI) |
| `mmToPx(mm)` | Millimeters → pixels |
| `mmToBoxPercent(mm)` | mm → box % (log scale, desktop: 25–92%) |
| `mmToBoxPercentMobile(mm)` | mm → box % (mobile: 40–85%) |
| `boxPercentToMm(percent)` | Inverse of mmToBoxPercent |
| `calculateScanDistance(px)` | Estimated scan distance |
| `recommendECC(px)` | Recommended ECC level based on size |
| `getPrintSizeCategory(mm)` | Category label (Mini/Small/Medium/...) |
| `getSizeLabel(px)` | Size label (S/M/L/XL/2K/4K) |

### 5.2 qr-validation.ts — Content Validation

```typescript
validateQRContent(content, dataUrl, generated, eccLevel):
  → 'valid' | 'near-capacity' | 'invalid'

  QR_CAPACITY_LIMITS = { L: 2953, M: 2331, Q: 1663, H: 1273 }
  near-capacity = dataBytes > 70% of limit
```

### 5.3 qr-frame-templates.ts — SVG Frame Templates

21 templates, each with:
- Raw SVG string with CSS classes (`.frame-color`, `.background-color`, `.text-color`)
- `<!-- QR_PLACEHOLDER -->` marker for QR injection
- `<!-- TEXT_PLACEHOLDER -->` marker for CTA text
- ViewBox coordinates for QR placement and text placement

---

## 6. DATA FLOW

### 6.1 QR Generation Flow

```
User changes option (e.g., dotStyle)
  → Store setter: setDotStyle('circle')
  → Component re-renders
  → CustomizeQRApp useEffect fires (debounced 150ms)
  → buildCustomOptions() collects ALL store fields into CustomQROptions
  → generateCustomQR(options) called
  → Canvas renders QR with all customizations
  → setQRResult({ dataUrl, svgString, ... })
  → CustomizeQRPreview receives new qrDataUrl
  → Preview updates
  → jsQR scannability check runs
  → setScannabilityScore / setScannabilityResult updated
```

### 6.2 Download Flow

```
User clicks Download button
  → handleDownload() in CustomizeDownloadPopup
  → buildCustomOptions() from store
  → If framed + SVG template:
      → generateCustomQROnCanvas(options) → canvas
      → generateFramedQR(canvas, template, colors) → SVG string
      → rasterizeSvgToCanvas(svg, size*2) → final canvas
      → canvas.toBlob() → browser download
  → Else:
      → downloadCustomPNG(options) → browser download
```

### 6.3 Undo/Redo Flow

```
User changes dotStyle:
  1. pushUndo() — saves snapshot of 46 tracked fields
  2. setDotStyle('circle') — applies change
  3. QR regenerates after debounce

User presses Ctrl+Z:
  1. undo() — pops last snapshot, applies it, pushes current to redo
  2. QR regenerates with restored settings

Slider drag:
  1. setIsSliderDragging(true) — on pointerdown
  2. pushUndo() is SKIPPED while dragging
  3. On pointerup: setIsSliderDragging(false) + pushUndo()
```

---

## 7. RESPONSIVE DESIGN

| Breakpoint | Behavior |
|-----------|----------|
| Mobile (`<lg`) | Single column, compact preview strip, swipeable tabs |
| Desktop (`≥lg`) | Two-panel layout (preview + controls), full sidebar preview |

**Mobile-specific adaptations:**
- Category grid: full screen with search
- Type list: full screen with back button
- Data entry: form with bottom compact preview (max-h-220px)
- Download: showcase at 35vh, rounded overlay, scrollable content
- Drag handles: larger (14px vs 10px) for touch
- Box percent range: 40–85% (vs 25–92% desktop) for visibility

---

## 8. KEY DEPENDENCIES

| Package | Purpose |
|---------|---------|
| `zustand` | State management (single store pattern) |
| `framer-motion` | Page transitions, micro-interactions |
| `qrcode` | Base QR code generation |
| `jsqr` | QR code decoding (scannability check) |
| `jszip` | Bulk download packaging |
| `jspdf` | PDF export |
| `sharp` | Server-side image processing |
| `lz-string` | URL state compression |
| `lucide-react` | Icon library |
| `sonner` | Toast notifications |
| `@radix-ui/*` | shadcn/ui primitives |
| `next-themes` | Dark/light mode |

---

## 9. ENTRY POINT

```
src/app/page.tsx
  → AppPage component
    → ThemeProvider + AppHeader + ToolContentRouter
      → mode === 'customize' → <CustomizeQRApp />
```

The `useModeStore` (separate from `useCustomizeStore`) controls which tool is visible. When mode is `'customize'`, the `CustomizeQRApp` renders in a fixed-height flex container.
