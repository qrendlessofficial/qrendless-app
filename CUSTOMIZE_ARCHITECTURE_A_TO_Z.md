# QRForge PRO — Customize QR Code: Complete A-to-Z Architecture

> **Version**: 3.0 | **Last Updated**: 2025-01-28  
> **Scope**: Every file, every function, every type, every UI component, every data flow — nothing missed.

---

## Table of Contents

1. [System Overview](#1-system-overview)
2. [File Map & Responsibility Matrix](#2-file-map--responsibility-matrix)
3. [Component Tree & Render Hierarchy](#3-component-tree--render-hierarchy)
4. [State Management — customize-store.ts](#4-state-management--customize-storets)
5. [Custom Renderer Engine — qr-custom-renderer.ts](#5-custom-renderer-engine--qr-custom-rendererts)
6. [SVG Frame Template System — qr-frame-templates.ts](#6-svg-frame-template-system--qr-frame-templatests)
7. [Visual Utilities — qr-visual-utils.ts](#7-visual-utilities--qr-visual-utilsts)
8. [QR Type System — qr-types.ts & qr-categories.ts](#8-qr-type-system--qr-typests--qr-categoriests)
9. [Validation — qr-validation.ts](#9-validation--qr-validationts)
10. [UI Component: CustomizeQRApp.tsx (Orchestrator)](#10-ui-component-customizeqrapptsx-orchestrator)
11. [UI Component: CustomizeCategoryGrid.tsx](#11-ui-component-customizecategorygridtsx)
12. [UI Component: CustomizeTypeList.tsx](#12-ui-component-customizetypelisttsx)
13. [UI Component: CustomizeDynamicForm.tsx](#13-ui-component-customizedynamicformtsx)
14. [UI Component: CustomizeQRPreview.tsx](#14-ui-component-customizeqrpreviewtsx)
15. [UI Component: CustomizeDownloadPanel.tsx](#15-ui-component-customizedownloadpaneltsx)
16. [15-Tab Customization System — Complete Reference](#16-15-tab-customization-system--complete-reference)
17. [Data Flow: End-to-End Pipeline](#17-data-flow-end-to-end-pipeline)
18. [Live Preview Pipeline](#18-live-preview-pipeline)
19. [Undo/Redo System](#19-undoredo-system)
20. [Session Persistence](#20-session-persistence)
21. [Keyboard Shortcuts System](#21-keyboard-shortcuts-system)
22. [Scannability Score Engine](#22-scannability-score-engine)
23. [Environment Simulator](#23-environment-simulator)
24. [Smart Palette from Logo](#24-smart-palette-from-logo)
25. [Copy/Paste Style System](#25-copypaste-style-system)
26. [Export Pipeline — All Formats](#26-export-pipeline--all-formats)
27. [Animated GIF Export](#27-animated-gif-export)
28. [Print-Ready Export](#28-print-ready-export)
29. [SVG Frame Rendering Pipeline](#29-svg-frame-rendering-pipeline)
30. [URL State Compression](#30-url-state-compression)
31. [Mobile Responsive Strategy](#31-mobile-responsive-strategy)
32. [Error Boundary](#32-error-boundary)
33. [Performance Optimizations](#33-performance-optimizations)
34. [Accessibility (a11y)](#34-accessibility-a11y)
35. [Complete Type Reference](#35-complete-type-reference)
36. [Complete Default Values Reference](#36-complete-default-values-reference)
37. [Complete Store Field-Tab Mapping](#37-complete-store-field-tab-mapping)
38. [Adding a New Customization Feature — Step-by-Step](#38-adding-a-new-customization-feature--step-by-step)
39. [Known Edge Cases & Gotchas](#39-known-edge-cases--gotchas)
40. [Architecture Decision Records](#40-architecture-decision-records)

---

## 1. System Overview

The **Customize QR** tool is one of 7 tools in QRForge PRO. It allows users to create QR codes with premium visual customizations — from basic color changes to advanced effects like gradients, logos, frames, shadow, glow, animated GIFs, and professional print-ready exports.

**Key Differentiators from other QR tools in QRForge:**
- Has its own **independent Zustand store** (`customize-store.ts`) — completely separate from `qr-store.ts` (Single QR) and `bulk-store.ts` (Bulk QR)
- Uses the **Canvas-based premium renderer** (`qr-custom-renderer.ts`) instead of the library-based renderer
- Supports **42 dot styles**, **40 finder styles**, **20 finder inner styles** — all rendered via custom Canvas drawing
- Has **15 customization tabs** in the download panel
- Supports **SVG template frames** (21 frame styles) — rendered via SVG injection, not Canvas
- Has **Undo/Redo** system (30-level deep)
- Has **Scannability Score** with real-time jsQR verification
- Has **Environment Simulator** (Normal/Sunlight/Dark Room)
- Has **Print-Ready** export (bleed, crop marks, CMYK, white ink, emboss preview)
- Has **Animated GIF** export (gradient rotation, glow pulse, logo bounce)
- Has **Smart Palette** extraction from uploaded logos
- Has **Copy/Paste Style** between QR codes
- Has **URL State Compression** via LZ-String for sharing designs

**3-Step Flow:**
```
choose-type → enter-data → download
```

**Zero Server Dependency:** Everything runs client-side. No data leaves the browser.

---

## 2. File Map & Responsibility Matrix

| File | Lines | Role | Key Exports |
|------|-------|------|-------------|
| `src/lib/customize-store.ts` | 895 | State management | `useCustomizeStore`, all types |
| `src/lib/qr-custom-renderer.ts` | 5506 | Canvas rendering engine | `generateCustomQR`, `downloadCustomPNG`, `copyCustomToClipboard`, `applyStyleTemplate`, `generateCustomQROnCanvas`, `generateFramedQR`, `rasterizeSvgToCanvas`, `isSvgTemplateFrame` |
| `src/lib/qr-frame-templates.ts` | 684 | SVG frame templates | `QR_FRAME_TEMPLATES`, `QRFrameTemplate`, `getFrameTemplateById` |
| `src/lib/qr-visual-utils.ts` | 241 | Visual scaling math | `downloadSizeToVisualPercent`, `getSizeLabel`, `pxToMm`, `mmToPx`, `calculateScanDistance`, `SIZE_MIN`, `SIZE_MAX` |
| `src/lib/qr-types.ts` | 13769 | QR type definitions | `QR_TYPES`, `CATEGORIES`, `getTypeById`, `getTypesByCategory`, `searchTypes`, `isCategoryActive`, `getActivePopularTypes`, `FormField` |
| `src/lib/qr-categories.ts` | 127 | Category helpers | Lightweight category metadata (no QR_TYPES dependency) |
| `src/lib/qr-validation.ts` | 38 | Content validation | `validateQRContent` |
| `src/lib/qr-generator.ts` | ~1200 | Standard QR operations | `downloadPNG`, `downloadSVG`, `downloadPDF`, `downloadEPS`, `copyToClipboard`, `shareQR` |
| `src/lib/frame-geometry.ts` | 537 | Frame geometry reference | Padding, corners, text area calculations |
| `src/components/qr/CustomizeQRApp.tsx` | 780 | Orchestrator component | `CustomizeQRApp` (default export) |
| `src/components/qr/CustomizeCategoryGrid.tsx` | 393 | Category selection UI | `CustomizeCategoryGrid` (default export) |
| `src/components/qr/CustomizeTypeList.tsx` | 306 | Type list UI | `CustomizeTypeList` (default export) |
| `src/components/qr/CustomizeDynamicForm.tsx` | ~1200 | Dynamic form renderer | `CustomizeDynamicForm` (default export) |
| `src/components/qr/CustomizeQRPreview.tsx` | 1227 | QR preview with scannability | `CustomizeQRPreview` (default export) |
| `src/components/qr/CustomizeDownloadPanel.tsx` | 2011 | 15-tab customization + download | `CustomizeDownloadPanel` (default export) |

---

## 3. Component Tree & Render Hierarchy

```
<CustomizeQRApp>                          ← Orchestrator (src/components/qr/CustomizeQRApp.tsx)
  ├── <QRErrorBoundary>                   ← Class-based error boundary
  │     │
  │     ├── [step === 'choose-type']
  │     │     ├── <HeroHeader />          ← Title + subtitle + badge
  │     │     ├── <StepContent />
  │     │     │     ├── selectedCategoryId === null
  │     │     │     │     └── <CustomizeCategoryGrid />     ← Category grid + search
  │     │     │     └── selectedCategoryId !== null
  │     │     │           └── <CustomizeTypeList />         ← Type list + subcategory groups
  │     │     └── <Footer />             ← Privacy badge
  │     │
  │     ├── [step === 'enter-data']
  │     │     ├── <StepContent />
  │     │     │     ├── Desktop: Left 55% → <CustomizeDynamicForm />
  │     │     │     ├── Desktop: Right 45% → <CustomizeQRPreview />
  │     │     │     ├── Mobile: Full width → <CustomizeDynamicForm />
  │     │     │     └── Mobile: Bottom strip → <CustomizeQRPreview compact />
  │     │     └── <Footer />
  │     │
  │     └── [step === 'download']
  │           ├── <StepContent />
  │           │     ├── Desktop: Left 45% → <CustomizeQRPreview showcase />
  │           │     ├── Desktop: Right 55% → <CustomizeDownloadPanel />
  │           │     ├── Mobile: Top 40vh → <CustomizeQRPreview showcase />
  │           │     └── Mobile: Bottom scroll → <CustomizeDownloadPanel />
  │           └── <BottomActionBar />      ← Sticky mobile action bar
  │
  └── Hooks (inside CustomizeQRApp)
        ├── useKeyboardShortcuts()
        ├── useSessionPersistence()
        └── useLiveQRRegeneration()
```

### Layout Constants

| Step | Desktop Layout | Mobile Layout |
|------|---------------|---------------|
| `choose-type` | Scrollable, max-w-7xl, centered | Same, full width |
| `enter-data` | 55% form + 45% preview (side by side) | Full form + compact preview strip (max-h-220px) |
| `download` | 45% showcase + 55% controls (side by side) | 40vh showcase + scrollable controls below |

---

## 4. State Management — customize-store.ts

### Architecture

```typescript
import { create } from 'zustand';

export const useCustomizeStore = create<CustomizeState>((set, get) => ({
  ...initialCustomizeState,
  // All setters defined inline
}));
```

**Critical Rule:** `useShallow` MUST be used when subscribing to this store from components like `CustomizeQRPreview` and `CustomizeDownloadPanel` because they read 100+ fields. Without `useShallow`, every field change triggers a re-render of the entire component tree.

### Complete State Fields (100+ fields)

#### 4.1 Flow Control Fields

| Field | Type | Default | Purpose |
|-------|------|---------|---------|
| `step` | `AppStep` | `'choose-type'` | Current wizard step |
| `selectedCategoryId` | `number \| null` | `null` | Selected category ID |
| `selectedTypeId` | `number \| null` | `null` | Selected QR type ID |
| `searchQuery` | `string` | `''` | Search input for filtering types |

#### 4.2 Form Data Fields

| Field | Type | Default | Purpose |
|-------|------|---------|---------|
| `formData` | `Record<string, string>` | `{}` | Dynamic form field values |
| `encodedContent` | `string` | `''` | Final encoded QR string |

#### 4.3 QR Generation Result Fields

| Field | Type | Default | Purpose |
|-------|------|---------|---------|
| `qrDataUrl` | `string \| null` | `null` | Generated QR as data URL |
| `qrSvgString` | `string \| null` | `null` | Generated QR as SVG string |
| `qrGenerated` | `boolean` | `false` | Whether QR has been generated |
| `qrGenerating` | `boolean` | `false` | Loading state |
| `qrGenerationTime` | `number \| null` | `null` | Generation time in ms |
| `qrVersion` | `number \| null` | `null` | QR version number |
| `qrModuleCount` | `number \| null` | `null` | Module count (N×N) |
| `qrDataLength` | `number \| null` | `null` | Encoded data length in bytes |

#### 4.4 Download Settings Fields

| Field | Type | Default | Purpose |
|-------|------|---------|---------|
| `downloadFormat` | `'png' \| 'svg' \| 'pdf' \| 'eps' \| 'jpg' \| 'webp' \| 'png-transparent'` | `'png'` | Export format |
| `downloadSize` | `number` | `512` | Output size in pixels |
| `errorCorrectionLevel` | `'L' \| 'M' \| 'Q' \| 'H'` | `'H'` | ECC level (H for customize with logos) |
| `filename` | `string` | `'qrforge-custom-qr'` | Output filename |
| `includeDate` | `boolean` | `false` | Append date to filename |

#### 4.5 Basic Color Fields

| Field | Type | Default | Purpose |
|-------|------|---------|---------|
| `foregroundColor` | `string` | `'#000000'` | QR dot color |
| `backgroundColor` | `string` | `'#ffffff'` | QR background color |

#### 4.6 Dot/Module Style Fields (Tab: dots)

| Field | Type | Default | Range | Purpose |
|-------|------|---------|-------|---------|
| `dotStyle` | `DotStyle` | `'square'` | 42 options | Module shape |
| `dotSizeRatio` | `number` | `1.0` | 0.3–1.0 | Module size ratio |
| `dotGapSize` | `number` | `0.08` | 0–0.3 | Gap between modules |
| `dotCornerRadius` | `number` | `0.3` | 0–0.5 | Corner radius for rounded styles |

#### 4.7 Finder/Eye Pattern Fields (Tab: finder)

| Field | Type | Default | Range | Purpose |
|-------|------|---------|-------|---------|
| `finderStyle` | `FinderStyle` | `'square'` | 40 options | Outer finder pattern shape |
| `finderInnerStyle` | `FinderInnerStyle` | `'square'` | 20 options | Inner finder pattern shape |
| `finderScale` | `number` | `1.0` | 0.8–1.3 | Finder pattern scale |

#### 4.8 Foreground Gradient Fields (Tab: gradient)

| Field | Type | Default | Purpose |
|-------|------|---------|---------|
| `fgGradientEnabled` | `boolean` | `false` | Enable/disable |
| `fgGradientType` | `GradientType` | `'linear'` | linear/radial/conic/diamond/spiral |
| `fgGradientStartColor` | `string` | `'#4f46e5'` | Start color |
| `fgGradientEndColor` | `string` | `'#7c3aed'` | End color |
| `fgGradientAngle` | `number` | `135` | Angle in degrees (0–360) |
| `fgGradientMidColor` | `string \| null` | `null` | Optional mid-stop color |

#### 4.9 Background Gradient Fields (Tab: gradient)

| Field | Type | Default | Purpose |
|-------|------|---------|---------|
| `bgGradientEnabled` | `boolean` | `false` | Enable/disable |
| `bgGradientType` | `GradientType` | `'linear'` | linear/radial |
| `bgGradientStartColor` | `string` | `'#fef3c7'` | Start color |
| `bgGradientEndColor` | `string` | `'#ffffff'` | End color |

#### 4.10 Background Pattern Fields (Tab: bg-pattern)

| Field | Type | Default | Range | Purpose |
|-------|------|---------|-------|---------|
| `bgPattern` | `BackgroundPattern` | `'none'` | 10 options | Pattern type |
| `bgPatternColor` | `string` | `'#e5e7eb'` | — | Pattern color |
| `bgPatternOpacity` | `number` | `0.15` | 0–0.5 | Pattern opacity |
| `bgPatternScale` | `number` | `1.0` | 0.5–2.0 | Pattern scale |

#### 4.11 Logo Overlay Fields (Tab: logo)

| Field | Type | Default | Range | Purpose |
|-------|------|---------|-------|---------|
| `logoEnabled` | `boolean` | `false` | — | Enable/disable |
| `logoDataUrl` | `string \| null` | `null` | — | Base64 image data |
| `logoSize` | `number` | `20` | 5–35% | Logo size as % of QR |
| `logoPadding` | `number` | `6` | 0–20px | Padding around logo |
| `logoBgColor` | `string` | `'#ffffff'` | — | Background color behind logo |
| `logoRounded` | `boolean` | `true` | — | Rounded logo container |
| `logoBgShape` | `LogoBgShape` | `'rounded'` | 6 options | Container shape |
| `logoBorderEnabled` | `boolean` | `false` | — | Show border |
| `logoBorderColor` | `string` | `'#e5e7eb'` | — | Border color |
| `logoBorderWidth` | `number` | `2` | 1–6px | Border width |
| `logoOpacity` | `number` | `1.0` | 0.1–1.0 | Logo opacity |
| `logoShadowEnabled` | `boolean` | `false` | — | Drop shadow on logo |

#### 4.12 Frame/Border Fields (Tab: frame)

| Field | Type | Default | Range | Purpose |
|-------|------|---------|-------|---------|
| `frameEnabled` | `boolean` | `false` | — | Enable/disable |
| `frameStyle` | `FrameStyle` | `'rounded-pill-frame'` | 21 options | Frame template |
| `frameColor` | `string` | `'#1f2937'` | — | Frame fill color |
| `frameTextColor` | `string` | `'#ffffff'` | — | CTA text color |
| `frameText` | `string` | `'SCAN ME'` | max 30 chars | CTA text |
| `framePadding` | `number` | `16` | 4–32px | QR padding inside frame |
| `frameBorderWidth` | `number` | `3` | 1–8px | Frame border width |
| `frameCornerRadius` | `number` | `12` | 0–30px | Frame corner radius |

#### 4.13 Shadow Effect Fields (Tab: shadow-fx)

| Field | Type | Default | Range | Purpose |
|-------|------|---------|-------|---------|
| `shadowEnabled` | `boolean` | `false` | — | Enable/disable |
| `shadowColor` | `string` | `'rgba(0,0,0,0.25)'` | — | Shadow color |
| `shadowBlur` | `number` | `10` | 0–40px | Blur radius |
| `shadowOffsetX` | `number` | `4` | -20 to 20px | Horizontal offset |
| `shadowOffsetY` | `number` | `4` | -20 to 20px | Vertical offset |

#### 4.14 Glow Effect Fields (Tab: glow-fx)

| Field | Type | Default | Range | Purpose |
|-------|------|---------|-------|---------|
| `glowEnabled` | `boolean` | `false` | — | Enable/disable |
| `glowColor` | `string` | `'#10b981'` | — | Glow color |
| `glowIntensity` | `number` | `15` | 2–40px | Glow spread |
| `glowSpread` | `number` | `4` | 1–15px | Glow outer spread |

#### 4.15 Emboss Effect Fields (Tab: shadow-fx)

| Field | Type | Default | Range | Purpose |
|-------|------|---------|-------|---------|
| `embossEnabled` | `boolean` | `false` | — | Enable/disable |
| `embossDepth` | `number` | `2` | 1–5 | Emboss depth level |

#### 4.16 Noise Effect Fields (Tab: shadow-fx)

| Field | Type | Default | Range | Purpose |
|-------|------|---------|-------|---------|
| `noiseEnabled` | `boolean` | `false` | — | Enable/disable |
| `noiseIntensity` | `number` | `0.05` | 0.01–0.20 | Grain intensity |

#### 4.17 Style Template Fields (Tab: templates)

| Field | Type | Default | Purpose |
|-------|------|---------|---------|
| `activeTemplate` | `StyleTemplate \| null` | `null` | Currently applied template |

#### 4.18 Scannability Fields (Tab: scan-assure)

| Field | Type | Default | Purpose |
|-------|------|---------|---------|
| `scannabilityScore` | `number` | `100` | Estimated scan reliability (0–100) |
| `scannabilityResult` | `ScannabilityResult \| null` | `null` | Full jsQR verification result |

#### 4.19 Environment Simulator Fields (Tab: scan-assure)

| Field | Type | Default | Purpose |
|-------|------|---------|---------|
| `environmentMode` | `EnvironmentMode` | `'normal'` | normal/sunlight/dark-room |

#### 4.20 Advanced Export Fields (Tab: export-pro)

| Field | Type | Default | Range | Purpose |
|-------|------|---------|-------|---------|
| `exportScale` | `number` | `4` | 1x–10x | Resolution multiplier |
| `exportDPI` | `number` | `300` | 72/150/300/600 | Print density |
| `exportTransparentBg` | `boolean` | `false` | — | Transparent background |
| `exportAntiAlias` | `boolean` | `true` | — | Anti-aliasing toggle |

#### 4.21 Print Specification Fields (Tab: print-pro)

| Field | Type | Default | Range | Purpose |
|-------|------|---------|-------|---------|
| `printBleedEnabled` | `boolean` | `false` | — | 3mm bleed for print houses |
| `printBleedSize` | `number` | `3` | 1–10mm | Bleed size |
| `printCropMarks` | `boolean` | `false` | — | Show crop marks |
| `printSafeZone` | `boolean` | `false` | — | Show safe zone overlay |
| `printColorProfile` | `ColorProfile` | `'rgb'` | rgb/cmyk | Color profile |
| `printCmykWarning` | `boolean` | `false` | — | CMYK gamut warning |
| `printWhiteInkOpacity` | `number` | `0` | 0–1 | White ink underlay |
| `printEmbossPreview` | `boolean` | `false` | — | Emboss/deboss preview |

#### 4.22 Animation Fields (Tab: animate)

| Field | Type | Default | Range | Purpose |
|-------|------|---------|-------|---------|
| `animateEnabled` | `boolean` | `false` | — | Enable animation |
| `animateGradientRotation` | `boolean` | `false` | — | Gradient angle rotation |
| `animateGlowPulse` | `boolean` | `false` | — | Glow intensity oscillation |
| `animateLogoBounce` | `boolean` | `false` | — | Logo vertical bounce |
| `animateSpeed` | `number` | `3` | 1–5 | Animation speed |
| `animateFrames` | `number` | `30` | 10–60 | Number of GIF frames |
| `animateGenerating` | `boolean` | `false` | — | GIF generation loading |

#### 4.23 Undo/Redo Fields

| Field | Type | Default | Purpose |
|-------|------|---------|---------|
| `undoStack` | `HistoryEntry[]` | `[]` | Undo history (max 30) |
| `redoStack` | `HistoryEntry[]` | `[]` | Redo history (max 30) |

#### 4.24 Smart Palette Fields

| Field | Type | Default | Purpose |
|-------|------|---------|---------|
| `extractedColors` | `string[]` | `[]` | Colors extracted from logo |

#### 4.25 Copy/Paste Style Fields

| Field | Type | Default | Purpose |
|-------|------|---------|---------|
| `copiedStyle` | `Record<string, unknown> \| null` | `null` | Snapshot for paste |

#### 4.26 UI State Fields

| Field | Type | Default | Purpose |
|-------|------|---------|---------|
| `shortcutsEnabled` | `boolean` | `true` | Keyboard shortcuts on/off |
| `previewZoom` | `number` | `1.0` | Zoom level for preview |
| `showSizeEditor` | `boolean` | `false` | Size editor mode |
| `customizeTab` | `CustomizeTab` | `'dots'` | Active customization tab |

### Key Actions

| Action | Behavior |
|--------|----------|
| `setSelectedCategory(id)` | Sets category, clears selectedTypeId |
| `setSelectedType(id)` | Sets type, resolves categoryId from type data, clears formData/qrResult |
| `goBack()` | download→enter-data, enter-data→choose-type, choose-type with category→clear category |
| `resetAll()` | Resets to `initialCustomizeState` |
| `pushUndo()` | Captures snapshot of all UNDO_TRACKED_KEYS, pushes to undoStack, clears redoStack |
| `undo()` | Pops undoStack, applies snapshot, pushes current to redoStack |
| `redo()` | Pops redoStack, applies snapshot, pushes current to undoStack |
| `copyStyle()` | Captures snapshot of UNDO_TRACKED_KEYS into `copiedStyle` |
| `pasteStyle()` | Pushes undo, applies `copiedStyle` snapshot |
| `applySmartPalette(colors)` | Sets fg/bg colors from extracted palette, enables gradient |

### UNDO_TRACKED_KEYS (46 fields tracked for undo/redo)

```
dotStyle, dotSizeRatio, dotGapSize, dotCornerRadius,
finderStyle, finderInnerStyle, finderScale,
foregroundColor, backgroundColor,
fgGradientEnabled, fgGradientType, fgGradientStartColor, fgGradientEndColor,
fgGradientAngle, fgGradientMidColor,
bgGradientEnabled, bgGradientType, bgGradientStartColor, bgGradientEndColor,
bgPattern, bgPatternColor, bgPatternOpacity, bgPatternScale,
logoEnabled, logoSize, logoPadding, logoBgColor, logoRounded,
logoBgShape, logoBorderEnabled, logoBorderColor, logoBorderWidth,
logoOpacity, logoShadowEnabled,
frameEnabled, frameStyle, frameColor, frameTextColor, frameText,
framePadding, frameBorderWidth, frameCornerRadius,
shadowEnabled, shadowColor, shadowBlur, shadowOffsetX, shadowOffsetY,
glowEnabled, glowColor, glowIntensity, glowSpread,
embossEnabled, embossDepth, noiseEnabled, noiseIntensity
```

---

## 5. Custom Renderer Engine — qr-custom-renderer.ts

### Architecture

The custom renderer is a **5506-line Canvas-based engine** that draws QR codes module-by-module with custom shapes, gradients, effects, and frames.

### Key Functions

| Function | Signature | Purpose |
|----------|-----------|---------|
| `generateCustomQR` | `(options: CustomQROptions) → Promise<CustomQRResult>` | Main entry: generates QR data URL |
| `generateCustomQROnCanvas` | `(options: CustomQROptions) → Promise<HTMLCanvasElement>` | Returns raw canvas (for frame injection) |
| `downloadCustomPNG` | `(options: CustomQROptions & { filename }) → Promise<void>` | Downloads as PNG |
| `copyCustomToClipboard` | `(options: CustomQROptions) → Promise<boolean>` | Copies to clipboard |
| `applyStyleTemplate` | `(template: StyleTemplate, setFn) → void` | Applies preset to store |
| `generateFramedQR` | `(qrCanvas, template, frameColor, bgColor, textColor, text) → Promise<string>` | Injects QR into SVG frame |
| `rasterizeSvgToCanvas` | `(svgString, size) → Promise<HTMLCanvasElement>` | Converts SVG to canvas |
| `isSvgTemplateFrame` | `(frameStyle: string) → boolean` | Checks if frame uses SVG template |

### CustomQROptions Interface (45+ fields)

```typescript
export interface CustomQROptions {
  data: string;
  errorCorrectionLevel: 'L' | 'M' | 'Q' | 'H';
  size: number;
  foregroundColor: string;
  backgroundColor: string;
  dotStyle: DotStyle;
  dotSizeRatio: number;
  dotGapSize: number;
  dotCornerRadius: number;
  finderStyle: FinderStyle;
  finderInnerStyle: FinderInnerStyle;
  finderScale: number;
  fgGradientEnabled: boolean;
  fgGradientType: GradientType;
  fgGradientStartColor: string;
  fgGradientEndColor: string;
  fgGradientAngle: number;
  fgGradientMidColor: string | null;
  bgGradientEnabled: boolean;
  bgGradientType: GradientType;
  bgGradientStartColor: string;
  bgGradientEndColor: string;
  bgPattern: BackgroundPattern;
  bgPatternColor: string;
  bgPatternOpacity: number;
  bgPatternScale: number;
  logoEnabled: boolean;
  logoDataUrl: string | null;
  logoSize: number;
  logoPadding: number;
  logoBgColor: string;
  logoRounded: boolean;
  logoBgShape: LogoBgShape;
  logoBorderEnabled: boolean;
  logoBorderColor: string;
  logoBorderWidth: number;
  logoOpacity: number;
  logoShadowEnabled: boolean;
  frameEnabled: boolean;
  frameStyle: FrameStyle;
  frameColor: string;
  frameTextColor: string;
  frameText: string;
  framePadding: number;
  frameBorderWidth: number;
  frameCornerRadius: number;
  shadowEnabled: boolean;
  shadowColor: string;
  shadowBlur: number;
  shadowOffsetX: number;
  shadowOffsetY: number;
  glowEnabled: boolean;
  glowColor: string;
  glowIntensity: number;
  glowSpread: number;
  embossEnabled: boolean;
  embossDepth: number;
  noiseEnabled: boolean;
  noiseIntensity: number;
  // Optional rendering hints
  animateGradientRotation?: boolean;
  animateGlowPulse?: boolean;
  animateLogoBounce?: boolean;
  animateSpeed?: number;
  animateFrames?: number;
  bleedSize?: number;
  cropMarks?: boolean;
  safeZone?: boolean;
  dpi?: number;
  transparentBg?: boolean;
  antiAlias?: boolean;
  colorProfile?: 'rgb' | 'cmyk';
  embossPreview?: boolean;
  whiteInkOpacity?: number;
  previewMode?: boolean;  // true = 2x render, skip noise
}
```

### Rendering Pipeline (Step-by-Step)

```
1. QR Data Generation
   └── QRCode.create(data, { errorCorrectionLevel })
       → Returns { modules, version }

2. Canvas Setup
   └── Calculate module size from options.size / moduleCount
   └── Apply RENDER_SCALE (4x for export, 2x for preview)
   └── Create offscreen canvas

3. Background Rendering
   └── If bgGradientEnabled → draw gradient fill
   └── Else → draw solid backgroundColor
   └── If bgPattern !== 'none' → draw pattern overlay

4. Module Drawing (the core loop)
   └── For each module (row, col):
       ├── Skip if in quiet zone
       ├── Skip if in finder pattern region (drawn separately)
       ├── Determine if module is dark (data module)
       └── Call drawModule(ctx, row, col, moduleSize, dotStyle, ...)

5. Finder Pattern Drawing
   └── For each of 3 finder patterns (top-left, top-right, bottom-left):
       ├── Draw outer ring with finderStyle
       ├── Draw inner separator (background color)
       └── Draw inner core with finderInnerStyle

6. Logo Overlay
   └── If logoEnabled && logoDataUrl:
       ├── Calculate logo area (center, size from logoSize%)
       ├── Draw background shape (logoBgShape)
       ├── Draw border if logoBorderEnabled
       ├── Draw logo image with logoOpacity
       └── Apply shadow if logoShadowEnabled

7. Post-Processing Effects
   └── If shadowEnabled → apply CSS shadow to canvas
   └── If glowEnabled → apply CSS glow to canvas
   └── If embossEnabled → apply emboss filter
   └── If noiseEnabled → add grain overlay

8. Frame Injection (if frameEnabled && isSvgTemplateFrame)
   └── Generate raw QR canvas (steps 1-7)
   └── Convert canvas → base64 image
   └── Inject into SVG template via generateFramedQR()
   └── Rasterize SVG back to canvas

9. Output
   └── canvas.toDataURL('image/png') → dataUrl
   └── Return { success: true, dataUrl }
```

### Module Shape Drawing Functions

Each of the 42 dot styles has a custom Canvas2D drawing path:

| Category | Styles | Drawing Method |
|----------|--------|----------------|
| **Basic** | square, rounded, circle, diamond, dot | Simple geometric shapes |
| **Polygonal** | hexagon, octagon, pentagon, triangle | Multi-point polygon paths |
| **Symbolic** | star, cross, heart, leaf, arrow, drop, clover, kite | Bezier curves + custom paths |
| **Decorative** | flower, gear, crystal, wave, pixel | Complex multi-element paths |
| **Outline** | square-outline, circle-outline, diamond-outline, star-outline, heart-outline, hexagon-outline | Stroke-only variants |
| **Multi-point Stars** | star-4, star-6, star-8 | Variable-point star paths |
| **Abstract** | asterisk, spiral, pin, crescent, capsule, squircle, teardrop, parallelogram, zigzag, dots-grid | Specialized paths |
| **Rounded** | rounded-extra | Extra-rounded rectangle |

### Finder Pattern Drawing (40 styles × 3 positions)

The renderer detects finder pattern regions using coordinate math:
```
top-left: row < 7 && col < 7
top-right: row < 7 && col >= moduleCount - 7
bottom-left: row >= moduleCount - 7 && col < 7
```

Each finder style draws:
1. **Outer ring** (7×7 area) with `finderStyle` shape
2. **Inner separator** (5×5 area) in background color  
3. **Inner core** (3×3 area) with `finderInnerStyle` shape

Composite finder styles (e.g., `square-circle`) use different shapes for outer vs inner.

---

## 6. SVG Frame Template System — qr-frame-templates.ts

### Architecture

Each frame is a raw SVG string with:
- CSS classes: `.frame-color`, `.background-color`, `.text-color`
- Placeholder comments: `<!-- QR_PLACEHOLDER -->` and `<!-- TEXT_PLACEHOLDER -->`
- ViewBox definitions for QR area and text area

### Template Interface

```typescript
export interface QRFrameTemplate {
  id: string;                    // Matches FrameStyle type values
  name: string;                  // Display name
  svgTemplate: string;           // Raw SVG with placeholders
  qrViewBox: { x, y, width, height };  // Where QR goes
  textViewBox: { x, y, width, height }; // Where CTA text goes
}
```

### Frame Categories (21 templates)

**Modern (7):**
1. `rounded-pill-frame` — Rounded pill with bottom CTA
2. `top-banner-frame` — Bold top banner with CTA
3. `pointed-tooltip-frame` — Speech bubble with pointer
4. `badge-circle-frame` — Circular badge design
5. `neon-glow-frame` — Neon glow border
6. `smartphone-frame` — Phone-shaped frame
7. `ticket-stub-frame` — Ticket with perforation

**Themed (8):**
8. `gift-tag-frame` — Gift tag shape
9. `price-tag-frame` — Price tag shape
10. `certificate-frame` — Certificate border
11. `eco-leaf-frame` — Leaf decoration
12. `medical-cross-frame` — Medical cross
13. `shield-trust-frame` — Shield shape
14. `wave-liquid-frame` — Wavy border
15. `minimal-dashed-frame` — Dashed border

**Professional (6):**
16. `bottom-frame` — Bottom bar with text
17. `bubble-frame` — Chat bubble
18. `bottom-tooltip-frame` — Bottom speech bubble
19. `video-frame` — Video player frame
20. `letter-frame` — Letter/envelope
21. `takeaway-frame` — Takeout box

### Frame Rendering Pipeline

```
1. Generate raw QR canvas (no frame) → canvas
2. Convert canvas → base64 PNG data URL
3. Find SVG template by frameStyle id
4. Replace CSS class colors:
   .frame-color { fill: DEFAULT } → fill: frameColor
   .background-color { fill: DEFAULT } → fill: backgroundColor  
   .text-color { fill: DEFAULT } → fill: frameTextColor
5. Replace <!-- QR_PLACEHOLDER --> with:
   <image href="{base64DataUrl}" x="{qrViewBox.x}" y="{qrViewBox.y}" 
          width="{qrViewBox.width}" height="{qrViewBox.height}" />
6. Replace <!-- TEXT_PLACEHOLDER --> with:
   <text x="{textViewBox.x}" y="{textViewBox.y}" ...>{frameText}</text>
7. Rasterize final SVG → canvas via rasterizeSvgToCanvas()
8. Return canvas for download or preview
```

---

## 7. Visual Utilities — qr-visual-utils.ts

### Piecewise-Linear Size Scaling

The visual size of QR in preview doesn't scale linearly with pixel count. Instead, it uses anchor points:

```
64px  → 18% visual
256px → 25% visual (S preset)
512px → 35% visual (M preset)
1024px → 48% visual (L preset)
1536px → 60% visual (XL preset)
2048px → 74% visual (2K preset)
3840px → 92% visual (4K preset)
```

Between anchor points, linear interpolation is used.

### Key Functions

| Function | Purpose |
|----------|---------|
| `downloadSizeToVisualFraction(size)` | px → 0-1 fraction |
| `visualFractionToDownloadSize(fraction)` | 0-1 fraction → px |
| `downloadSizeToVisualPercent(size)` | px → percentage string |
| `downloadSizeToVisualPixels(size, containerSize)` | px → visual px in container |
| `visualPixelsToDownloadSize(visualSize, containerSize)` | visual px → px |
| `getSizeLabel(size)` | Returns { label: 'S/M/L/XL/2K/4K', desc: 'Small/Medium/...' } |
| `pxToMm(px, dpi)` | Convert pixels to millimeters |
| `mmToPx(mm, dpi)` | Convert millimeters to pixels |
| `mmToBoxPercent(mm)` | mm → percentage for box size selector |
| `boxPercentToMm(percent)` | percentage → mm |
| `calculateScanDistance(moduleCount, printSizeMM)` | Max scan distance in cm |
| `getPrintSizeCategory(mm)` | 'tiny'/'small'/'medium'/'large'/'xlarge' |

---

## 8. QR Type System — qr-types.ts & qr-categories.ts

### Scale
- **1,469 QR types** across **39 categories**
- File is **13,769 lines** — lazy-loaded via getter functions

### QRType Interface

```typescript
export interface QRType {
  id: number;
  name: string;
  icon: string;
  description: string;
  categoryId: number;
  subcategory?: string;
  popular?: boolean;
  active?: boolean;
  fields: FormField[];
  encode: (data: Record<string, string>) => string;
}
```

### FormField Interface

```typescript
export interface FormField {
  name: string;
  label: string;
  type: 'text' | 'textarea' | 'select' | 'email' | 'tel' | 'url' | 'password' | 'number' | 'color' | 'checkbox';
  placeholder?: string;
  required?: boolean;
  options?: { value: string; label: string }[];
  defaultValue?: string;
  validation?: {
    pattern?: string;
    min?: number;
    max?: number;
    minLength?: number;
    maxLength?: number;
    custom?: (value: string) => string | null;
  };
}
```

### Key Getter Functions

| Function | Purpose |
|----------|---------|
| `getTypeById(id)` | Get single type by ID |
| `getTypesByCategory(categoryId)` | All types in a category |
| `searchTypes(query)` | Fuzzy search across all types |
| `isCategoryActive(categoryId)` | Whether category has active types |
| `getActivePopularTypes()` | All popular+active types |

### Category Structure

```typescript
export const CATEGORIES = [
  { id: 1, name: 'URL & Links', icon: '🔗', description: '...', typeCount: 45, active: true },
  { id: 2, name: 'vCard & Contacts', icon: '👤', description: '...', typeCount: 32, active: true },
  // ... 39 categories total
];
```

---

## 9. Validation — qr-validation.ts

```typescript
export function validateQRContent(content: string): { valid: boolean; error?: string }
```

Validates that the encoded content:
- Is not empty
- Does not exceed QR code maximum capacity (4296 alphanumeric characters for Version 40-L)

---

## 10. UI Component: CustomizeQRApp.tsx (Orchestrator)

### Structure (780 lines)

| Section | Lines | Purpose |
|---------|-------|---------|
| `QRErrorBoundary` | 30-89 | Class-based error boundary with Try Again/Start Over |
| `HeroHeader` | 92-123 | Title + subtitle + premium badge |
| `StepContent` | 127-213 | Step-based content router |
| `Footer` | 218-260 | Privacy footer with badge |
| `BottomActionBar` | 264-368 | Mobile sticky action bar |
| `useKeyboardShortcuts` | 372-422 | Keyboard shortcut handler |
| `useSessionPersistence` | 426-530 | Session save/restore |
| `useLiveQRRegeneration` | 537-743 | Live QR update on settings change |
| `CustomizeQRApp` | 747-780 | Main export |

### Step Content Layout Matrix

| Step | Element | Desktop | Mobile |
|------|---------|---------|--------|
| choose-type (no category) | HeroHeader + CategoryGrid + Footer | Scrollable, max-w-7xl | Same |
| choose-type (category selected) | TypeList + Footer | Scrollable, max-w-7xl | Same |
| enter-data | DynamicForm (55%) + QRPreview (45%) | Flex row | Column + compact preview |
| download | QRPreview showcase (45%) + DownloadPanel (55%) | Flex row | Column (40vh + scroll) |

### BottomActionBar Behavior

- Only visible on **mobile** (`lg:hidden`)
- Only in **download** step when QR is generated
- Uses IntersectionObserver to detect when download button is off-screen
- Shows Copy + Download buttons in a sticky bottom bar

---

## 11. UI Component: CustomizeCategoryGrid.tsx

### Features (393 lines)
- **Search bar** with clear button
- **Popular Types** horizontal scroll (using `getActivePopularTypes()`)
- **Recently Used** from `localStorage('qrforge-recent-types')` (max 10, shows 5)
- **Category Grid** with 2-5 columns (responsive)
- **Search Results** with category badges
- **Sticky header** with search bar + popular types
- **Inactive categories** shown dimmed with "Soon" badge

### Animation Variants
- `gridContainerVariants` — Staggered children (0.03s delay)
- `gridItemVariants` — Spring animation (opacity + y + scale)
- `searchResultVariants` — Slide-in from left with index-based delay

### Subcomponents
- `PopularTypePill` — Horizontal scrollable pill button
- `CategoryCard` — Grid card with icon, name, type count, active badge
- `SearchResultItem` — Full-width search result with icon + category badge

---

## 12. UI Component: CustomizeTypeList.tsx

### Features (306 lines)
- **Back to categories** button
- **Category description** text
- **Subcategory grouping** with headers and dividers
- **Search mode** with cross-category results
- **Inactive category** "Coming Soon" panel with type count

### Subcomponents
- `TypeCard` — Type button with icon, name, popular badge, description
- `SearchResultItem` — Search result with category icon badge

---

## 13. UI Component: CustomizeDynamicForm.tsx

### Features (~1200 lines)
- **Dynamic field rendering** based on `QRType.fields`
- **Real-time QR generation** on field changes (debounced 300ms)
- **Field validation** with error messages
- **Password field** toggle (show/hide)
- **Image upload** for types that need images
- **Collapsible sections** for advanced fields
- **Generate button** with Ctrl+Enter shortcut
- **Back button** to return to type selection

### Field Type Rendering Map

| Field Type | Component | Special Behavior |
|-----------|-----------|-----------------|
| `text` | `<Input type="text">` | — |
| `textarea` | `<Textarea>` | — |
| `email` | `<Input type="email">` | Email validation |
| `tel` | `<Input type="tel">` | Phone validation |
| `url` | `<Input type="url">` | URL validation |
| `password` | `<Input>` + eye toggle | Show/hide toggle |
| `number` | `<Input type="number">` | Min/max validation |
| `select` | `<Select>` | Options from field.options |
| `color` | `<Input type="color">` | Color picker |
| `checkbox` | `<Checkbox>` | — |

### QR Generation Flow (inside form)

```
1. User fills form fields → formData updates in store
2. Debounced (300ms) effect triggers
3. Calls selectedType.encode(formData) → encoded string
4. Calls generateCustomQR(options) → dataUrl
5. Updates store: setQRResult({ dataUrl, ... })
6. Preview component picks up new dataUrl via subscription
```

---

## 14. UI Component: CustomizeQRPreview.tsx

### Features (1227 lines)
- **Live QR preview** with real-time updates
- **Draggable size handles** (8 positions: 4 corners + 4 edges)
- **Scannability score** circle (SVG-based)
- **Environment simulator** filters (brightness/saturation/contrast)
- **QR info badges** (version, modules, size, scan distance)
- **Zoom controls** (+/- buttons)
- **Drag-to-resize** with `PrintSizeSelector` integration
- **Showcase mode** (gradient background, larger display)
- **Compact mode** (for mobile bottom strip)

### Subcomponents
- `ScannabilityCircle` — SVG circular progress with score number
- `EnvironmentToggles` — 3-button toggle (Normal/Sunlight/Dark)
- `PrintSizeSelector` — Interactive canvas with draggable handles

### Scannability Engine (inside preview)

```
1. Generate QR → get canvas data URL
2. Create offscreen canvas, draw QR
3. Get ImageData from canvas
4. Pass to jsQR.decode() with attemptBoth inversion
5. If jsQR succeeds:
   → score = 100, scannable = true
6. If jsQR fails:
   → Call estimateScannability() with heuristics:
     - Base score from ECC level (L:85, M:90, Q:95, H:100)
     - Logo penalty (-25 if >30%, -10 if >20%)
     - Contrast penalty (-30 if <0.3, -15 if <0.5)
     - Complex dot style penalty (-10)
     - Gradient penalty (-5)
7. Update store: setScannabilityScore(), setScannabilityResult()
```

### Environment Filter CSS

| Mode | Filter |
|------|--------|
| Normal | `none` |
| Sunlight | `brightness(1.5) saturate(0.6) contrast(0.85)` |
| Dark Room | `brightness(0.5) contrast(1.3)` |

---

## 15. UI Component: CustomizeDownloadPanel.tsx

### Features (2011 lines)
- **15-tab customization panel** with animated tab switching
- **Download settings** (format, size, ECC, filename)
- **Action buttons** (Download, Copy, Share, Print, Save)
- **Logo upload** with file validation (5MB max, image/* only)
- **Smart palette extraction** from uploaded logos
- **Style templates** (30 presets)
- **Undo/Redo** buttons
- **Copy/Paste style** buttons
- **Share link generation** (LZ-String compressed URL)

### Tab Bar Configuration

```typescript
const TAB_CONFIG = [
  { key: 'dots',       label: 'Dots',      icon: <Grid3X3 /> },
  { key: 'finder',     label: 'Eyes',      icon: <Eye /> },
  { key: 'colors',     label: 'Colors',    icon: <Droplets /> },
  { key: 'gradient',   label: 'Gradient',  icon: <Layers /> },
  { key: 'bg-pattern', label: 'Pattern',   icon: <Paintbrush /> },
  { key: 'logo',       label: 'Logo',      icon: <ImagePlus /> },
  { key: 'frame',      label: 'Frame',     icon: <Frame /> },
  { key: 'shadow-fx',  label: 'Shadow',    icon: <Sun /> },
  { key: 'glow-fx',    label: 'Glow',      icon: <Sparkles /> },
  { key: 'templates',  label: 'Templates', icon: <Crown /> },
  { key: 'scan-assure',label: 'Scan',      icon: <ScanLine /> },
  { key: 'animate',    label: 'Animate',   icon: <Zap /> },
  { key: 'print-pro',  label: 'Print',     icon: <Printer /> },
  { key: 'export-pro', label: 'Export',    icon: <FileOutput /> },
  { key: 'shortcuts',  label: 'Keys',      icon: <Monitor /> },
];
```

### Download Flow

```
1. User clicks Download PNG
2. If frame enabled + SVG template frame:
   a. generateCustomQROnCanvas(options) → raw QR canvas
   b. generateFramedQR(canvas, template, ...) → SVG string
   c. rasterizeSvgToCanvas(svg, downloadSize * 2) → final canvas
   d. canvas.toBlob() → download via <a> element
3. Else (no frame):
   a. downloadCustomPNG({ ...options, filename }) → direct download
4. Show toast success/error
```

---

## 16. 15-Tab Customization System — Complete Reference

### Tab 1: Dots (42 styles + 3 sliders)

**UI Elements:**
- `StyleButtonGrid<DotStyle>` — 42 style buttons in 5 columns
- `dotSizeRatio` slider (0.3–1.0)
- `dotGapSize` slider (0–0.3)
- `dotCornerRadius` slider (0–0.5)

**Style List:**
square, rounded, circle, diamond, dot, star, cross, heart, hexagon, triangle, leaf, arrow, drop, clover, kite, octagon, pentagon, flower, gear, crystal, wave, pixel, rounded-extra, square-outline, circle-outline, diamond-outline, star-outline, heart-outline, hexagon-outline, star-4, star-6, star-8, asterisk, spiral, pin, crescent, capsule, squircle, teardrop, parallelogram, zigzag, dots-grid

### Tab 2: Eyes / Finder (40 styles + 20 inner styles + 1 slider)

**UI Elements:**
- `StyleButtonGrid<FinderStyle>` — 40 outer finder style buttons
- `StyleButtonGrid<FinderInnerStyle>` — 20 inner finder style buttons
- `finderScale` slider (0.8–1.3)

### Tab 3: Colors (16 presets + 2 color pickers)

**UI Elements:**
- 16 color palette presets (each sets fg + bg)
- `foregroundColor` color picker
- `backgroundColor` color picker

**Color Presets:**
Classic, Navy, Forest, Ruby, Violet, Tangerine, Sky, Rose, Amber, Slate, Dark, Galaxy, Matrix, Cyber, Lavender, Emerald

### Tab 4: Gradient (FG gradient + BG gradient)

**FG Gradient:**
- Enable/disable switch
- Type selector (linear/radial/conic/diamond/spiral)
- Start color picker
- End color picker
- Angle slider (0–360)
- Optional mid-color

**BG Gradient:**
- Enable/disable switch
- Type selector (linear/radial)
- Start color picker
- End color picker
- Live gradient preview bar

### Tab 5: Pattern (10 types + 3 sliders)

**UI Elements:**
- `StyleButtonGrid<BackgroundPattern>` — 10 pattern buttons
- `bgPatternColor` color picker
- `bgPatternOpacity` slider (0–0.5)
- `bgPatternScale` slider (0.5–2.0)

**Pattern Types:**
none, dots, lines, grid, diagonal, crosshatch, noise, geometric, wave, radial-burst

### Tab 6: Logo (Upload + 10 controls)

**UI Elements:**
- Enable/disable switch
- File upload button (hidden input, 5MB max)
- Logo preview with delete
- `logoSize` slider (5–35%)
- `logoPadding` slider (0–20px)
- `logoBgShape` selector (6 shapes: rounded, circle, square, hexagon, diamond, shield)
- `logoBgColor` color picker
- `logoBorderEnabled` switch + `logoBorderColor` + `logoBorderWidth` slider (1–6px)
- `logoOpacity` slider (0.1–1.0)
- `logoShadowEnabled` switch

### Tab 7: Frame (21 SVG templates + 7 controls)

**UI Elements:**
- Enable/disable switch
- Frame selector grouped by category (Modern/Themed/Professional)
  - Each frame shows SVG preview thumbnail
- `frameColor` color picker
- `frameTextColor` color picker
- `backgroundColor` color picker (affects QR background inside frame)
- `frameText` input (max 30 chars)
- `framePadding` slider (4–32px)
- `frameBorderWidth` slider (1–8px)
- `frameCornerRadius` slider (0–30px)

### Tab 8: Shadow (Drop shadow + Emboss + Noise)

**Drop Shadow:**
- Enable/disable switch
- `shadowColor` color picker
- `shadowBlur` slider (0–40px)
- `shadowOffsetX` slider (-20 to 20px)
- `shadowOffsetY` slider (-20 to 20px)

**Emboss Effect:**
- Enable/disable switch
- `embossDepth` slider (1–5)

**Noise/Grain Effect:**
- Enable/disable switch
- `noiseIntensity` slider (0.01–0.20)

### Tab 9: Glow

**UI Elements:**
- Enable/disable switch
- `glowColor` color picker
- `glowIntensity` slider (2–40px)
- `glowSpread` slider (1–15px)

### Tab 10: Templates (30 presets)

**UI Elements:**
- 30 template buttons in 5 columns (emoji + label + description)
- Active template badge
- Clear template button

**Template Presets:**
classic, modern, elegant, playful, corporate, neon, retro, minimal, luxury-gold, dark-mode, pastel-dream, sunset, ocean-deep, forest, candy, cyberpunk, art-deco, vintage, tech-blue, rose-gold, matte, glassmorphism, gradient-pop, monochrome, earth-tone, rainbow, galaxy, marble, wood, watercolor

### Tab 11: Scan Assurance

**UI Elements:**
- Scannability score display (large number, color-coded)
- Score interpretation text
- Warning list (from jsQR verification)
- Environment simulator (3 buttons: Normal/Sunlight/Dark Room)
- Tips section (5 bullet points)

### Tab 12: Animate (GIF Export)

**UI Elements:**
- Info card explaining animated QR export
- 3 animation effect toggles:
  - Gradient Rotation
  - Glow Pulse
  - Logo Bounce
- `animateSpeed` slider (1–5, Slow to Fast)
- `animateFrames` slider (10–60 frames)
- Generate GIF button

### Tab 13: Print Pro

**UI Elements:**
- Info card explaining professional print settings
- Bleed & Trim section:
  - `printBleedEnabled` switch + `printBleedSize` slider (1–10mm)
  - `printCropMarks` switch
  - `printSafeZone` switch
- Color Profile selector (RGB/CMYK)
- CMYK warning (shows when neon colors selected)
- `printWhiteInkOpacity` slider (0–1) for transparent stickers
- `printEmbossPreview` switch for engraving simulation
- Download Print-Ready PNG button

### Tab 14: Export Pro

**UI Elements:**
- Resolution Scale selector (1x/2x/4x/6x/8x/10x)
  - Shows output size: e.g., "2048×2048px"
- DPI selector (72 Web / 150 Draft / 300 Print / 600 Pro)
- `exportTransparentBg` switch
- `exportAntiAlias` switch
- Download SVG button (infinite quality)
- Share Design Link (LZ-String compressed URL)
  - Read-only input + copy button

### Tab 15: Shortcuts

**UI Elements:**
- `shortcutsEnabled` switch
- 16 keyboard shortcut key-value pairs
- Copy Style button
- Paste Style button (disabled if no copied style)
- Undo button (disabled if no undo history)
- Redo button (disabled if no redo history)

---

## 17. Data Flow: End-to-End Pipeline

```
┌─────────────────────────────────────────────────────────────────────┐
│ Step 1: CHOOSE TYPE                                                 │
│                                                                     │
│ CustomizeCategoryGrid                                               │
│   → user clicks category → setSelectedCategory(id)                  │
│   → CustomizeTypeList renders                                       │
│   → user clicks type → setSelectedType(id) + setStep('enter-data')  │
│   → type saved to localStorage('qrforge-recent-types')              │
└──────────────────────────┬──────────────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────────────┐
│ Step 2: ENTER DATA                                                  │
│                                                                     │
│ CustomizeDynamicForm                                                │
│   → renders fields from selectedType.fields                         │
│   → user fills form → updateFormField(name, value)                  │
│   → debounced 300ms → selectedType.encode(formData)                 │
│   → setEncodedContent(encodedString)                                │
│   → generateCustomQR(options) → setQRResult({ dataUrl, ... })      │
│                                                                     │
│ CustomizeQRPreview (side panel / compact strip)                     │
│   → subscribes to qrDataUrl via useShallow                          │
│   → renders <img src={qrDataUrl}> with environment filter           │
│   → runs jsQR scannability check on data URL                        │
│   → displays ScannabilityCircle + info badges                       │
└──────────────────────────┬──────────────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────────────┐
│ Step 3: DOWNLOAD & CUSTOMIZE                                        │
│                                                                     │
│ CustomizeQRPreview (showcase mode)                                   │
│   → Large QR display with gradient background                       │
│   → Environment filter overlay                                      │
│   → Draggable size handles                                          │
│                                                                     │
│ CustomizeDownloadPanel                                              │
│   → 15-tab customization UI                                         │
│   → Any setting change → pushUndo() + setter                        │
│   → useLiveQRRegeneration() detects changes                         │
│   → Debounced 150ms → regenerateCustomQR(options) → setQRResult    │
│   → Preview updates silently (no blink)                             │
│                                                                     │
│ Download Actions:                                                   │
│   → PNG: downloadCustomPNG() or frame pipeline                      │
│   → SVG: handleDownloadSVG()                                        │
│   → Print-Ready: handleDownloadPrintReady()                         │
│   → Copy: copyCustomToClipboard()                                   │
│   → Share: navigator.share() or clipboard fallback                  │
│   → Print: window.open() + print()                                  │
│   → GIF: handleGenerateGIF()                                        │
│   → Save: localStorage('qrforge-history')                           │
└─────────────────────────────────────────────────────────────────────┘
```

---

## 18. Live Preview Pipeline

### Location: `useLiveQRRegeneration()` hook in CustomizeQRApp.tsx

### How It Works

1. **Subscription**: The hook subscribes to 55+ individual store fields using `useCustomizeStore((s) => s.fieldName)` selectors
2. **Trigger**: When ANY visual setting changes, the `useEffect` dependency array fires
3. **Guard**: Only runs when `step === 'download' && qrGenerated && encodedContent`
4. **Debounce**: 150ms timeout to avoid rapid regeneration during slider dragging
5. **Render**: Uses `requestAnimationFrame` for frame-aligned rendering
6. **No Blink**: Does NOT call `setQRGenerating(true)` — the existing QR stays visible until silently replaced
7. **Preview Mode**: Sets `previewMode: true` in options → uses 2x render scale instead of 4x, skips noise effect

### Frame Handling in Live Preview

When a frame is enabled and uses an SVG template:

```
1. generateCustomQR(options) → raw QR data URL
2. Load data URL as Image
3. Draw Image onto offscreen canvas
4. generateFramedQR(canvas, template, ...) → SVG string
5. rasterizeSvgToCanvas(svg, 400px) → final canvas
6. canvas.toDataURL('image/png') → framed preview
7. setQRResult({ dataUrl: framedPreview })
```

### Critical: No `setQRGenerating(true)` in Live Hooks

From the codebase's memory.md: "No setQRGenerating(true) in live hooks — causes blink popup." The existing QR image remains visible until the new one is ready, then swaps instantly.

---

## 19. Undo/Redo System

### Architecture

- **Max depth**: 30 entries
- **Tracked fields**: 46 fields (all visual customization, NOT flow/form data)
- **Snapshot format**: `{ timestamp: number, snapshot: Record<string, unknown> }`

### Operations

| Action | What Happens |
|--------|--------------|
| `pushUndo()` | Captures current values of UNDO_TRACKED_KEYS → pushes to undoStack → clears redoStack |
| `undo()` | Captures current state → pushes to redoStack → pops undoStack → applies snapshot |
| `redo()` | Captures current state → pushes to undoStack → pops redoStack → applies snapshot |
| `canUndo()` | `undoStack.length > 0` |
| `canRedo()` | `redoStack.length > 0` |

### Automatic Undo Push Points

Undo is automatically pushed before:
- Applying a style template (`handleApplyTemplate`)
- Selecting a frame style (in `renderFrameTab`)

Manual undo push is available via the `pushUndo()` action.

---

## 20. Session Persistence

### Location: `useSessionPersistence()` hook in CustomizeQRApp.tsx

### Save Behavior
- Subscribes to store changes via `useCustomizeStore.subscribe()`
- Serializes a subset of fields to JSON
- Debounced 300ms to avoid jank during rapid interactions
- Skips write if serialized string matches last saved string
- Saves to `sessionStorage('qrforge-customize-session')`

### Saved Fields (subset — not all 100+ fields)

```typescript
{
  step, selectedCategoryId, selectedTypeId, formData,
  downloadFormat, downloadSize, errorCorrectionLevel,
  filename, includeDate, encodedContent,
  foregroundColor, backgroundColor,
  dotStyle, finderStyle,
  fgGradientEnabled, logoEnabled, frameEnabled, shadowEnabled
}
```

### Restore Behavior
- Runs once on mount (`hasRestored` ref prevents double-restore)
- Only restores if store is still at initial state (`step === 'choose-type' && selectedTypeId === null`)
- Validates that restored typeId still exists (type may have been removed after code update)
- Invalid states are cleared gracefully

---

## 21. Keyboard Shortcuts System

### Location: `useKeyboardShortcuts()` hook in CustomizeQRApp.tsx

### Shortcuts

| Shortcut | Action | Context |
|----------|--------|---------|
| `Ctrl+Enter` | Click Generate button | Any step |
| `Ctrl+S` | Click Download button | Download step + QR generated |
| `Ctrl+C` | Click Copy button | Download step + QR generated (only if no text selected) |
| `Escape` | Go back (goBack) | Any step |
| `/` | Focus search input | Choose-type step |
| `Ctrl+Z` | Undo | When shortcutsEnabled |
| `Ctrl+Y` | Redo | When shortcutsEnabled |
| `1-9, 0` | Switch to tab 1-10 | When shortcutsEnabled |
| `E` | Switch to Export tab | When shortcutsEnabled |
| `S` | Save to History | When shortcutsEnabled |
| `Ctrl+C` | Copy Style | When shortcutsEnabled |
| `Ctrl+V` | Paste Style | When shortcutsEnabled |

### Guard: Input Focus
Shortcuts are suppressed when the user is typing in INPUT, TEXTAREA, or SELECT elements (except Ctrl+Enter which works everywhere).

---

## 22. Scannability Score Engine

### Location: `CustomizeQRPreview.tsx` (lines 51-131)

### Algorithm

```
1. Generate QR → canvas
2. Try jsQR.decode(canvasImageData)
3. If jsQR succeeds:
   → score = 100, scannable = true, decodedContent = result
4. If jsQR fails:
   → Call estimateScannability():
     
     score = ECC_BASE[level]  // L:85, M:90, Q:95, H:100
     
     if logoEnabled && logoSize > 30: score -= 25, warn
     if logoEnabled && logoSize > 20: score -= 10, warn
     
     contrast = |brightness(fg) - brightness(bg)| / 255
     if contrast < 0.3: score -= 30, warn "Low contrast"
     if contrast < 0.5: score -= 15, warn "Low contrast"
     
     if dotStyle in COMPLEX_SET: score -= 10, warn
     
     if fgGradientEnabled: score -= 5
     
     if level !== H && score < 90: warn "Use ECC Level H"
     
     return clamp(score, 0, 100)
```

### Complex Dot Styles (penalized)

```
star, cross, heart, flower, gear, crystal, wave, arrow, drop, clover
```

### ScannabilityResult Interface

```typescript
interface ScannabilityResult {
  score: number;           // 0-100
  scannable: boolean;      // jsQR could decode it
  warnings: string[];      // Specific warning messages
  decodedContent: string | null;  // What jsQR decoded (null if failed)
}
```

---

## 23. Environment Simulator

### Location: `CustomizeQRPreview.tsx`

### Modes

| Mode | CSS Filter | Use Case |
|------|-----------|----------|
| Normal | `none` | Default viewing |
| Sunlight | `brightness(1.5) saturate(0.6) contrast(0.85)` | Outdoor/bright light |
| Dark Room | `brightness(0.5) contrast(1.3)` | Low light / nightclub |

### Implementation
- Applied as inline `style={{ filter: ... }}` on the QR preview image
- Does NOT affect the actual exported/downloaded QR (visual preview only)
- Used to help users verify their QR is readable in various conditions

---

## 24. Smart Palette from Logo

### Location: `customize-store.ts` → `applySmartPalette()`

### Algorithm

```
1. User uploads logo → logoDataUrl stored
2. Colors extracted (currently uses simple sampling or placeholder)
3. applySmartPalette(colors) is called:
   - if colors.length >= 2:
     → foregroundColor = colors[0]
     → backgroundColor = colors[1]
     → fgGradientStartColor = colors[0]
     → fgGradientEndColor = colors[2] || colors[0]
     → fgGradientEnabled = true
     → extractedColors = colors
   - if colors.length === 1:
     → foregroundColor = colors[0]
     → extractedColors = colors
```

---

## 25. Copy/Paste Style System

### Location: `customize-store.ts` → `copyStyle()` / `pasteStyle()`

### How It Works

```
1. copyStyle():
   → Snapshot all UNDO_TRACKED_KEYS values into copiedStyle
   → Can be used across different QR codes/sessions

2. pasteStyle():
   → If no copiedStyle, no-op
   → Push current state to undo (so paste is undoable)
   → Apply all values from copiedStyle to current store
   → Clear redoStack
```

### Use Cases
- Copy style from one QR type to another
- Save a "favorite style" by copying before resetAll()
- Share style configuration between team members

---

## 26. Export Pipeline — All Formats

### PNG Export
```
generateCustomQR(options) → dataUrl
→ If frame: frame pipeline → canvas.toBlob()
→ If no frame: downloadCustomPNG() → canvas.toBlob()
→ Create <a download="filename.png" href={blobUrl}> → click()
```

### SVG Export
```
generateCustomQROnCanvas(options) → raw QR canvas
→ If frame: generateFramedQR() → SVG string
→ If no frame: QRCode.toString(data, { type: 'svg' })
→ Create Blob → download as .svg
```

### PDF Export
```
→ Import jsPDF
→ Add image to PDF document
→ Save as .pdf
```

### EPS Export
```
→ Convert downloadSize to mm at 300 DPI
→ Generate EPS with embedded QR image
→ Download as .eps
```

### JPG Export
```
→ Same as PNG but with 'image/jpeg' MIME type
→ Quality 0.92
```

### WebP Export
```
→ Same as PNG but with 'image/webp' MIME type
```

### Transparent PNG Export
```
→ Set exportTransparentBg = true
→ Renderer skips background fill
→ Output has alpha channel
```

---

## 27. Animated GIF Export

### Location: `CustomizeDownloadPanel.tsx` → `handleGenerateGIF()`

### Animation Effects

| Effect | What It Does | Parameters |
|--------|-------------|------------|
| Gradient Rotation | Rotates fgGradientAngle from 0° to 360° across frames | animateSpeed, animateFrames |
| Glow Pulse | Oscillates glowIntensity between min and max | animateSpeed, animateFrames |
| Logo Bounce | Moves logo Y position up and down | animateSpeed, animateFrames |

### GIF Generation Flow

```
1. For each frame (0 to animateFrames):
   a. Calculate interpolated values based on frame index
   b. Generate QR with modified options
   c. Capture canvas as frame data
2. Use GIF encoder library to combine frames
3. Set frame delay based on animateSpeed
4. Download as .gif
5. Show toast success
```

### Performance
- `animateGenerating` flag prevents double-clicks
- Frames are generated sequentially (not parallel)
- Preview mode is NOT used for GIF frames (full quality required)

---

## 28. Print-Ready Export

### Location: `CustomizeDownloadPanel.tsx` → `handleDownloadPrintReady()`

### Features

| Feature | What It Adds |
|---------|-------------|
| Bleed | Extends canvas by `printBleedSize`mm on all sides with color fill |
| Crop Marks | Draws trim marks at bleed edge corners |
| Safe Zone | Draws dashed boundary inside QR showing safe area |
| CMYK Warning | Alert when neon/saturated colors are used |
| White Ink | Simulates white underprint for transparent stickers |
| Emboss Preview | Simulates raised/engraved appearance |

### DPI Mapping

| DPI | Use Case | Output Size (from 512px base) |
|-----|----------|-------------------------------|
| 72 | Web/screen | 512×512px |
| 150 | Draft print | 512×512px at 150dpi |
| 300 | Professional print | 512×512px at 300dpi |
| 600 | Ultra-high quality | 512×512px at 600dpi |

---

## 29. SVG Frame Rendering Pipeline

### Full Pipeline (for both preview and download)

```
1. Generate raw QR (without frame)
   └── generateCustomQROnCanvas(options) → HTMLCanvasElement

2. Convert canvas to base64
   └── canvas.toDataURL('image/png') → dataUrl string

3. Find SVG template
   └── QR_FRAME_TEMPLATES.find(t => t.id === frameStyle)

4. Inject colors into SVG template
   └── Replace .frame-color fill → frameColor
   └── Replace .background-color fill → backgroundColor
   └── Replace .text-color fill → frameTextColor

5. Inject QR image into SVG
   └── Replace <!-- QR_PLACEHOLDER --> with:
       <image href="data:image/png;base64,..." 
              x="{qrViewBox.x}" y="{qrViewBox.y}"
              width="{qrViewBox.width}" height="{qrViewBox.height}" />

6. Inject CTA text into SVG
   └── Replace <!-- TEXT_PLACEHOLDER --> with:
       <text x="{textViewBox.x}" y="{textViewBox.y}" ...>
         {frameText || 'SCAN ME'}
       </text>

7. Rasterize SVG to canvas
   └── rasterizeSvgToCanvas(svgString, outputSize)
       → Create Blob from SVG
       → Create Image from Blob URL
       → Draw Image onto canvas at outputSize
       → Return HTMLCanvasElement

8. Export canvas
   └── canvas.toBlob() → download
   └── canvas.toDataURL() → preview
```

### SVG Template Frame Detection

```typescript
const SVG_TEMPLATE_FRAME_IDS = new Set(QR_FRAME_TEMPLATES.map(t => t.id));

function isSvgTemplateFrame(frameStyle: string): boolean {
  return SVG_TEMPLATE_FRAME_IDS.has(frameStyle);
}
```

When a frameStyle is an SVG template, the Canvas `drawFrame()` code is skipped, and the SVG injection pipeline handles it instead.

---

## 30. URL State Compression

### Location: `CustomizeDownloadPanel.tsx` → `handleCopyShareLink()`

### How It Works

1. Collect all visual customization settings into a JSON object
2. Serialize with `JSON.stringify()`
3. Compress with `LZString.compressToEncodedURIComponent()`
4. Append to URL as `?design={compressed}` query parameter
5. Copy to clipboard

### Restore (on page load)
1. Read `?design=` query parameter
2. Decompress with `LZString.decompressFromEncodedURIComponent()`
3. Parse JSON
4. Apply all settings to store via setters

---

## 31. Mobile Responsive Strategy

### Breakpoints

| Breakpoint | Prefix | Behavior |
|-----------|--------|----------|
| < 640px | default (mobile) | Single column, compact elements, touch-optimized 44px targets |
| 640px+ | `sm:` | Slightly larger text/spacing |
| 768px+ | `md:` | 3-column type grid |
| 1024px+ | `lg:` | Side-by-side panels (form+preview, showcase+controls) |
| 1280px+ | `xl:` | Wider panels, more breathing room |

### Step-Specific Mobile Adaptations

| Step | Mobile Layout | Desktop Layout |
|------|---------------|----------------|
| choose-type | Full-width scroll, 2-col category grid | Same but 3-5 columns |
| enter-data | Full-width form + compact preview strip (max-h-220px) at bottom | 55% form + 45% preview side-by-side |
| download | Top 40vh showcase + bottom scrollable controls with rounded-t-[28px] overlay | 45% showcase + 55% controls side-by-side |

### Touch Optimization
- All interactive elements: `min-h-[44px]` (Apple HIG recommendation)
- `active:scale-95` press feedback on buttons
- Overscroll containment: `overscroll-contain`
- iOS momentum scrolling: `WebkitOverflowScrolling: 'touch'`
- Safe area insets: `pb-[max(7rem,env(safe-area-inset-bottom)+6rem)]`
- Bottom action bar respects safe area

---

## 32. Error Boundary

### Location: `CustomizeQRApp.tsx` → `QRErrorBoundary`

### Implementation
- Class component (React error boundaries require `getDerivedStateFromError`)
- Catches rendering errors in the entire Customize QR subtree
- Shows fallback UI with:
  - Error icon (red circle with AlertTriangle)
  - "Something went wrong" message
  - **Try Again** button (resets error state)
  - **Start Over** button (calls `resetAll()` on store)

---

## 33. Performance Optimizations

### 1. useShallow for Store Subscriptions
```typescript
// MUST use useShallow for components reading many fields
const { qrDataUrl, scannabilityScore, ... } = useCustomizeStore(
  useShallow((s) => ({
    qrDataUrl: s.qrDataUrl,
    scannabilityScore: s.scannabilityScore,
    // ...
  }))
);
```

### 2. Debounced Live Regeneration
- 150ms debounce on `useLiveQRRegeneration`
- 300ms debounce on `useSessionPersistence`
- 300ms debounce on `CustomizeDynamicForm` field changes

### 3. Preview Mode Rendering
- Live preview uses `previewMode: true` → 2x render scale instead of 4x
- Skips noise effect in preview mode
- Full quality only for final export

### 4. requestAnimationFrame
- Live QR regeneration uses `requestAnimationFrame` for frame-aligned rendering
- Prevents layout thrashing

### 5. Lazy Loading
- QR_TYPES (13,769 lines) is accessed via getter functions, not direct import
- QR generation libraries are dynamically imported where possible

### 6. Session Storage vs LocalStorage
- Session persistence uses `sessionStorage` (cleared on tab close)
- History uses `localStorage` (persists across sessions)
- Recent types uses `localStorage`

---

## 34. Accessibility (a11y)

### Implemented

| Feature | Implementation |
|---------|---------------|
| Semantic HTML | `<main>`, `<header>`, `<nav>`, `<section>`, `<footer>` |
| ARIA on buttons | `aria-pressed` on style selector buttons |
| Search input | `aria-label="Search QR types"` |
| Screen reader text | `sr-only` class for non-visual labels |
| Keyboard shortcuts | Full keyboard navigation (Escape, /, Ctrl+Enter, etc.) |
| Touch targets | `min-h-[44px]` on all interactive elements |
| Focus indicators | `.focus-ring` class with WCAG AA contrast |
| Reduced motion | `@media (prefers-reduced-motion: reduce)` in globals.css |
| Color contrast | Scannability engine warns about low contrast |

---

## 35. Complete Type Reference

```typescript
// ─── Step Types ────────────────────────────────────────
type AppStep = 'choose-type' | 'enter-data' | 'download';

// ─── Dot Style (42 options) ────────────────────────────
type DotStyle =
  | 'square' | 'rounded' | 'circle' | 'diamond' | 'dot'
  | 'star' | 'cross' | 'heart' | 'hexagon' | 'triangle'
  | 'leaf' | 'arrow' | 'drop' | 'clover' | 'kite'
  | 'octagon' | 'pentagon' | 'flower' | 'gear' | 'crystal'
  | 'wave' | 'pixel'
  | 'rounded-extra' | 'square-outline' | 'circle-outline' | 'diamond-outline'
  | 'star-outline' | 'heart-outline' | 'hexagon-outline' | 'star-4'
  | 'star-6' | 'star-8' | 'asterisk' | 'spiral'
  | 'pin' | 'crescent' | 'capsule' | 'squircle'
  | 'teardrop' | 'parallelogram' | 'zigzag' | 'dots-grid';

// ─── Finder Style (40 options) ─────────────────────────
type FinderStyle =
  | 'square' | 'rounded' | 'circle' | 'leaf' | 'dot'
  | 'diamond' | 'star' | 'cross' | 'heart' | 'hexagon'
  | 'frame-only' | 'bullseye' | 'eye' | 'shield'
  | 'corner-cut' | 'inverted' | 'dots-ring' | 'square-ring'
  | 'octagon' | 'pentagon'
  | 'square-circle' | 'circle-square' | 'rounded-circle' | 'rounded-square'
  | 'star-star' | 'dots-square' | 'line-frame' | 'bold-frame'
  | 'double-ring' | 'crosshair' | 'target' | 'petal'
  | 'blob' | 'pixel-frame' | 'neon-frame' | 'dashed-frame'
  | 'arrow-finder' | 'minimal-dots' | 'diamond-ring' | 'hexagon-ring';

// ─── Finder Inner Style (20 options) ───────────────────
type FinderInnerStyle =
  | 'square' | 'circle' | 'diamond' | 'rounded' | 'dot'
  | 'cross' | 'star' | 'heart' | 'hexagon' | 'triangle'
  | 'leaf' | 'star-4' | 'star-6' | 'squircle' | 'capsule'
  | 'arrow' | 'shield' | 'octagon' | 'pentagon' | 'crescent';

// ─── Gradient Types (5 options) ────────────────────────
type GradientType = 'linear' | 'radial' | 'conic' | 'diamond' | 'spiral';

// ─── Frame Styles (21 options) ─────────────────────────
type FrameStyle =
  | 'rounded-pill-frame' | 'top-banner-frame' | 'pointed-tooltip-frame'
  | 'badge-circle-frame' | 'neon-glow-frame' | 'smartphone-frame'
  | 'ticket-stub-frame' | 'gift-tag-frame' | 'price-tag-frame'
  | 'certificate-frame' | 'eco-leaf-frame' | 'medical-cross-frame'
  | 'shield-trust-frame' | 'wave-liquid-frame' | 'minimal-dashed-frame'
  | 'bottom-frame' | 'bubble-frame' | 'bottom-tooltip-frame'
  | 'video-frame' | 'letter-frame' | 'takeaway-frame';

// ─── Style Templates (30 options) ──────────────────────
type StyleTemplate =
  | 'classic' | 'modern' | 'elegant' | 'playful' | 'corporate'
  | 'neon' | 'retro' | 'minimal' | 'luxury-gold' | 'dark-mode'
  | 'pastel-dream' | 'sunset' | 'ocean-deep' | 'forest' | 'candy'
  | 'cyberpunk' | 'art-deco' | 'vintage' | 'tech-blue' | 'rose-gold'
  | 'matte' | 'glassmorphism' | 'gradient-pop' | 'monochrome' | 'earth-tone'
  | 'rainbow' | 'galaxy' | 'marble' | 'wood' | 'watercolor';

// ─── Logo Background Shape (6 options) ─────────────────
type LogoBgShape = 'square' | 'circle' | 'rounded' | 'hexagon' | 'diamond' | 'shield';

// ─── Background Pattern (10 options) ───────────────────
type BackgroundPattern =
  | 'none' | 'dots' | 'lines' | 'grid' | 'diagonal'
  | 'crosshatch' | 'noise' | 'geometric' | 'wave' | 'radial-burst';

// ─── Effect Types (10 options) ─────────────────────────
type EffectType =
  | 'shadow' | 'glow' | 'blur' | 'reflection' | 'emboss'
  | 'noise' | 'vintage' | 'pixelate' | 'wave-distort' | 'glitch';

// ─── Environment Mode (3 options) ──────────────────────
type EnvironmentMode = 'normal' | 'sunlight' | 'dark-room';

// ─── Color Profile (2 options) ─────────────────────────
type ColorProfile = 'rgb' | 'cmyk';

// ─── Customization Tabs (15 options) ───────────────────
type CustomizeTab =
  | 'dots' | 'finder' | 'colors' | 'gradient' | 'bg-pattern'
  | 'logo' | 'frame' | 'shadow-fx' | 'glow-fx' | 'templates'
  | 'scan-assure' | 'animate' | 'print-pro' | 'export-pro' | 'shortcuts';

// ─── Color Palette ─────────────────────────────────────
interface ColorPalette {
  id: string;
  name: string;
  fg: string;
  bg: string;
  accent: string;
}

// ─── History Entry ─────────────────────────────────────
interface HistoryEntry {
  timestamp: number;
  snapshot: Record<string, unknown>;
}

// ─── Scannability Result ───────────────────────────────
interface ScannabilityResult {
  score: number;        // 0-100
  scannable: boolean;
  warnings: string[];
  decodedContent: string | null;
}

// ─── QR Generation Result ──────────────────────────────
interface CustomQRResult {
  success: boolean;
  dataUrl?: string;
  error?: string;
}

// ─── QR Frame Template ─────────────────────────────────
interface QRFrameTemplate {
  id: string;
  name: string;
  svgTemplate: string;
  qrViewBox: { x: number; y: number; width: number; height: number };
  textViewBox: { x: number; y: number; width: number; height: number };
}

// ─── QR Type ───────────────────────────────────────────
interface QRType {
  id: number;
  name: string;
  icon: string;
  description: string;
  categoryId: number;
  subcategory?: string;
  popular?: boolean;
  active?: boolean;
  fields: FormField[];
  encode: (data: Record<string, string>) => string;
}

// ─── Form Field ────────────────────────────────────────
interface FormField {
  name: string;
  label: string;
  type: 'text' | 'textarea' | 'select' | 'email' | 'tel' | 'url' 
      | 'password' | 'number' | 'color' | 'checkbox';
  placeholder?: string;
  required?: boolean;
  options?: { value: string; label: string }[];
  defaultValue?: string;
  validation?: {
    pattern?: string;
    min?: number;
    max?: number;
    minLength?: number;
    maxLength?: number;
    custom?: (value: string) => string | null;
  };
}
```

---

## 36. Complete Default Values Reference

```typescript
const initialCustomizeState = {
  // Flow
  step: 'choose-type',
  selectedCategoryId: null,
  selectedTypeId: null,
  searchQuery: '',

  // Form
  formData: {},
  encodedContent: '',

  // QR Result
  qrDataUrl: null,
  qrSvgString: null,
  qrGenerated: false,
  qrGenerating: false,
  qrGenerationTime: null,
  qrVersion: null,
  qrModuleCount: null,
  qrDataLength: null,

  // Download
  downloadFormat: 'png',
  downloadSize: 512,
  errorCorrectionLevel: 'H',
  filename: 'qrforge-custom-qr',
  includeDate: false,

  // Colors
  foregroundColor: '#000000',
  backgroundColor: '#ffffff',

  // Dots
  dotStyle: 'square',
  dotSizeRatio: 1.0,
  dotGapSize: 0.08,
  dotCornerRadius: 0.3,

  // Finder
  finderStyle: 'square',
  finderInnerStyle: 'square',
  finderScale: 1.0,

  // FG Gradient
  fgGradientEnabled: false,
  fgGradientType: 'linear',
  fgGradientStartColor: '#4f46e5',
  fgGradientEndColor: '#7c3aed',
  fgGradientAngle: 135,
  fgGradientMidColor: null,

  // BG Gradient
  bgGradientEnabled: false,
  bgGradientType: 'linear',
  bgGradientStartColor: '#fef3c7',
  bgGradientEndColor: '#ffffff',

  // BG Pattern
  bgPattern: 'none',
  bgPatternColor: '#e5e7eb',
  bgPatternOpacity: 0.15,
  bgPatternScale: 1.0,

  // Logo
  logoEnabled: false,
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

  // Frame
  frameEnabled: false,
  frameStyle: 'rounded-pill-frame',
  frameColor: '#1f2937',
  frameTextColor: '#ffffff',
  frameText: 'SCAN ME',
  framePadding: 16,
  frameBorderWidth: 3,
  frameCornerRadius: 12,

  // Shadow
  shadowEnabled: false,
  shadowColor: 'rgba(0,0,0,0.25)',
  shadowBlur: 10,
  shadowOffsetX: 4,
  shadowOffsetY: 4,

  // Glow
  glowEnabled: false,
  glowColor: '#10b981',
  glowIntensity: 15,
  glowSpread: 4,

  // Emboss
  embossEnabled: false,
  embossDepth: 2,

  // Noise
  noiseEnabled: false,
  noiseIntensity: 0.05,

  // Template
  activeTemplate: null,

  // UI State
  showSizeEditor: false,
  customizeTab: 'dots',

  // Scannability
  scannabilityScore: 100,
  scannabilityResult: null,

  // Environment
  environmentMode: 'normal',

  // Export Pro
  exportScale: 4,
  exportDPI: 300,
  exportTransparentBg: false,
  exportAntiAlias: true,

  // Print Pro
  printBleedEnabled: false,
  printBleedSize: 3,
  printCropMarks: false,
  printSafeZone: false,
  printColorProfile: 'rgb',
  printCmykWarning: false,
  printWhiteInkOpacity: 0,
  printEmbossPreview: false,

  // Animation
  animateEnabled: false,
  animateGradientRotation: false,
  animateGlowPulse: false,
  animateLogoBounce: false,
  animateSpeed: 3,
  animateFrames: 30,
  animateGenerating: false,

  // Undo/Redo
  undoStack: [],
  redoStack: [],

  // Smart Palette
  extractedColors: [],

  // Copy/Paste Style
  copiedStyle: null,

  // Shortcuts
  shortcutsEnabled: true,

  // Preview
  previewZoom: 1.0,
};
```

---

## 37. Complete Store Field-Tab Mapping

| Store Field | Tab | UI Control Type |
|-------------|-----|-----------------|
| `dotStyle` | Dots | StyleButtonGrid (42 buttons) |
| `dotSizeRatio` | Dots | Slider (0.3–1.0) |
| `dotGapSize` | Dots | Slider (0–0.3) |
| `dotCornerRadius` | Dots | Slider (0–0.5) |
| `finderStyle` | Eyes | StyleButtonGrid (40 buttons) |
| `finderInnerStyle` | Eyes | StyleButtonGrid (20 buttons) |
| `finderScale` | Eyes | Slider (0.8–1.3) |
| `foregroundColor` | Colors | Color picker |
| `backgroundColor` | Colors | Color picker |
| `fgGradientEnabled` | Gradient | Switch |
| `fgGradientType` | Gradient | Button group (5 options) |
| `fgGradientStartColor` | Gradient | Color picker |
| `fgGradientEndColor` | Gradient | Color picker |
| `fgGradientAngle` | Gradient | Slider (0–360) |
| `fgGradientMidColor` | Gradient | Color picker (optional) |
| `bgGradientEnabled` | Gradient | Switch |
| `bgGradientType` | Gradient | Button group (2 options) |
| `bgGradientStartColor` | Gradient | Color picker |
| `bgGradientEndColor` | Gradient | Color picker |
| `bgPattern` | Pattern | StyleButtonGrid (10 buttons) |
| `bgPatternColor` | Pattern | Color picker |
| `bgPatternOpacity` | Pattern | Slider (0–0.5) |
| `bgPatternScale` | Pattern | Slider (0.5–2.0) |
| `logoEnabled` | Logo | Switch |
| `logoDataUrl` | Logo | File upload |
| `logoSize` | Logo | Slider (5–35) |
| `logoPadding` | Logo | Slider (0–20) |
| `logoBgColor` | Logo | Color picker |
| `logoRounded` | Logo | Switch |
| `logoBgShape` | Logo | StyleButtonGrid (6 buttons) |
| `logoBorderEnabled` | Logo | Switch |
| `logoBorderColor` | Logo | Color picker |
| `logoBorderWidth` | Logo | Slider (1–6) |
| `logoOpacity` | Logo | Slider (0.1–1.0) |
| `logoShadowEnabled` | Logo | Switch |
| `frameEnabled` | Frame | Switch |
| `frameStyle` | Frame | Category grid (21 buttons) |
| `frameColor` | Frame | Color picker |
| `frameTextColor` | Frame | Color picker |
| `frameText` | Frame | Input (max 30 chars) |
| `framePadding` | Frame | Slider (4–32) |
| `frameBorderWidth` | Frame | Slider (1–8) |
| `frameCornerRadius` | Frame | Slider (0–30) |
| `shadowEnabled` | Shadow | Switch |
| `shadowColor` | Shadow | Color picker |
| `shadowBlur` | Shadow | Slider (0–40) |
| `shadowOffsetX` | Shadow | Slider (-20 to 20) |
| `shadowOffsetY` | Shadow | Slider (-20 to 20) |
| `glowEnabled` | Glow | Switch |
| `glowColor` | Glow | Color picker |
| `glowIntensity` | Glow | Slider (2–40) |
| `glowSpread` | Glow | Slider (1–15) |
| `embossEnabled` | Shadow | Switch |
| `embossDepth` | Shadow | Slider (1–5) |
| `noiseEnabled` | Shadow | Switch |
| `noiseIntensity` | Shadow | Slider (0.01–0.20) |
| `activeTemplate` | Templates | Button grid (30 presets) |
| `scannabilityScore` | Scan | Display (read-only) |
| `scannabilityResult` | Scan | Display (read-only) |
| `environmentMode` | Scan | Button group (3 options) |
| `animateGradientRotation` | Animate | Switch |
| `animateGlowPulse` | Animate | Switch |
| `animateLogoBounce` | Animate | Switch |
| `animateSpeed` | Animate | Slider (1–5) |
| `animateFrames` | Animate | Slider (10–60) |
| `animateGenerating` | Animate | Internal state |
| `printBleedEnabled` | Print | Switch |
| `printBleedSize` | Print | Slider (1–10mm) |
| `printCropMarks` | Print | Switch |
| `printSafeZone` | Print | Switch |
| `printColorProfile` | Print | Button group (rgb/cmyk) |
| `printCmykWarning` | Print | Display (read-only) |
| `printWhiteInkOpacity` | Print | Slider (0–1) |
| `printEmbossPreview` | Print | Switch |
| `exportScale` | Export | Button group (1x–10x) |
| `exportDPI` | Export | Button group (72/150/300/600) |
| `exportTransparentBg` | Export | Switch |
| `exportAntiAlias` | Export | Switch |
| `shortcutsEnabled` | Keys | Switch |
| `downloadFormat` | Download Settings | Button grid (7 formats) |
| `downloadSize` | Download Settings | Button grid (6 presets) |
| `errorCorrectionLevel` | Download Settings | Button group (L/M/Q/H) |
| `filename` | Download Settings | Input |
| `includeDate` | Download Settings | Checkbox |

---

## 38. Adding a New Customization Feature — Step-by-Step

### Example: Adding a "Border Radius" control for QR code corners

#### Step 1: Add type to customize-store.ts
```typescript
// Add to the type union if it's a new enum
// Or use number/string if it's a scalar
```

#### Step 2: Add state field to CustomizeState interface
```typescript
qrBorderRadius: number;
setQrBorderRadius: (radius: number) => void;
```

#### Step 3: Add to initialCustomizeState
```typescript
qrBorderRadius: 0,
```

#### Step 4: Add setter to store implementation
```typescript
setQrBorderRadius: (qrBorderRadius) => set({ qrBorderRadius }),
```

#### Step 5: Add to UNDO_TRACKED_KEYS (if it should be undoable)
```typescript
const UNDO_TRACKED_KEYS = [
  // ... existing keys
  'qrBorderRadius',
] as const;
```

#### Step 6: Add to CustomQROptions interface in qr-custom-renderer.ts
```typescript
qrBorderRadius?: number;
```

#### Step 7: Implement rendering in qr-custom-renderer.ts
```typescript
// In the rendering pipeline, apply the border radius
// e.g., use roundedRectPath() instead of ctx.rect()
```

#### Step 8: Add to buildCustomOptions() in CustomizeDownloadPanel.tsx
```typescript
const buildCustomOptions = useCallback((): CustomQROptions => ({
  // ... existing options
  qrBorderRadius,
}), [/* ... existing deps */, qrBorderRadius]);
```

#### Step 9: Add to useLiveQRRegeneration() dependency array
```typescript
const qrBorderRadius = useCustomizeStore((s) => s.qrBorderRadius);
// ... add to useEffect deps
```

#### Step 10: Add UI control in CustomizeDownloadPanel.tsx
```typescript
// In the appropriate tab's render function:
<div>
  <SectionLabel>Border Radius ({qrBorderRadius}px)</SectionLabel>
  <Slider value={[qrBorderRadius]} min={0} max={30} step={2} 
    onValueChange={([v]) => setQrBorderRadius(v)} />
</div>
```

#### Step 11: Add to session persistence save/restore (if needed)
```typescript
// In useSessionPersistence save:
qrBorderRadius: state.qrBorderRadius,
// In restore:
if (data.qrBorderRadius) store.setQrBorderRadius(data.qrBorderRadius);
```

#### Step 12: Add to applyStyleTemplate() in qr-custom-renderer.ts
```typescript
// Add a value for each template preset
```

#### Step 13: Add to copyStyle/pasteStyle (automatic if in UNDO_TRACKED_KEYS)

#### Step 14: Test across all 3 steps (choose-type → enter-data → download)

---

## 39. Known Edge Cases & Gotchas

### 1. useShallow is MANDATORY
**Problem:** Without `useShallow`, components like `CustomizeQRPreview` and `CustomizeDownloadPanel` that read 100+ fields will re-render on EVERY store change, even unrelated ones.

**Solution:** Always use `useShallow` when subscribing to more than 3-4 fields.

### 2. No setQRGenerating(true) in Live Hooks
**Problem:** Calling `setQRGenerating(true)` in `useLiveQRRegeneration` causes a visible blink/flash on every settings change because the preview shows a loading state.

**Solution:** The existing QR image stays visible until the new one silently replaces it.

### 3. SVG Template Frame Detection
**Problem:** The old Canvas `drawFrame()` code must NOT run when a frame is an SVG template. SVG templates are rendered in a post-processing step.

**Solution:** `isSvgTemplateFrame()` checks if the frameStyle matches any QR_FRAME_TEMPLATES id. If true, Canvas frame drawing is skipped.

### 4. Flex Layout Chain
**Problem:** Breaking the `h-screen → flex-1 → h-full` chain causes layout collapse.

**Solution:** Never add `flex-1 min-h-0 overflow-y-auto` to the choose-type step. Only use it for enter-data and download steps.

### 5. No styled-jsx
**Problem:** styled-jsx causes HMR errors in this project.

**Solution:** Use `globals.css` or inline styles/Tailwind classes only.

### 6. QR Content Encoding
**Problem:** Some QR types produce very long encoded strings that exceed QR version 40 capacity.

**Solution:** `qr-validation.ts` checks content length. `CustomizeDynamicForm` shows truncation warnings.

### 7. Logo Size + ECC Relationship
**Problem:** Large logos (>30% of QR area) can make QR unscannable even with ECC H.

**Solution:** Scannability engine penalizes large logos. Print tips recommend keeping logo under 20%.

### 8. Frame + Export Format Compatibility
**Problem:** SVG frame templates produce PNG output even when SVG export is selected.

**Solution:** Frame rendering always produces rasterized output. SVG export without frame produces true vector SVG.

### 9. Mobile Bottom Action Bar z-index
**Problem:** The sticky bottom bar can overlap with the footer.

**Solution:** Footer is hidden in download step. Bottom bar has `z-40`.

### 10. Session Restore Validation
**Problem:** Restored typeId might not exist after code updates.

**Solution:** `getTypeById()` validation check before restore. Invalid types are cleared.

---

## 40. Architecture Decision Records

### ADR-1: Separate Store from qr-store
**Decision:** Create a dedicated `customize-store.ts` instead of extending `qr-store.ts`.
**Rationale:** The customize mode has 100+ fields, undo/redo, templates, animation, and print features that don't apply to single/bulk QR. Mixing them would create a bloated store with poor performance.

### ADR-2: Canvas-based Custom Renderer
**Decision:** Build a custom Canvas2D renderer instead of using the `qrcode` library's built-in styling.
**Rationale:** The `qrcode` library supports basic styling (width, color, margin) but cannot render 42 custom dot shapes, 40 finder patterns, gradients, effects, or SVG frame injection. Canvas2D provides full pixel-level control.

### ADR-3: SVG Template Frames
**Decision:** Use SVG templates with placeholder injection for frames instead of Canvas-drawn frames.
**Rationale:** SVG templates are:
- Easier to design (Figma → SVG export)
- Infinitely scalable
- Self-contained (colors, shapes, text all in SVG)
- Zero code changes needed to add new frames (just add to array)

### ADR-4: useShallow for Performance
**Decision:** Use `useShallow` selector for components reading many store fields.
**Rationale:** Zustand's default `useStore(selector)` creates a new subscription for each field. With 100+ fields, this causes excessive re-renders. `useShallow` batches comparisons.

### ADR-5: Debounced Live Regeneration
**Decision:** Debounce QR regeneration at 150ms instead of regenerating on every keystroke.
**Rationale:** Canvas rendering with effects (noise, emboss, gradients) takes 50-200ms. Regenerating on every slider drag would cause visible jank and drain battery on mobile.

### ADR-6: Preview Mode
**Decision:** Use 2x render scale for preview, 4x for export.
**Rationale:** 4x rendering is 4× slower but produces sharper output. For live preview during customization, 2x is sufficient and much faster. The noise effect is also skipped in preview mode.

### ADR-7: Session Storage for Persistence
**Decision:** Use `sessionStorage` instead of `localStorage` for customize session.
**Rationale:** Customize state includes logo data URLs (large base64 strings). Storing in `localStorage` would persist across sessions and potentially fill storage quota. `sessionStorage` is cleared when the tab closes.

### ADR-8: jsQR for Scannability Check
**Decision:** Use jsQR (already in the project for scanner) to verify QR scannability.
**Rationale:** No additional dependency needed. jsQR is fast, runs client-side, and provides actual verification (not just heuristic estimation). When jsQR fails, the heuristic estimateScannability() provides a fallback score.

### ADR-9: Error Boundary as Class Component
**Decision:** Use a class component for the error boundary.
**Rationale:** React error boundaries require `getDerivedStateFromError` or `componentDidCatch`, which are only available in class components. There's no functional component equivalent.

### ADR-10: 3-Step Wizard Flow
**Decision:** Use a 3-step wizard (choose-type → enter-data → download) instead of a single-page layout.
**Rationale:** The customize flow has distinct mental models:
1. "What type of QR do I want?" (browsing)
2. "What data goes in it?" (data entry)
3. "How should it look?" (visual customization)

Mixing all three on one page would overwhelm users. The step-based flow provides clear progression.

---

## Appendix A: File Size Reference

| File | Lines | Size (approx) |
|------|-------|---------------|
| qr-custom-renderer.ts | 5,506 | ~180 KB |
| CustomizeDownloadPanel.tsx | 2,011 | ~72 KB |
| CustomizeQRPreview.tsx | 1,227 | ~42 KB |
| CustomizeDynamicForm.tsx | ~1,200 | ~45 KB |
| CustomizeQRApp.tsx | 780 | ~28 KB |
| qr-types.ts | 13,769 | ~520 KB |
| customize-store.ts | 895 | ~32 KB |
| qr-frame-templates.ts | 684 | ~24 KB |
| CustomizeCategoryGrid.tsx | 393 | ~14 KB |
| CustomizeTypeList.tsx | 306 | ~11 KB |
| qr-visual-utils.ts | 241 | ~8 KB |
| qr-validation.ts | 38 | ~1 KB |
| **Total Customize System** | **~27,055** | **~977 KB** |

## Appendix B: Dependency Graph

```
CustomizeQRApp
  ├── customize-store (Zustand)
  ├── qr-custom-renderer
  │     ├── customize-store (types only)
  │     ├── qr-frame-templates
  │     └── qrcode (npm library)
  ├── CustomizeCategoryGrid
  │     ├── customize-store
  │     └── qr-types
  ├── CustomizeTypeList
  │     ├── customize-store
  │     └── qr-types
  ├── CustomizeDynamicForm
  │     ├── customize-store
  │     ├── qr-types
  │     ├── qr-custom-renderer
  │     └── qr-frame-templates
  ├── CustomizeQRPreview
  │     ├── customize-store (useShallow)
  │     ├── qr-custom-renderer
  │     ├── qr-frame-templates
  │     ├── qr-visual-utils
  │     ├── jsqr
  │     └── qr-validation
  └── CustomizeDownloadPanel
        ├── customize-store
        ├── qr-custom-renderer
        ├── qr-frame-templates
        ├── qr-visual-utils
        ├── qr-types
        └── lz-string
```

---

*End of Customize QR Architecture — A to Z*
