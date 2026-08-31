# QRForge PRO — Customize QR: Complete A-to-Z Architecture

> **Last Updated:** July 2025  
> **Scope:** Everything that makes up the "Customize QR" tool — every file, every type, every component, every renderer, every data flow. Nothing omitted.

---

## Table of Contents

1. [System Overview](#1-system-overview)
2. [Entry Point & Routing](#2-entry-point--routing)
3. [State Management — customize-store.ts](#3-state-management--customize-storets)
4. [Type System — 42 DotStyles, 40 FinderStyles, 20 InnerStyles](#4-type-system)
5. [Custom Renderer — qr-custom-renderer.ts](#5-custom-renderer--qr-custom-rendererts)
6. [SVG Frame Template System — qr-frame-templates.ts](#6-svg-frame-template-system)
7. [Frame Geometry — frame-geometry.ts](#7-frame-geometry--frame-geometryts)
8. [Visual Scaling Utilities — qr-visual-utils.ts](#8-visual-scaling-utilities--qr-visual-utilsts)
9. [QR Validation — qr-validation.ts](#9-qr-validation--qr-validationts)
10. [QR Type System — qr-types.ts + qr-categories.ts](#10-qr-type-system)
11. [Component Architecture — All 7 Customize Components](#11-component-architecture)
12. [CustomizeQRApp.tsx — The Orchestrator](#12-customizeqrapptsx--the-orchestrator)
13. [CustomizeCategoryGrid.tsx](#13-customizecategorygridtsx)
14. [CustomizeTypeList.tsx](#14-customizetypelisttsx)
15. [CustomizeDynamicForm.tsx](#15-customizedynamicformtsx)
16. [CustomizeQRPreview.tsx](#16-customizeqrpreviewtsx)
17. [CustomizeDownloadPanel.tsx](#17-customizedownloadpaneltsx)
18. [Live QR Regeneration Hook](#18-live-qr-regeneration-hook)
19. [Session Persistence](#19-session-persistence)
20. [Keyboard Shortcuts](#20-keyboard-shortcuts)
21. [Undo/Redo System](#21-undoredo-system)
22. [Smart Palette from Logo](#22-smart-palette-from-logo)
23. [Copy/Paste Style](#23-copypaste-style)
24. [Scannability Score System](#24-scannability-score-system)
25. [Environment Simulator](#25-environment-simulator)
26. [Animated GIF Export](#26-animated-gif-export)
27. [Print Specifications](#27-print-specifications)
28. [Advanced Export Settings](#28-advanced-export-settings)
29. [Style Templates (30 Presets)](#29-style-templates-30-presets)
30. [Data Flow — End to End](#30-data-flow--end-to-end)
31. [File Dependency Graph](#31-file-dependency-graph)
32. [Complete Type Reference](#32-complete-type-reference)
33. [Complete State Field Reference](#33-complete-state-field-reference)
34. [CSS Classes & Animations](#34-css-classes--animations)
35. [Performance Optimizations](#35-performance-optimizations)

---

## 1. System Overview

The **Customize QR** tool is one of 7 tools in QRForge PRO. It is a **fully self-contained, 100% client-side** QR code customization system with:

- **1,469 QR code types** across 39 categories
- **42 dot/module styles** (square, rounded, circle, diamond, star, heart, etc.)
- **40 finder/eye styles** (square, rounded, circle, bullseye, target, etc.)
- **20 finder inner eye styles**
- **21 premium SVG frame styles** with CTA text
- **30 style templates** (classic, neon, cyberpunk, luxury-gold, etc.)
- **3 independent gradient systems** (dots, eyes, background) × 5 gradient types each
- **10 background patterns** (dots, lines, grid, noise, etc.)
- **Advanced logo** with 6 bg shapes, borders, shadows, opacity
- **Shadow + Glow + Emboss + Noise** effects
- **Undo/Redo** with 30-step history
- **Real-time scannability score** using jsQR
- **Environment simulator** (Normal/Sunlight/Dark Room)
- **Print-ready export** with bleed, crop marks, CMYK warnings
- **Animated GIF** export with gradient rotation, glow pulse, logo bounce
- **Smart palette** extraction from uploaded logos
- **Copy/Paste style** between QR codes
- **Keyboard shortcuts** (Ctrl+Enter, Ctrl+S, Ctrl+C, Escape, /)
- **Session persistence** via sessionStorage
- **Live QR regeneration** on any visual change (debounced 150ms)

**Architecture Principle:** The Customize mode is **completely independent** from the Single QR mode. They share no store state. The only shared libraries are `qr-types.ts`, `qr-categories.ts`, `qr-generator.ts` (for basic downloads), and `qr-visual-utils.ts`.

---

## 2. Entry Point & Routing

### page.tsx (Root)
```
src/app/page.tsx → ToolContentRouter → mode === 'customize' → <CustomizeQRApp />
```

The mode is controlled by `useModeStore` (`src/lib/mode-store.ts`):
```typescript
export type AppMode = 'home' | 'single' | 'bulk' | 'customize' | 'scanner' | 'renamer' | 'decoder' | 'converter' | 'protect';
```

When the user clicks "Customize" in the header nav, `useModeStore.setMode('customize')` is called, and `ToolContentRouter` renders `<CustomizeQRApp />` inside a full-height flex container:

```tsx
// page.tsx — ToolContentRouter
{mode === 'customize' && <CustomizeQRApp />}
```

The Customize mode uses a **fixed-height layout** (not scrollable), unlike Home/Scanner/Bulk which are scrollable.

---

## 3. State Management — customize-store.ts

**File:** `src/lib/customize-store.ts` (~979 lines)

**State Manager:** Zustand `create<CustomizeState>()`

**Key Design Decisions:**
- Completely separate from `qr-store.ts` (Single QR mode)
- Default `errorCorrectionLevel` is `'H'` (High) vs `'M'` for Single QR
- Default `downloadSize` is `512` (same as Single QR)
- Default `downloadFormat` is `'png'`
- Has `qrMargin` (0-5 modules) instead of fixed margin
- Includes all premium customization fields

### State Sections

| Section | Fields | Purpose |
|---------|--------|---------|
| **Flow Control** | `step`, `selectedCategoryId`, `selectedTypeId` | 3-step wizard: choose-type → enter-data → download |
| **Form Data** | `formData`, `encodedContent` | User input + encoded QR string |
| **QR Result** | `qrDataUrl`, `qrSvgString`, `qrGenerated`, `qrGenerating`, etc. | Generated QR output |
| **Download Settings** | `downloadFormat`, `downloadSize`, `errorCorrectionLevel`, `qrMargin`, `filename`, `includeDate` | Export configuration |
| **Colors** | `foregroundColor`, `backgroundColor` | Base foreground/background |
| **Dot Style** | `dotStyle`, `dotSizeRatio`, `dotGapSize`, `dotCornerRadius` | 42 dot patterns + sizing |
| **Finder Style** | `finderStyle`, `finderInnerStyle`, `finderScale`, `finderColor`, `finderInnerColor`, `finderCornerRadius`, `finderOffset` | 40 eye patterns + colors + offset |
| **FG Gradient** | `fgGradientEnabled`, `fgGradientType`, `fgGradientStartColor`, `fgGradientEndColor`, `fgGradientAngle`, `fgGradientMidColor` | Dots gradient |
| **Finder Gradient** | `finderGradientEnabled`, `finderGradientType`, `finderGradientStartColor`, `finderGradientEndColor`, `finderGradientAngle`, `finderGradientMidColor` | Eyes gradient |
| **BG Gradient** | `bgGradientEnabled`, `bgGradientType`, `bgGradientStartColor`, `bgGradientEndColor` | Background gradient |
| **BG Pattern** | `bgPattern`, `bgPatternColor`, `bgPatternOpacity`, `bgPatternScale` | 10 background patterns |
| **Logo** | `logoEnabled`, `logoFileName`, `logoDataUrl`, `logoSize`, `logoPadding`, `logoBgColor`, `logoRounded`, `logoBgShape`, `logoBorderEnabled`, `logoBorderColor`, `logoBorderWidth`, `logoOpacity` | Logo overlay |
| **Logo Shadow** | `logoShadowEnabled`, `logoShadowColor`, `logoShadowBlur`, `logoShadowOffsetX`, `logoShadowOffsetY` | Logo shadow effect |
| **Frame** | `frameEnabled`, `frameStyle`, `frameColor`, `frameTextColor`, `frameText`, `framePadding`, `frameBorderWidth`, `frameCornerRadius` | 21 SVG frame styles |
| **Shadow FX** | `shadowEnabled`, `shadowColor`, `shadowBlur`, `shadowOffsetX`, `shadowOffsetY` | Drop shadow |
| **Glow FX** | `glowEnabled`, `glowColor`, `glowIntensity`, `glowSpread` | Neon glow |
| **Emboss FX** | `embossEnabled`, `embossDepth` | Emboss/3D effect |
| **Noise FX** | `noiseEnabled`, `noiseIntensity` | Texture noise |
| **Template** | `activeTemplate` | 30 style presets |
| **Tab** | `customizeTab` | Active customization tab |
| **Scannability** | `scannabilityScore`, `scannabilityResult` | Real-time scan score |
| **Environment** | `environmentMode` | Normal/Sunlight/Dark Room |
| **Export** | `exportScale`, `exportDPI`, `exportTransparentBg`, `exportAntiAlias` | Advanced export |
| **Print** | `printBleedEnabled`, `printBleedSize`, `printCropMarks`, `printSafeZone`, `printColorProfile`, `printCmykWarning`, `printWhiteInkOpacity`, `printEmbossPreview` | Print specs |
| **Animate** | `animateEnabled`, `animateGradientRotation`, `animateGlowPulse`, `animateLogoBounce`, `animateSpeed`, `animateFrames`, `animateGenerating` | Animated GIF |
| **Undo/Redo** | `undoStack`, `redoStack` | 30-step history |
| **Smart Palette** | `extractedColors` | Colors extracted from logo |
| **Copy/Paste** | `copiedStyle` | Style clipboard |
| **Misc** | `shortcutsEnabled`, `previewZoom`, `showSizeEditor`, `searchQuery` | UI state |

---

## 4. Type System

### DotStyle — 42 Options
```
// Classic (22)
'square' | 'rounded' | 'circle' | 'diamond' | 'dot'
| 'star' | 'cross' | 'heart' | 'hexagon' | 'triangle'
| 'leaf' | 'arrow' | 'drop' | 'clover' | 'kite'
| 'octagon' | 'pentagon' | 'flower' | 'gear' | 'crystal'
| 'wave' | 'pixel'

// Extended (20)
| 'rounded-extra' | 'square-outline' | 'circle-outline' | 'diamond-outline'
| 'star-outline' | 'heart-outline' | 'hexagon-outline' | 'star-4'
| 'star-6' | 'star-8' | 'asterisk' | 'spiral'
| 'pin' | 'crescent' | 'capsule' | 'squircle'
| 'teardrop' | 'parallelogram' | 'zigzag' | 'dots-grid'
```

### FinderStyle — 40 Options
```
// Classic (20)
'square' | 'rounded' | 'circle' | 'leaf' | 'dot'
| 'diamond' | 'star' | 'cross' | 'heart' | 'hexagon'
| 'frame-only' | 'bullseye' | 'eye' | 'shield'
| 'corner-cut' | 'inverted' | 'dots-ring' | 'square-ring'
| 'octagon' | 'pentagon'

// Extended (20)
| 'square-circle' | 'circle-square' | 'rounded-circle' | 'rounded-square'
| 'star-star' | 'dots-square' | 'line-frame' | 'bold-frame'
| 'double-ring' | 'crosshair' | 'target' | 'petal'
| 'blob' | 'pixel-frame' | 'neon-frame' | 'dashed-frame'
| 'arrow-finder' | 'minimal-dots' | 'diamond-ring' | 'hexagon-ring'
```

### FinderInnerStyle — 20 Options
```
'square' | 'circle' | 'diamond' | 'rounded' | 'dot'
| 'cross' | 'star' | 'heart' | 'hexagon' | 'triangle'
| 'leaf' | 'star-4' | 'star-6' | 'squircle' | 'capsule'
| 'arrow' | 'shield' | 'octagon' | 'pentagon' | 'crescent'
```

### GradientType — 5 Options
```
'linear' | 'radial' | 'conic' | 'diamond' | 'spiral'
```

### FrameStyle — 21 Options
```
// Modern (7)
'rounded-pill-frame' | 'top-banner-frame' | 'pointed-tooltip-frame'
| 'badge-circle-frame' | 'neon-glow-frame' | 'smartphone-frame'
| 'ticket-stub-frame'

// Themed (8)
'gift-tag-frame' | 'price-tag-frame' | 'certificate-frame'
| 'eco-leaf-frame' | 'medical-cross-frame' | 'shield-trust-frame'
| 'wave-liquid-frame' | 'minimal-dashed-frame'

// Professional (6)
'bottom-frame' | 'bubble-frame' | 'bottom-tooltip-frame'
| 'video-frame' | 'letter-frame' | 'takeaway-frame'
```

### StyleTemplate — 30 Options
```
'classic' | 'modern' | 'elegant' | 'playful' | 'corporate'
| 'neon' | 'retro' | 'minimal' | 'luxury-gold' | 'dark-mode'
| 'pastel-dream' | 'sunset' | 'ocean-deep' | 'forest' | 'candy'
| 'cyberpunk' | 'art-deco' | 'vintage' | 'tech-blue' | 'rose-gold'
| 'matte' | 'glassmorphism' | 'gradient-pop' | 'monochrome' | 'earth-tone'
| 'rainbow' | 'galaxy' | 'marble' | 'wood' | 'watercolor'
```

### LogoBgShape — 6 Options
```
'square' | 'circle' | 'rounded' | 'hexagon' | 'diamond' | 'shield'
```

### BackgroundPattern — 10 Options
```
'none' | 'dots' | 'lines' | 'grid' | 'diagonal'
| 'crosshatch' | 'noise' | 'geometric' | 'wave' | 'radial-burst'
```

### CustomizeTab — 14 Tabs
```
'dots' | 'finder' | 'colors' | 'gradient'
| 'logo' | 'frame' | 'shadow-fx' | 'glow-fx' | 'templates'
| 'scan-assure' | 'animate' | 'print-pro' | 'export-pro' | 'shortcuts'
```

### EnvironmentMode — 3 Options
```
'normal' | 'sunlight' | 'dark-room'
```

### ColorProfile — 2 Options
```
'rgb' | 'cmyk'
```

---

## 5. Custom Renderer — qr-custom-renderer.ts

**File:** `src/lib/qr-custom-renderer.ts` (~5,747 lines)

This is the **heart of the Customize QR system** — a Canvas-based renderer that turns customization options into pixel-perfect QR codes.

### Architecture

```
CustomQROptions → generateCustomQR() → CustomQRResult { dataUrl }
```

### Key Functions

| Function | Purpose |
|----------|---------|
| `generateCustomQR(options)` | Main entry: generates QR matrix, draws to Canvas, applies all customizations |
| `downloadCustomPNG(options)` | Generates + triggers PNG download at full export scale |
| `copyCustomToClipboard(options)` | Generates + copies PNG to clipboard |
| `applyStyleTemplate(template)` | Returns partial store updates for a given template preset |
| `isSvgTemplateFrame(frameStyle)` | Checks if a frame style is an SVG template (vs canvas-drawn) |

### Rendering Pipeline

```
1. QRCode.create(data, ecc)  →  raw QR matrix (boolean[][])
2. Create offscreen Canvas at (size × RENDER_SCALE)
3. Draw background (solid color OR gradient OR pattern)
4. Draw data modules (dots) with dotStyle, fgGradient, colors
5. Draw finder patterns with finderStyle, finderGradient, colors
6. Draw finder inner dots with finderInnerStyle
7. Apply logo overlay (image, bg shape, border, shadow, opacity)
8. Apply shadow effect
9. Apply glow effect
10. Apply emboss effect
11. Apply noise effect
12. Convert canvas → dataURL
13. If SVG frame: skip frame here (handled by preview component)
14. Return CustomQRResult
```

### Render Scale Constants

| Mode | Scale | Use Case |
|------|-------|----------|
| `RENDER_SCALE_EXPORT` | 4x | Full-quality download |
| `RENDER_SCALE_PREVIEW` | 2x | Live preview (faster) |

The `previewMode` flag in `CustomQROptions` switches between these. Live regeneration uses `previewMode: true`.

### SVG Frame Detection

SVG template frames (`rounded-pill-frame`, `badge-circle-frame`, etc.) are **NOT rendered via Canvas**. Instead:
1. The Canvas renderer skips frame drawing when `isSvgTemplateFrame()` returns true
2. The `CustomizeQRPreview` component applies the SVG frame as a CSS overlay during preview
3. On download, the `CustomizeDownloadPanel` handles full SVG→Canvas rasterization

### Dot Style Rendering

Each of the 42 dot styles has a dedicated Canvas drawing function. Complex styles like `star`, `heart`, `gear`, `flower` use bezier curves and polygon math. Outline styles (`square-outline`, `circle-outline`, etc.) use `ctx.stroke()` instead of `ctx.fill()`.

### Gradient System

Three independent gradient systems:

| Gradient | Applies To | Has Mid-Color | Has Angle |
|----------|-----------|---------------|-----------|
| FG Gradient | Data dots | ✅ | ✅ (0-360°) |
| Finder Gradient | Finder/eye patterns | ✅ | ✅ (0-360°) |
| BG Gradient | Background | ❌ | ❌ (linear top-to-bottom) |

Each supports 5 types: `linear`, `radial`, `conic`, `diamond`, `spiral`.

Canvas doesn't natively support `conic` gradients — the renderer simulates them using radial + angle-based interpolation.

### Background Pattern Rendering

10 patterns drawn as overlays on the background:
- `dots`: Grid of small circles
- `lines`: Horizontal lines
- `grid`: Crosshatch grid
- `diagonal`: 45° diagonal lines
- `crosshatch`: Double diagonal
- `noise`: Random pixel noise
- `geometric`: Hexagonal grid
- `wave`: Sine wave lines
- `radial-burst`: Rays from center

All patterns use `bgPatternColor`, `bgPatternOpacity`, and `bgPatternScale`.

---

## 6. SVG Frame Template System

**File:** `src/lib/qr-frame-templates.ts` (~684 lines)

### Interface

```typescript
interface QRFrameTemplate {
  id: string;           // Matches FrameStyle union
  name: string;         // Human-readable
  svgTemplate: string;  // Raw SVG with CSS classes + placeholders
  qrViewBox: { x, y, width, height };  // Where to inject QR image
  textViewBox: { x, y, width, height }; // Where to inject CTA text
}
```

### Template Injection Process

1. Take the SVG template string
2. Replace `.frame-color{fill:#000000;}` → actual `frameColor`
3. Replace `.background-color{fill:#FFFFFF;}` → actual `backgroundColor`
4. Replace `.text-color{fill:#FFFFFF;}` → actual `frameTextColor`
5. Replace `<!-- QR_PLACEHOLDER -->` → `<image href="{qrDataUrl}" x="..." y="..." width="..." height="..." />`
6. Replace `<!-- TEXT_PLACEHOLDER -->` → `<text x="..." y="...">{frameText}</text>`
7. Result: Complete SVG with embedded QR + styled text

### All 21 Templates

| # | ID | Name | Category |
|---|-----|------|----------|
| 1 | `rounded-pill-frame` | Rounded Pill | Modern |
| 2 | `top-banner-frame` | Top Banner | Modern |
| 3 | `pointed-tooltip-frame` | Top Tooltip | Modern |
| 4 | `badge-circle-frame` | Badge Circle | Modern |
| 5 | `neon-glow-frame` | Neon Glow | Modern |
| 6 | `smartphone-frame` | Smartphone | Modern |
| 7 | `ticket-stub-frame` | Ticket Stub | Modern |
| 8 | `gift-tag-frame` | Gift Tag | Themed |
| 9 | `price-tag-frame` | Price Tag | Themed |
| 10 | `certificate-frame` | Certificate | Themed |
| 11 | `eco-leaf-frame` | Eco Leaf | Themed |
| 12 | `medical-cross-frame` | Medical Cross | Themed |
| 13 | `shield-trust-frame` | Shield Trust | Themed |
| 14 | `wave-liquid-frame` | Wave Liquid | Themed |
| 15 | `minimal-dashed-frame` | Minimal Dashed | Themed |
| 16 | `bottom-frame` | Bottom | Professional |
| 17 | `bubble-frame` | Bubble | Professional |
| 18 | `bottom-tooltip-frame` | Bottom Tooltip | Professional |
| 19 | `video-frame` | Video | Professional |
| 20 | `letter-frame` | Letter | Professional |
| 21 | `takeaway-frame` | Takeaway | Professional |

---

## 7. Frame Geometry — frame-geometry.ts

**File:** `src/lib/frame-geometry.ts` (~537 lines)

Provides `FrameGeometry` interface and reference data for **canvas-drawn frames** (non-SVG templates).

```typescript
interface FrameGeometry {
  id: string;              // FrameStyle identifier
  name: string;
  padLeft: number;         // Extra padding ratio LEFT of QR
  padRight: number;        // Extra padding ratio RIGHT
  padTop: number;          // Extra padding ratio ABOVE
  padBottom: number;       // Extra padding ratio BELOW
  svgViewBoxW: number;     // SVG viewBox width
  svgViewBoxH: number;     // SVG viewBox height
  outerCornerRadius: number;
  innerCornerRadius: number;
  whiteRectX: number;
  whiteRectY: number;
  whiteRectW: number;
  whiteRectH: number;
  textAreaY: number;
  textAreaHeight: number;
  textAreaPaddingX: number;
  fontSize: number;
  // ... more fields
}
```

Used by the Canvas renderer to compute layout dimensions for frames that are drawn directly on Canvas (not SVG templates).

---

## 8. Visual Scaling Utilities — qr-visual-utils.ts

**File:** `src/lib/qr-visual-utils.ts` (~241 lines)

Shared by both Single QR and Customize QR previews. Provides **piecewise-linear interpolation** so that the visual size of the QR preview on screen accurately represents the actual download pixel size.

### Key Functions

| Function | Purpose |
|----------|---------|
| `downloadSizeToVisualFraction(size)` | Maps download px (64-3840) → visual fraction (0-1) |
| `visualFractionToDownloadSize(fraction)` | Inverse: visual fraction → download px |
| `downloadSizeToVisualPercent(size)` | Visual fraction × 100 (for CSS width%) |
| `downloadSizeToVisualPixels(size, containerSize)` | Visual fraction × container pixels |
| `getSizeLabel(size)` | Returns "S", "M", "L", "XL", "4K" label |
| `pxToMm(px)` | Converts pixels to mm at 300 DPI |
| `mmToPx(mm)` | Converts mm to pixels at 300 DPI |
| `mmToBoxPercent(mm)` / `boxPercentToMm(pct)` | Convert mm ↔ percentage of print box |
| `mmToBoxPercentMobile(mm)` / `boxPercentMobileToMm(pct)` | Mobile variants |
| `getPrintSizeCategory(mm)` | Returns "Small", "Medium", "Large", "Poster" |
| `calculateScanDistance(size, ecc)` | Estimated max scan distance in cm |

### Size Anchor Points

```
64px   → 18% visual
256px  → 25% visual  (S preset)
512px  → 35% visual  (M preset)
1024px → 48% visual  (L preset)
1536px → 60% visual  (XL preset)
2048px → 74% visual  (2K preset)
3840px → 92% visual  (4K / Maximum)
```

---

## 9. QR Validation — qr-validation.ts

**File:** `src/lib/qr-validation.ts` (~39 lines)

Shared validation used by both `QRPreview` and `CustomizeQRPreview`.

```typescript
type ValidationResult = 'valid' | 'near-capacity' | 'invalid';

function validateQRContent(
  encodedContent: string,
  qrDataUrl: string | null,
  qrGenerated: boolean,
  errorCorrectionLevel: string,
): ValidationResult
```

Checks:
1. `encodedContent` is non-empty
2. `qrDataUrl` is a valid data URL
3. `qrGenerated` is true
4. Data length is within QR capacity limits (varies by ECC level)
5. If data > 70% of capacity → `'near-capacity'` warning

QR Capacity Limits:
```
L: 2953 bytes
M: 2331 bytes
Q: 1663 bytes
H: 1273 bytes
```

---

## 10. QR Type System

**File:** `src/lib/qr-types.ts` (~13,769 lines) + `src/lib/qr-categories.ts` (~127 lines)

### qr-categories.ts (Lightweight)

Defines types, categories, and helper functions **without** loading the massive 1,469-type array:

```typescript
type FieldType = 'text' | 'email' | 'url' | 'tel' | 'textarea' | 'number' | 'select' | 'checkbox' | 'date' | 'time' | 'datetime-local' | 'file' | 'password' | 'color' | 'range';

interface FormField {
  name: string;
  label: string;
  type: FieldType;
  placeholder?: string;
  required?: boolean;
  defaultValue?: string;
  options?: { label: string; value: string }[];
  helperText?: string;
  prefix?: string;
  maxLength?: number;
  min?: number;
  max?: number;
  pattern?: string;
  autoComplete?: string;
  section?: string;
}

interface QRType {
  id: number;
  name: string;
  description: string;
  icon: string;
  categoryId: number;
  formFields: FormField[];
  encodeData: (data: Record<string, string>) => string;
  popular?: boolean;
  filenamePrefix: string;
  subcategory?: string;
}

interface QRCategory {
  id: number;
  name: string;
  icon: string;
  description: string;
  typeCount: number;
  color: string;
  active: boolean;
}
```

**39 Categories** — Communication, Social Media, Payment, Business, Networking, Events, Education, Healthcare, Food & Restaurant, Smart Packaging, Government, Real Estate, Automotive, Legal, Environment, Personal, Creative, Security, Gaming, Travel, WiFi, Finance, Crypto, IoT, Music, Pets, Sports, AI & Automation, Religion, Logistics, Agriculture, Aerospace, HR, Retail, Hospitality, Non-Profit, Military, Miscellaneous, URL & Website.

### qr-types.ts (Heavy — Lazy Loaded)

The 1,469-type array is wrapped in a **lazy getter** function:

```typescript
let _QR_TYPES: QRType[] | null = null;

export function getQRTypes(): QRType[] {
  if (!_QR_TYPES) {
    _QR_TYPES = [ /* 14,000+ lines */ ];
  }
  return _QR_TYPES;
}
```

Also exports:
- `getTypeById(id)` — Lookup by ID
- `getTypesByCategory(categoryId)` — Filter by category
- `searchTypes(query)` — Search across names/descriptions
- `QR_TYPES` — Convenience getter (calls `getQRTypes()`)

---

## 11. Component Architecture

```
CustomizeQRApp (Orchestrator)
├── HeroHeader              — Title + badge (choose-type step only)
├── StepContent             — Step router
│   ├── CustomizeCategoryGrid  — 39 category cards + popular pills + search
│   ├── CustomizeTypeList      — Type cards for selected category + search
│   ├── CustomizeDynamicForm   — Form + 14-tab customization panel + generate
│   ├── CustomizeQRPreview     — Live preview with scannability, drag resize, env sim
│   └── CustomizeDownloadPanel — Format/size/ECC + 14-tab controls + download
├── Footer                  — Privacy badge
├── BottomActionBar         — Mobile sticky download/copy bar
├── useKeyboardShortcuts    — Ctrl+Enter/S/C, Escape, /
├── useSessionPersistence   — Save/restore to sessionStorage
└── useLiveQRRegeneration   — Debounced re-render on visual changes
```

### Component File Map

| Component | File | Lines |
|-----------|------|-------|
| CustomizeQRApp | `src/components/qr/CustomizeQRApp.tsx` | ~773 |
| CustomizeCategoryGrid | `src/components/qr/CustomizeCategoryGrid.tsx` | ~394 |
| CustomizeTypeList | `src/components/qr/CustomizeTypeList.tsx` | ~307 |
| CustomizeDynamicForm | `src/components/qr/CustomizeDynamicForm.tsx` | ~1,099 |
| CustomizeQRPreview | `src/components/qr/CustomizeQRPreview.tsx` | ~1,227 |
| CustomizeDownloadPanel | `src/components/qr/CustomizeDownloadPanel.tsx` | ~2,430 |

---

## 12. CustomizeQRApp.tsx — The Orchestrator

**File:** `src/components/qr/CustomizeQRApp.tsx` (~773 lines)

### Sub-Components

| Component | Purpose |
|-----------|---------|
| `QRErrorBoundary` | Class-based error boundary with "Try Again" / "Start Over" buttons |
| `HeroHeader` | Animated title "Customize QR Code" with emerald gradient badge |
| `StepContent` | AnimatePresence step router (choose-type / enter-data / download) |
| `Footer` | Privacy badge, changes per step |
| `BottomActionBar` | Mobile-only sticky bar with Download + Copy buttons |

### Step Layouts

**Step 1: choose-type**
- Scrollable container
- `HeroHeader` → `CustomizeCategoryGrid` or `CustomizeTypeList`
- Footer with privacy badge

**Step 2: enter-data**
- Desktop: Left 55% `CustomizeDynamicForm` | Right 45% `CustomizeQRPreview`
- Mobile: Full-width form + compact bottom preview strip (max-h 220px)

**Step 3: download**
- Desktop: Left 45% `CustomizeQRPreview` (showcase) | Right 55% `CustomizeDownloadPanel`
- Mobile: Top 40vh `CustomizeQRPreview` (showcase) + scrollable controls with rounded-t overlay

---

## 13. CustomizeCategoryGrid.tsx

**File:** `src/components/qr/CustomizeCategoryGrid.tsx` (~394 lines)

### Features
- **Search bar** with live filtering across all 1,469 types
- **Popular type pills** — horizontal scroll of popular types
- **Category cards** — 39 cards in a responsive grid (2 cols mobile, 3 tablet, 4 desktop)
- **Animation** — Framer Motion staggered entrance

### Data Flow
```
User clicks category card
→ useCustomizeStore.setSelectedCategory(categoryId)
→ StepContent renders CustomizeTypeList instead
```

---

## 14. CustomizeTypeList.tsx

**File:** `src/components/qr/CustomizeTypeList.tsx` (~307 lines)

### Features
- **Back button** to return to category grid
- **Type cards** — List of types for the selected category
- **Search** — Filters within category
- **Popular badges** — Green "Popular" badge on popular types

### Data Flow
```
User clicks type card
→ useCustomizeStore.setSelectedType(typeId)
→ useCustomizeStore.setStep('enter-data')
→ StepContent renders CustomizeDynamicForm + CustomizeQRPreview
```

---

## 15. CustomizeDynamicForm.tsx

**File:** `src/components/qr/CustomizeDynamicForm.tsx` (~1,099 lines)

### Structure
1. **Header** — Type icon + name + back button
2. **Data Form** — Auto-generated from `QRType.formFields`
3. **14-Tab Customization Panel** — Full customization controls
4. **Generate Button** — `[data-generate-btn]`

### Form Field Rendering

Supports all `FieldType` values:
- `text`, `email`, `url`, `tel`, `number` → `<Input>`
- `textarea` → `<Textarea>`
- `select` → `<Select>`
- `checkbox` → `<Checkbox>`
- `date`, `time`, `datetime-local` → `<Input type="...">`
- `password` → `<Input type="password">` with show/hide toggle
- `color` → `<Input type="color">`
- `range` → `<Slider>`
- `file` → Upload button

### Field Validation

```typescript
function validateField(field: FormField, value: string): string | null
```

Validates: required, email format, URL format, phone format, number range, color hex, checkbox required, pattern match.

### Generate Flow

```
1. Validate all required fields
2. If errors, show inline validation + toast
3. Call typeData.encodeData(formData) → encodedContent
4. Store encodedContent
5. Build CustomQROptions from store
6. Call generateCustomQR(options) → result
7. Store result in qrDataUrl, set qrGenerated=true
8. Set step to 'download'
```

### 14 Customization Tabs

| Tab ID | Label | Controls |
|--------|-------|----------|
| `dots` | Dots | DotStyle grid, dotSizeRatio slider, dotGapSize slider, dotCornerRadius slider |
| `finder` | Eyes | FinderStyle grid, FinderInnerStyle grid, finderScale slider, finderColor pickers, finderCornerRadius, finderOffset |
| `colors` | Colors | foregroundColor picker, backgroundColor picker, color palette presets |
| `gradient` | Gradient | 3 gradient sections (FG/Finder/BG), each with enable toggle, type selector, start/end color, angle, mid-color |
| `logo` | Logo | Upload, enable toggle, size slider, padding, bgColor, rounded, bgShape, border, opacity, shadow |
| `frame` | Frame | Enable toggle, frameStyle grid, frameColor, frameTextColor, frameText input, padding, borderWidth, cornerRadius |
| `shadow-fx` | Shadow | Enable toggle, shadowColor, blur, offsetX, offsetY sliders |
| `glow-fx` | Glow | Enable toggle, glowColor, intensity, spread sliders |
| `templates` | Templates | 30 template cards, each applies preset colors/styles/dots/finders |
| `scan-assure` | Scan Assure | Scannability score, warnings, environment simulator |
| `animate` | Animate | Enable toggle, gradient rotation, glow pulse, logo bounce, speed, frames |
| `print-pro` | Print Pro | Bleed enable/size, crop marks, safe zone, color profile, CMYK warning, white ink opacity |
| `export-pro` | Export Pro | Scale 1x-10x, DPI presets, transparent BG, anti-alias |
| `shortcuts` | Shortcuts | Keyboard shortcut reference table, enable/disable toggle |

---

## 16. CustomizeQRPreview.tsx

**File:** `src/components/qr/CustomizeQRPreview.tsx` (~1,227 lines)

### Three Rendering Modes

| Prop | Layout | Use Case |
|------|--------|----------|
| *(default)* | Side panel, compact | Step 2 (enter-data) right panel |
| `compact` | Bottom strip, max-h 220px | Step 2 mobile |
| `showcase` | Full gradient background | Step 3 (download) |

### Features

1. **QR Image Display** — Renders `qrDataUrl` as an `<img>` tag
2. **Drag-to-Resize** — 8 handles (4 corners + 4 edges) for interactive size adjustment
3. **Scannability Score** — Real-time jsQR decode + estimated score
4. **Environment Simulator** — CSS filters for Normal/Sunlight/Dark Room
5. **SVG Frame Overlay** — CSS-based frame approximation during live preview
6. **Size Info Bar** — Shows download px, mm at 300 DPI, scan distance
7. **Validation Badge** — Valid/near-capacity/invalid indicator
8. **Zoom Controls** — Zoom in/out buttons

### Drag-to-Resize System

```
8 HandlePosition: 'tl' | 'tr' | 'bl' | 'br' | 't' | 'r' | 'b' | 'l'

On mousedown/touchstart:
  → Record initial position + size
  → On mousemove/touchmove:
    → Calculate delta
    → Convert to new downloadSize via visualFractionToDownloadSize()
    → Update store.downloadSize
  → On mouseup/touchend:
    → Final commit
```

### Scannability Engine

```typescript
// 1. Try jsQR decode
const code = jsQR(imageData, width, height);
if (code) → score 100, scannable true

// 2. If jsQR fails → estimate score
estimateScannability({
  logoEnabled, logoSize,
  foregroundColor, backgroundColor,
  errorCorrectionLevel, dotStyle,
  fgGradientEnabled
})
```

Estimation factors:
- ECC level base: L=85, M=90, Q=95, H=100
- Logo penalty: -10 to -25 based on logo size
- Contrast penalty: -15 to -30 based on fg/bg brightness difference
- Complex dot style penalty: -5 to -15
- Gradient penalty: -5 to -10

### Environment Simulator CSS Filters

| Mode | Filter |
|------|--------|
| Normal | `none` |
| Sunlight | `brightness(1.4) contrast(0.7) saturate(0.6)` |
| Dark Room | `brightness(0.5) contrast(1.5)` |

---

## 17. CustomizeDownloadPanel.tsx

**File:** `src/components/qr/CustomizeDownloadPanel.tsx` (~2,430 lines)

### Structure

1. **Header** — "Your QR Code is Ready" + type badge
2. **QR Stats** — Version, modules, data length, generation time
3. **Download Section** `[data-download-section]`
   - Format selector (PNG, SVG, PDF, EPS, JPG, WebP, Transparent PNG)
   - Size presets (S/M/L/XL/4K) + custom input
   - ECC level (L/M/Q/H) with descriptions
   - Margin slider (0-5 modules)
4. **14-Tab Customization Panel** — Same tabs as CustomizeDynamicForm
5. **Action Buttons** `[data-download-btn]`, `[data-copy-btn]`
   - Download, Copy, Print, Share

### DeferredSlider Component

A critical performance optimization. During slider drag, it only updates local React state (not Zustand). On drag end, it commits the final value to the store + pushes undo history.

```typescript
function DeferredSlider({
  value, onCommit, pushUndo, min, max, step
}) {
  const [pendingValue, setPendingValue] = useState<number | null>(null);
  // During drag: setPendingValue(v) — local only
  // On commit: onCommit(pendingRef.current) — writes to Zustand
}
```

### Download Flow

```
1. Build CustomQROptions from store (previewMode: false → full 4x render)
2. Call generateCustomQR(options) → result
3. If SVG frame: apply SVG template injection
4. Trigger download:
   - PNG: canvas.toDataURL('image/png') → <a download>
   - SVG: Generate SVG string with template → Blob download
   - PDF: jsPDF with embedded image
   - EPS: Canvas pixel data → EPS format conversion
   - JPG: canvas.toDataURL('image/jpeg')
   - WebP: canvas.toDataURL('image/webp')
   - Transparent PNG: Re-render with transparentBg: true
```

---

## 18. Live QR Regeneration Hook

**In:** `CustomizeQRApp.tsx` → `useLiveQRRegeneration()`

### Purpose
When the user is on the **download step** and changes any visual setting (dot style, color, gradient, etc.), the QR preview must update in real-time **without** the CustomizeDynamicForm being mounted (it's only in step 2).

### How It Works

1. Subscribes to **all 60+ visual customization fields** via individual selectors
2. On any change, starts a **150ms debounce timer**
3. On timer fire, builds a `CustomQROptions` object from current store state
4. Calls `generateCustomQR(options)` with `previewMode: true` (2x render)
5. If SVG frame: **skips frame rendering** (CSS overlay handles preview)
6. Updates `qrDataUrl` via `setQRResult()`

### Performance Safeguards
- **Debounced 150ms** — prevents re-render storm during slider drags
- **requestAnimationFrame** — aligned to browser paint cycle
- **previewMode: true** — 2x render instead of 4x
- **SVG frame skip** — avoids 50-150ms Canvas→SVG rasterization during live preview
- **Cancellation ref** — prevents stale renders after unmount

---

## 19. Session Persistence

**In:** `CustomizeQRApp.tsx` → `useSessionPersistence()`

### Save
- Subscribes to store changes via `useCustomizeStore.subscribe()`
- Serializes key fields to JSON
- **Debounced 300ms** writes to `sessionStorage.setItem('qrforge-customize-session', ...)`
- Only writes if serialized string changed since last save

### Restore
- On mount, reads `sessionStorage.getItem('qrforge-customize-session')`
- Validates restored `typeId` still exists via `getTypeById()`
- Only restores if currently at initial state (step=choose-type, no type selected)
- Applies saved fields individually to avoid overwriting user changes

### Saved Fields
`step`, `selectedCategoryId`, `selectedTypeId`, `formData`, `downloadFormat`, `downloadSize`, `errorCorrectionLevel`, `filename`, `includeDate`, `encodedContent`, `foregroundColor`, `backgroundColor`, `dotStyle`, `finderStyle`, `fgGradientEnabled`, `logoEnabled`, `logoFileName`, `frameEnabled`, `shadowEnabled`

---

## 20. Keyboard Shortcuts

**In:** `CustomizeQRApp.tsx` → `useKeyboardShortcuts()`

| Shortcut | Action | Context |
|----------|--------|---------|
| `Ctrl+Enter` | Click Generate button | Any step (even in input fields) |
| `Ctrl+S` | Click Download button | Download step only |
| `Ctrl+C` | Click Copy button | Download step only (if no text selected) |
| `Escape` | Go back one step | Any step |
| `/` | Focus search input | Choose-type step only |

Shortcuts are disabled when focus is in an input/textarea/select (except Ctrl+Enter).

---

## 21. Undo/Redo System

**In:** `customize-store.ts`

### Architecture

```
undoStack: HistoryEntry[]  (max 30)
redoStack: HistoryEntry[]  (max 30)

interface HistoryEntry {
  timestamp: number;
  snapshot: Record<string, unknown>;
}
```

### UNDO_TRACKED_KEYS (35 fields)

All visual customization fields that should be tracked:
`dotStyle`, `dotSizeRatio`, `dotGapSize`, `dotCornerRadius`, `finderStyle`, `finderInnerStyle`, `finderScale`, `finderColor`, `finderInnerColor`, `finderCornerRadius`, `finderOffset`, `logoShadowColor`, `logoShadowBlur`, `logoShadowOffsetX`, `logoShadowOffsetY`, `foregroundColor`, `backgroundColor`, `fgGradientEnabled/Type/StartColor/EndColor/Angle/MidColor`, `finderGradientEnabled/Type/StartColor/EndColor/Angle/MidColor`, `bgGradientEnabled/Type/StartColor/EndColor`, `bgPattern/Color/Opacity/Scale`, `logoEnabled/Size/Padding/BgColor/Rounded/BgShape/BorderEnabled/BorderColor/BorderWidth/Opacity/ShadowEnabled`, `frameEnabled/Style/Color/TextColor/Text/Padding/BorderWidth/CornerRadius`, `shadowEnabled/Color/Blur/OffsetX/OffsetY`, `glowEnabled/Color/Intensity/Spread`, `embossEnabled/Depth`, `noiseEnabled/Intensity`

### Operations

- **`pushUndo()`** — Snapshots current tracked fields, pushes to undoStack, clears redoStack
- **`undo()`** — Saves current to redoStack, pops from undoStack, applies snapshot
- **`redo()`** — Saves current to undoStack, pops from redoStack, applies snapshot
- **`canUndo()` / `canRedo()`** — Check stack length > 0

The `DeferredSlider` component calls `pushUndo()` **before** committing new value, ensuring the pre-change state is saved.

---

## 22. Smart Palette from Logo

**In:** `customize-store.ts` → `applySmartPalette(colors)`

When a user uploads a logo image, the `CustomizeDownloadPanel` (or `CustomizeDynamicForm`) can extract dominant colors from the image using Canvas pixel sampling.

```typescript
applySmartPalette(colors: string[]) {
  if (colors.length >= 2) {
    set({
      foregroundColor: colors[0],
      backgroundColor: colors[1],
      fgGradientStartColor: colors[0],
      fgGradientEndColor: colors[2] || colors[0],
      fgGradientEnabled: true,
      extractedColors: colors,
    });
  }
}
```

This automatically applies the logo's brand colors to the QR code, including enabling a gradient.

---

## 23. Copy/Paste Style

**In:** `customize-store.ts`

### Operations

- **`copyStyle()`** — Snapshots all `UNDO_TRACKED_KEYS` fields into `copiedStyle`
- **`pasteStyle()`** — Pushes current state to undoStack, then applies all fields from `copiedStyle`

This allows users to copy the visual style from one QR code and paste it onto another (different data, same look).

---

## 24. Scannability Score System

**In:** `CustomizeQRPreview.tsx`

### Two-Tier Approach

**Tier 1: jsQR Decode (Exact)**
- Renders QR to a temporary canvas
- Gets `ImageData` pixels
- Runs `jsQR(imageData, width, height)`
- If decoded: score = 100, scannable = true, decodedContent = result

**Tier 2: Estimation (When jsQR Fails)**
- Calculates score based on:
  - ECC level base score (L=85, M=90, Q=95, H=100)
  - Logo penalty (-10 to -25)
  - Contrast penalty (-15 to -30)
  - Complex dot style penalty (-5 to -15)
  - Gradient penalty (-5 to -10)
- Returns estimated score + warning messages

### Warning Messages
- "Logo covers critical data area"
- "Low contrast between foreground and background"
- "Complex dot style may reduce scannability"
- "Gradient reduces edge definition"
- "High error correction recommended"

---

## 25. Environment Simulator

**In:** `CustomizeQRPreview.tsx`

Three CSS filter modes applied to the QR preview image:

| Mode | Filter | Simulates |
|------|--------|-----------|
| Normal | `none` | Standard lighting |
| Sunlight | `brightness(1.4) contrast(0.7) saturate(0.6)` | Outdoor bright light |
| Dark Room | `brightness(0.5) contrast(1.5)` | Low-light scanning |

The scannability score recalculates under the selected environment, showing how the QR code would perform in real-world conditions.

---

## 26. Animated GIF Export

**In:** `customize-store.ts` (state) + `CustomizeDownloadPanel.tsx` (UI)

### Animation Options

| Field | Type | Range | Purpose |
|-------|------|-------|---------|
| `animateEnabled` | boolean | — | Master enable |
| `animateGradientRotation` | boolean | — | Rotate gradient angle over frames |
| `animateGlowPulse` | boolean | — | Pulse glow intensity |
| `animateLogoBounce` | boolean | — | Bounce logo up/down |
| `animateSpeed` | number | 1-5 | Playback speed |
| `animateFrames` | number | 10-60 | Total frames in GIF |
| `animateGenerating` | boolean | — | Loading state during GIF generation |

### GIF Generation Flow

1. For each frame (1 to `animateFrames`):
   - Calculate frame-specific parameters (gradient angle offset, glow multiplier, logo offset)
   - Call `generateCustomQR(options)` with frame-specific overrides
   - Capture canvas as frame
2. Encode all frames as animated GIF using a client-side GIF encoder
3. Download as `.gif`

---

## 27. Print Specifications

**In:** `customize-store.ts` (state) + `CustomizeDownloadPanel.tsx` (UI)

| Field | Type | Default | Purpose |
|-------|------|---------|---------|
| `printBleedEnabled` | boolean | false | Add 3mm bleed area |
| `printBleedSize` | number | 3 | Bleed size in mm |
| `printCropMarks` | boolean | false | Add crop/trim marks |
| `printSafeZone` | boolean | false | Show safe zone guide |
| `printColorProfile` | ColorProfile | 'rgb' | RGB vs CMYK warning |
| `printCmykWarning` | boolean | false | Show warning when neon colors won't print in CMYK |
| `printWhiteInkOpacity` | number | 0 | White ink layer for transparent stickers (0-1) |
| `printEmbossPreview` | boolean | false | Simulate emboss effect visually |

---

## 28. Advanced Export Settings

**In:** `customize-store.ts` (state) + `CustomizeDownloadPanel.tsx` (UI)

| Field | Type | Default | Purpose |
|-------|------|---------|---------|
| `exportScale` | number | 4 | Render multiplier (1x-10x) |
| `exportDPI` | number | 300 | DPI for print (72/150/300/600) |
| `exportTransparentBg` | boolean | false | Remove background color |
| `exportAntiAlias` | boolean | true | Smooth edge rendering |

---

## 29. Style Templates (30 Presets)

**In:** `qr-custom-renderer.ts` → `applyStyleTemplate(template)`

Each template returns a partial store update that sets colors, dot style, finder style, gradient settings, etc.

| Template | Style |
|----------|-------|
| `classic` | Black/white, square dots, square finders |
| `modern` | Rounded dots, rounded finders, subtle gradient |
| `elegant` | Dark foreground, thin dots, gold accent |
| `playful` | Colorful, circle dots, fun colors |
| `corporate` | Navy/white, square dots, professional |
| `neon` | Bright colors on dark, glow effect |
| `retro` | Warm tones, pixel dots, vintage feel |
| `minimal` | Light gray/black, thin dots, no effects |
| `luxury-gold` | Gold gradient, rounded finders, shadow |
| `dark-mode` | White on dark, subtle glow |
| `pastel-dream` | Soft pastels, rounded dots |
| `sunset` | Orange-purple gradient |
| `ocean-deep` | Blue-teal gradient |
| `forest` | Green tones, leaf-inspired |
| `candy` | Pink/magenta, circle dots |
| `cyberpunk` | Neon pink/cyan, glitch effects |
| `art-deco` | Gold/black, geometric |
| `vintage` | Sepia tones, noise effect |
| `tech-blue` | Blue gradient, square dots |
| `rose-gold` | Pink/gold gradient |
| `matte` | Flat colors, no effects |
| `glassmorphism` | Semi-transparent, blur effect |
| `gradient-pop` | Bold gradient, large dots |
| `monochrome` | Single color, varying opacity |
| `earth-tone` | Brown/green, natural |
| `rainbow` | Multi-color gradient |
| `galaxy` | Purple/blue, star dots |
| `marble` | White/gray, subtle pattern |
| `wood` | Brown tones, texture |
| `watercolor` | Soft colors, noise effect |

---

## 30. Data Flow — End to End

### Complete User Journey

```
1. User clicks "Customize" in header
   → useModeStore.setMode('customize')
   → ToolContentRouter renders <CustomizeQRApp />

2. Choose Type Step
   → CustomizeCategoryGrid shows 39 categories + popular pills
   → User clicks category → CustomizeTypeList shows types
   → User clicks type → setSelectedType(id) + setStep('enter-data')

3. Enter Data Step
   → CustomizeDynamicForm renders form + 14-tab customization panel
   → User fills form → formData updated in store
   → User customizes visual settings → store fields updated
   → User clicks Generate [data-generate-btn]
     → validateField() for each required field
     → typeData.encodeData(formData) → encodedContent
     → generateCustomQR(options) → result.dataUrl
     → setQRResult() + setStep('download')

4. Download Step
   → CustomizeQRPreview (showcase mode) shows QR on gradient background
   → CustomizeDownloadPanel shows format/size/ECC + same 14 tabs
   → useLiveQRRegeneration() listens for visual changes → debounced re-render
   → User adjusts settings → live QR updates
   → User clicks Download [data-download-btn]
     → generateCustomQR(options with previewMode:false) → full 4x render
     → If SVG frame: inject QR + text into template
     → Trigger file download

5. Mobile: BottomActionBar appears when download button is off-screen
   → IntersectionObserver watches [data-download-section]
   → Shows sticky Copy + Download buttons
```

---

## 31. File Dependency Graph

```
CustomizeQRApp.tsx
├── customize-store.ts (useCustomizeStore)
│   └── qr-types.ts (getTypeById)
│       └── qr-categories.ts (CATEGORIES, QRType, FormField)
├── CustomizeCategoryGrid.tsx
│   ├── customize-store.ts
│   └── qr-types.ts (CATEGORIES, getActivePopularTypes, searchTypes)
├── CustomizeTypeList.tsx
│   ├── customize-store.ts
│   └── qr-types.ts (getTypesByCategory, searchTypes)
├── CustomizeDynamicForm.tsx
│   ├── customize-store.ts
│   ├── qr-types.ts (getTypeById)
│   ├── qr-custom-renderer.ts (generateCustomQR)
│   └── qr-frame-templates.ts (QR_FRAME_TEMPLATES)
├── CustomizeQRPreview.tsx
│   ├── customize-store.ts
│   ├── qr-types.ts (getTypeById)
│   ├── qr-validation.ts (validateQRContent)
│   ├── qr-visual-utils.ts (downloadSizeToVisualPercent, etc.)
│   └── jsqr (scannability check)
├── CustomizeDownloadPanel.tsx
│   ├── customize-store.ts
│   ├── qr-types.ts (getTypeById)
│   ├── qr-custom-renderer.ts (generateCustomQR, downloadCustomPNG, applyStyleTemplate)
│   ├── qr-frame-templates.ts (QR_FRAME_TEMPLATES)
│   └── qr-visual-utils.ts (calculateScanDistance)
└── qr-generator.ts (for basic download fallback)
```

### Complete File List for Customize QR

| File | Path | Role |
|------|------|------|
| CustomizeQRApp | `src/components/qr/CustomizeQRApp.tsx` | Orchestrator + hooks |
| CustomizeCategoryGrid | `src/components/qr/CustomizeCategoryGrid.tsx` | Category selection |
| CustomizeTypeList | `src/components/qr/CustomizeTypeList.tsx` | Type selection |
| CustomizeDynamicForm | `src/components/qr/CustomizeDynamicForm.tsx` | Data form + customization tabs |
| CustomizeQRPreview | `src/components/qr/CustomizeQRPreview.tsx` | Live preview + scannability |
| CustomizeDownloadPanel | `src/components/qr/CustomizeDownloadPanel.tsx` | Download controls + customization tabs |
| customize-store | `src/lib/customize-store.ts` | Zustand state |
| qr-custom-renderer | `src/lib/qr-custom-renderer.ts` | Canvas renderer |
| qr-frame-templates | `src/lib/qr-frame-templates.ts` | SVG frame templates |
| frame-geometry | `src/lib/frame-geometry.ts` | Canvas frame geometry |
| qr-visual-utils | `src/lib/qr-visual-utils.ts` | Visual scaling |
| qr-validation | `src/lib/qr-validation.ts` | QR validation |
| qr-types | `src/lib/qr-types.ts` | 1,469 QR types |
| qr-categories | `src/lib/qr-categories.ts` | Category definitions |
| qr-generator | `src/lib/qr-generator.ts` | Basic QR generation + download |
| mode-store | `src/lib/mode-store.ts` | App mode switching |
| utils | `src/lib/utils.ts` | cn() helper |
| use-mobile | `src/hooks/use-mobile.ts` | Mobile detection hook |
| globals.css | `src/app/globals.css` | CSS animations (qr-pulse-active-customize) |
| page.tsx | `src/app/page.tsx` | Root router |
| Various UI components | `src/components/ui/*.tsx` | shadcn/ui primitives |

---

## 32. Complete Type Reference

### Exported Types from customize-store.ts

```typescript
export type AppStep = 'choose-type' | 'enter-data' | 'download';
export type DotStyle = /* 42 string literals */;
export type FinderStyle = /* 40 string literals */;
export type FinderInnerStyle = /* 20 string literals */;
export type GradientType = 'linear' | 'radial' | 'conic' | 'diamond' | 'spiral';
export type FrameStyle = /* 21 string literals */;
export type StyleTemplate = /* 30 string literals */;
export type LogoBgShape = 'square' | 'circle' | 'rounded' | 'hexagon' | 'diamond' | 'shield';
export type BackgroundPattern = 'none' | 'dots' | 'lines' | 'grid' | 'diagonal' | 'crosshatch' | 'noise' | 'geometric' | 'wave' | 'radial-burst';
export type EffectType = 'shadow' | 'glow' | 'blur' | 'reflection' | 'emboss' | 'noise' | 'vintage' | 'pixelate' | 'wave-distort' | 'glitch';
export type EnvironmentMode = 'normal' | 'sunlight' | 'dark-room';
export type ColorProfile = 'rgb' | 'cmyk';
export type CustomizeTab = 'dots' | 'finder' | 'colors' | 'gradient' | 'logo' | 'frame' | 'shadow-fx' | 'glow-fx' | 'templates' | 'scan-assure' | 'animate' | 'print-pro' | 'export-pro' | 'shortcuts';

export interface ColorPalette { id, name, fg, bg, accent }
export interface HistoryEntry { timestamp, snapshot }
export interface ScannabilityResult { score, scannable, warnings, decodedContent }
```

### Exported Types from qr-custom-renderer.ts

```typescript
export interface CustomQROptions {
  data, errorCorrectionLevel, size, margin,
  foregroundColor, backgroundColor,
  dotStyle, dotSizeRatio, dotGapSize, dotCornerRadius,
  finderStyle, finderInnerStyle, finderScale,
  finderColor, finderInnerColor, finderCornerRadius, finderOffset,
  fgGradient*, finderGradient*, bgGradient*,
  bgPattern*, logo*, frame*, shadow*, glow*, emboss*, noise*,
  animate*, print*, transparentBg, antiAlias, colorProfile,
  embossPreview, whiteInkOpacity, previewMode
}

export interface CustomQRResult { success, dataUrl?, error? }

export function isSvgTemplateFrame(frameStyle: string): boolean
```

### Exported Types from qr-frame-templates.ts

```typescript
export interface QRFrameTemplate { id, name, svgTemplate, qrViewBox, textViewBox }
export const QR_FRAME_TEMPLATES: QRFrameTemplate[]
export function getFrameTemplateById(id: string): QRFrameTemplate | undefined
```

---

## 33. Complete State Field Reference

### Default Values

```typescript
{
  step: 'choose-type',
  selectedCategoryId: null,
  selectedTypeId: null,
  formData: {},
  qrDataUrl: null,
  qrSvgString: null,
  qrGenerated: false,
  qrGenerating: false,
  qrGenerationTime: null,
  qrVersion: null,
  qrModuleCount: null,
  qrDataLength: null,
  downloadFormat: 'png',
  downloadSize: 512,
  errorCorrectionLevel: 'H',           // ← Customize defaults to H (Single QR uses M)
  qrMargin: 4,
  filename: 'qrforge-custom-qr',
  includeDate: false,
  searchQuery: '',
  encodedContent: '',
  foregroundColor: '#000000',
  backgroundColor: '#ffffff',
  dotStyle: 'square',
  dotSizeRatio: 1.0,
  dotGapSize: 0.08,
  dotCornerRadius: 0.3,
  finderStyle: 'square',
  finderInnerStyle: 'square',
  finderScale: 1.0,
  finderColor: null,
  finderInnerColor: null,
  finderCornerRadius: 0.3,
  finderOffset: 0,
  fgGradientEnabled: false,
  fgGradientType: 'linear',
  fgGradientStartColor: '#059669',
  fgGradientEndColor: '#10b981',
  fgGradientAngle: 135,
  fgGradientMidColor: null,
  finderGradientEnabled: false,
  finderGradientType: 'linear',
  finderGradientStartColor: '#047857',
  finderGradientEndColor: '#34d399',
  finderGradientAngle: 135,
  finderGradientMidColor: null,
  bgGradientEnabled: false,
  bgGradientType: 'linear',
  bgGradientStartColor: '#fef3c7',
  bgGradientEndColor: '#ffffff',
  bgPattern: 'none',
  bgPatternColor: '#e5e7eb',
  bgPatternOpacity: 0.15,
  bgPatternScale: 1.0,
  logoEnabled: false,
  logoFileName: null,
  logoDataUrl: null,
  logoSize: 20,
  logoPadding: 6,
  logoBgColor: '#ffffff',
  logoRounded: true,
  logoBgShape: 'rounded',
  logoBorderEnabled: false,
  logoBorderColor: '#e5e7eb',
  logoBorderWidth: 2,
  logoOpacity: 1.0,
  logoShadowEnabled: false,
  logoShadowColor: '#000000',
  logoShadowBlur: 4,
  logoShadowOffsetX: 2,
  logoShadowOffsetY: 2,
  frameEnabled: false,
  frameStyle: 'rounded-pill-frame',
  frameColor: '#1f2937',
  frameTextColor: '#ffffff',
  frameText: 'SCAN ME',
  framePadding: 16,
  frameBorderWidth: 3,
  frameCornerRadius: 12,
  shadowEnabled: false,
  shadowColor: 'rgba(0,0,0,0.25)',
  shadowBlur: 10,
  shadowOffsetX: 4,
  shadowOffsetY: 4,
  glowEnabled: false,
  glowColor: '#10b981',
  glowIntensity: 15,
  glowSpread: 4,
  embossEnabled: false,
  embossDepth: 2,
  noiseEnabled: false,
  noiseIntensity: 0.05,
  activeTemplate: null,
  showSizeEditor: false,
  customizeTab: 'dots',
  scannabilityScore: 100,
  scannabilityResult: null,
  environmentMode: 'normal',
  exportScale: 4,
  exportDPI: 300,
  exportTransparentBg: false,
  exportAntiAlias: true,
  printBleedEnabled: false,
  printBleedSize: 3,
  printCropMarks: false,
  printSafeZone: false,
  printColorProfile: 'rgb',
  printCmykWarning: false,
  printWhiteInkOpacity: 0,
  printEmbossPreview: false,
  animateEnabled: false,
  animateGradientRotation: false,
  animateGlowPulse: false,
  animateLogoBounce: false,
  animateSpeed: 3,
  animateFrames: 30,
  animateGenerating: false,
  undoStack: [],
  redoStack: [],
  extractedColors: [],
  copiedStyle: null,
  shortcutsEnabled: true,
  previewZoom: 1.0,
}
```

---

## 34. CSS Classes & Animations

### Customize-Specific CSS (in globals.css)

```css
/* Customize QR pulse animation */
.qr-pulse-active-customize {
  animation: qrPulseCustomize 0.6s ease-out;
}
@keyframes qrPulseCustomize {
  0%   { box-shadow: 0 0 0 0 rgba(16,185,129,0.4); }
  50%  { box-shadow: 0 0 0 8px rgba(16,185,129,0); }
  100% { box-shadow: 0 0 0 0 rgba(16,185,129,0); }
}

/* Checkered background for transparent PNG preview */
.bg-checkered { /* checkerboard pattern */ }

/* Download success flash */
.download-success-flash {
  animation: successFlash 0.5s ease-out;
}

/* Skeleton shimmer for loading */
.skeleton-shimmer { /* shimmer animation */ }
```

### shadcn/ui Components Used

`Button`, `Input`, `Label`, `Textarea`, `Select`, `Checkbox`, `Switch`, `Slider`, `Badge`, `Card`, `Separator`, `Collapsible`, `AlertDialog`, `Tooltip`, `Tabs`, `ScrollArea`, `Progress`, `Dialog`

### Lucide Icons Used

~80+ icons including: `QrCode`, `Palette`, `Sparkles`, `Download`, `Copy`, `Share2`, `Printer`, `Image`, `FileText`, `FileCode2`, `Paintbrush`, `Droplets`, `ImagePlus`, `Square`, `Circle`, `Diamond`, `Hexagon`, `Frame`, `Star`, `Crown`, `Triangle`, `Heart`, `Cross`, `Leaf`, `ArrowUpRight`, `Droplet`, `Clover`, `Octagon`, `Pentagon`, `Flower2`, `Flame`, `Waves`, `Shield`, `Bug`, `Settings`, `Eye`, `ScanLine`, `Grid3X3`, `Target`, `Aperture`, `Atom`, `Snowflake`, `Undo2`, `Redo2`, `Clipboard`, `FileOutput`, `AlertTriangle`, `CheckCircle2`, `Code`, `Globe`, `Monitor`, `Moon`, `CloudRain`, `TreePine`, `Candy`, `Cpu`, `Building2`, `Gem`, `Mountain`, `Coffee`, `Brush`, `Boxes`, `LayoutGrid`, `Scan`, etc.

---

## 35. Performance Optimizations

| Optimization | Where | Impact |
|-------------|-------|--------|
| **Lazy QR_TYPES** | `qr-types.ts` → `getQRTypes()` | Cuts initial bundle parse time — 14K line array only loaded when needed |
| **Dynamic TypeList import** | `QRForgeApp.tsx` (not Customize, but same pattern) | `next/dynamic` with loading spinner |
| **DeferredSlider** | `CustomizeDownloadPanel.tsx` | Prevents Zustand re-render storm during drag |
| **Debounced live regeneration** | `useLiveQRRegeneration` | 150ms debounce + requestAnimationFrame |
| **previewMode flag** | `CustomQROptions.previewMode` | 2x render instead of 4x during live preview |
| **SVG frame skip during preview** | `useLiveQRRegeneration` | Skips 50-150ms SVG rasterization, uses CSS overlay |
| **Individual store selectors** | `useLiveQRRegeneration`, `CustomizeQRPreview` | Only re-renders when specific fields change |
| **Session storage debounce** | `useSessionPersistence` | 300ms debounce on writes |
| **Undo tracked keys only** | `customize-store.ts` | Only snapshots visual fields, not form data |
| **Cancel ref for stale renders** | `useLiveQRRegeneration` | Prevents rendering after unmount |
| **useShallow** | `CustomizeQRPreview.tsx` | Shallow comparison for multi-field subscriptions |
| **IntersectionObserver** | `BottomActionBar` | Only shows mobile bar when download button is off-screen |

---

## Summary

The Customize QR system is a **~14,000+ line** client-side application comprising:

- **1 Zustand store** with 80+ state fields
- **6 React components** totaling ~6,200 lines
- **1 Canvas renderer** at ~5,700 lines with 42 dot styles, 40 finder styles, 21 frames
- **21 SVG frame templates** with dynamic color/text injection
- **30 style presets** for one-click professional designs
- **3 independent gradient systems** (dots, eyes, background)
- **4 visual effects** (shadow, glow, emboss, noise)
- **Real-time scannability scoring** via jsQR
- **30-step undo/redo** with selective field tracking
- **Smart palette extraction** from uploaded logos
- **Copy/paste style** between QR codes
- **Keyboard shortcuts** (Ctrl+Enter/S/C, Escape, /)
- **Session persistence** via sessionStorage with validation
- **Live QR regeneration** with 150ms debounce
- **Print-ready export** with bleed, crop marks, CMYK warnings
- **Animated GIF export** with gradient rotation, glow pulse, logo bounce
- **Environment simulator** (Normal/Sunlight/Dark Room)
- **Responsive layout** — desktop split-panel + mobile stacked with sticky bottom bar

Every single piece is **100% client-side** — no server processing, no data leaves the browser. Zero knowledge architecture.
