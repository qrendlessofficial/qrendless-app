# QRForge PRO — Scanner Tool: A-to-Z Deep Code Architecture

> Complete technical blueprint for the Scanner tool. **READ ONLY — do not modify, remove, or replace any existing code.**

---

## 📋 Table of Contents

1. [System Overview](#1-system-overview)
2. [File Map — Every File & Its Role](#2-file-map--every-file--its-role)
3. [Data Flow Architecture](#3-data-flow-architecture)
4. [Core Types & Interfaces](#4-core-types--interfaces)
5. [State Management (scanner-store.ts)](#5-state-management-scanner-storets)
6. [Worker Infrastructure](#6-worker-infrastructure)
7. [Component Architecture](#7-component-architecture)
8. [Camera System Deep Dive](#8-camera-system-deep-dive)
9. [Upload System Deep Dive](#9-upload-system-deep-dive)
10. [Bulk Scanner Deep Dive](#10-bulk-scanner-deep-dive)
11. [Security & Privacy Architecture](#11-security--privacy-architecture)
12. [Image Processing Pipeline](#12-image-processing-pipeline)
13. [API Route (Server-Side Fallback)](#13-api-route-server-side-fallback)
14. [Page Integration](#14-page-integration)
15. [What's Missing / Enhancement Blueprint](#15-whats-missing--enhancement-blueprint)

---

## 1. System Overview

```
┌──────────────────────────────────────────────────────────────┐
│                    QRForge PRO App                            │
│  page.tsx → AppHeader → ToolContentRouter                    │
│                    │                                         │
│            mode === 'scanner'                                │
│                    ↓                                         │
│  ┌─────────────────────────────────────────────────────────┐ │
│  │              ScannerApp (2,110 lines)                    │ │
│  │  ┌──────────┐ ┌──────────────┐ ┌────────────────────┐  │ │
│  │  │  Upload   │ │   Camera     │ │   Bulk (delegates) │  │ │
│  │  │  Scanner  │ │   Scanner    │ │   → BulkScanner    │  │ │
│  │  └─────┬────┘ └──────┬───────┘ └────────┬───────────┘  │ │
│  │        │              │                   │              │ │
│  │        └──────────────┼───────────────────┘              │ │
│  │                       ↓                                  │ │
│  │              useScannerStore (Zustand)                    │ │
│  │                       ↓                                  │ │
│  │            getScannerPool().scan()                        │ │
│  │                       ↓                                  │ │
│  │         ScannerWorkerPool (N workers)                     │ │
│  │              ↓          ↓          ↓                     │ │
│  │         Worker[0]    Worker[1]   Worker[N]               │ │
│  │         zxing-worker.ts in each                           │ │
│  │              ↓          ↓          ↓                     │ │
│  │         DecodedResult[] back to pool                      │ │
│  │                       ↓                                  │ │
│  │         addDecodedResults() → update UI                  │ │
│  └─────────────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────────────┘
```

**Key Principle:** 100% browser-based. No images ever leave the device. All decoding happens in Web Workers.

---

## 2. File Map — Every File & Its Role

| # | File Path | Lines | Role | Status |
|---|-----------|-------|------|--------|
| 1 | `src/components/qr/ScannerApp.tsx` | 2,110 | **Main orchestrator** — Camera, Upload, Result, History, Landing page | ✅ Built |
| 2 | `src/components/qr/BulkScanner.tsx` | 1,085 | **Bulk scanner** — Parallel batch processing, progress grid, export | ✅ Built |
| 3 | `src/components/qr/ScannerLandingPage.tsx` | 865 | **Alt landing page** — SEO wrapper with ScannerApp embedded (NOT used by page.tsx) | ⚠️ Unused |
| 4 | `src/components/qr/ScannerAdSection.tsx` | 848 | **Ad/SEO section** — Feature cards, FAQ, marketing (NOT used) | ⚠️ Unused |
| 5 | `src/lib/scanner-store.ts` | 557 | **Zustand store** — All scanner state, types, security utils, export | ✅ Built |
| 6 | `src/lib/worker-pool.ts` | 341 | **Worker pool** — Concurrent manager, zero-copy, queue, abort | ✅ Built |
| 7 | `src/workers/zxing-worker.ts` | 467 | **Decoder worker** — @zxing/library, dual-inversion, quadrant scan | ✅ Built |
| 8 | `src/workers/decode-worker.ts` | ~100 | **Alt decoder** — jsQR-based, used by Decoder tool (not Scanner) | ✅ Built |
| 9 | `src/app/api/scan/route.ts` | 160 | **Server API** — jsQR + sharp fallback (NOT used by client scanner) | ⚠️ Unused |
| 10 | `src/app/page.tsx` | 365 | **App shell** — ToolContentRouter renders ScannerApp for scanner mode | ✅ Built |

### Dependencies (npm packages used)

| Package | Purpose | Used By |
|---------|---------|---------|
| `@zxing/library` | Multi-format barcode/QR decoder | `zxing-worker.ts` |
| `jsqr` | QR-only decoder (simpler) | `decode-worker.ts`, `api/scan/route.ts` |
| `sharp` | Server-side image processing | `api/scan/route.ts` |
| `zustand` | Client state management | `scanner-store.ts` |
| `framer-motion` | UI animations | `ScannerApp.tsx`, `BulkScanner.tsx` |
| `lucide-react` | Icons | All components |
| `sonner` | Toast notifications | `ScannerApp.tsx`, `BulkScanner.tsx` |

---

## 3. Data Flow Architecture

### 3.1 Upload Scan Flow

```
User drops/selects/pastes image
  ↓
UploadScanner.processImage(file)
  ↓
Validate: file type ∈ ALLOWED_IMAGE_TYPES, size ≤ 20MB, not empty
  ↓
Create Image() + load from ObjectURL
  ↓
Decompression bomb check:
  - dimensions > 16,384px → REJECT
  - dimensions > 4M pixels AND bytes-per-pixel < 0.5 → REJECT
  ↓
downscaleImage(img, 2048):
  - Calculate target dimensions
  - Create canvas, fill white background
  - drawImage()
  - isCanvasBlank() check → if blank, REJECT
  ↓
ctx.getImageData() → ImageData
  ↓
getScannerPool().scan(imageData, w, h, true)
  ↓ (zero-copy ArrayBuffer transfer)
Worker: zxing-worker.ts
  - Buffer validation (VECTOR 2)
  - BPP auto-detect (VECTOR 5)
  - RawImageDataLuminanceSource (BT.601 + premultiplied alpha fix)
  - Dual-inversion scan (normal + inverted)
  - Quadrant multi-scan (9 sub-regions)
  - 15s decode timeout (PENTEST 3.2)
  ↓
DecodedResult[] → ScannerWorkerPool → Promise resolve
  ↓
useScannerStore.getState().addDecodedResults(results, 'upload')
  ↓
Store updates:
  - currentResult = first result
  - status = 'success'
  - flashActive = true (400ms)
  - scanCount += N
  - history = [results, ...history].slice(0, 100)
  ↓
React re-render → ScanResultPanel appears
```

### 3.2 Camera Scan Flow

```
User clicks "Open camera to scan"
  ↓
CameraScanner.startCamera()
  ↓
cameraVersionRef++ (race condition guard)
  ↓
stopCameraResources() (cleanup previous)
  ↓
navigator.mediaDevices.getUserMedia({ video: { facingMode, width: 1280, height: 720 } })
  ↓
Stream → videoRef.srcObject → video.play()
  ↓
Detect capabilities: torch, zoom range
  ↓
Set videoTrack.onended (permission revoke detection)
  ↓
status = 'scanning' → triggers scan loop useEffect
  ↓
┌─── Scan Loop (requestAnimationFrame, ~24fps) ───────────────┐
│                                                              │
│  tick() {                                                    │
│    if (!scanLoopActive) return                               │
│    if (video.readyState < HAVE_ENOUGH_DATA) → skip           │
│    if (now - lastScanTime < 42ms) → skip (throttle)          │
│                                                              │
│    Resize canvas if video dimensions changed                 │
│    ctx.drawImage(video, 0, 0)                                │
│                                                              │
│    if (!scanInFlightRef) {                                   │
│      scanInFlightRef = true                                  │
│      imageData = ctx.getImageData()                          │
│      pool.scan(imageData, w, h, true)                        │
│        .then(results => {                                    │
│          scanInFlightRef = false                             │
│          store = useScannerStore.getState()  ← KEY FIX       │
│                                                              │
│          if (results.length > 0) {                           │
│            scanResults = store.addDecodedResults(results)    │
│            store.setLiveDetections(scanResults)              │
│                                                              │
│            // Dedup by content + 3s cooldown                 │
│            for (result of scanResults) {                     │
│              if (previousDetectionKeys.has(content)           │
│                  && now - lastTime < 3000) → SKIP             │
│              store.addResult(content, 'camera', format)      │
│            }                                                 │
│          } else {                                            │
│            store.setLiveDetections([])  // clear boxes       │
│          }                                                   │
│        })                                                    │
│    }                                                         │
│                                                              │
│    requestAnimationFrame(tick)  ← KEEP SCANNING              │
│  }                                                           │
└──────────────────────────────────────────────────────────────┘
  ↓
Bounding boxes drawn on overlayCanvas (object-cover-aware scaling)
  ↓
Camera controls: Torch toggle, Zoom slider, Flip camera, Stop
```

### 3.3 Bulk Scan Flow

```
User drags/selects multiple images (max 100)
  ↓
BulkScanner: useScannerStore.addBulkFiles(files)
  ↓
Creates BulkJob[] with status: 'pending'
  ↓
User clicks "Start Scan"
  ↓
Process in PARALLEL (N concurrent = worker count)
  ↓
For each pending job:
  1. Create ObjectURL for preview
  2. Load Image
  3. Decompression bomb check
  4. downscaleImage(img, 2048)
  5. pool.scan(imageData, w, h, true, abortSignal)
  6. On success: updateBulkJob(id, { status: 'success', results })
  7. On error: updateBulkJob(id, { status: 'error', error: msg })
  8. On no code: updateBulkJob(id, { status: 'no-code' })
  ↓
Progress tracked per-job (visual grid with color-coded status)
  ↓
Cancel: bulkAbortController.abort() → all in-flight scans resolve with []
  ↓
Export all results as CSV or JSON
```

---

## 4. Core Types & Interfaces

### scanner-store.ts exports

```typescript
// ─── Scan Mode ──────────────────────────────────────────────
export type ScanMethod = 'upload' | 'camera' | 'bulk';

// ─── Scan Status ────────────────────────────────────────────
export type ScanStatus = 'idle' | 'scanning' | 'success' | 'error';

// ─── 14 Barcode Formats ────────────────────────────────────
export type BarcodeFormat =
  | 'QR_CODE'      // Standard QR codes
  | 'DATA_MATRIX'  // 2D data matrix (logistics, pharma)
  | 'AZTEC'        // Transport tickets, boarding passes
  | 'PDF_417'      // ID cards, boarding passes
  | 'CODE_128'     // Shipping, supply chain
  | 'CODE_39'      // Automotive, defense
  | 'CODE_93'      // Canada Post, some retail
  | 'EAN_13'       // International product barcode
  | 'EAN_8'        // Small product barcode
  | 'UPC_A'        // US product barcode
  | 'UPC_E'        // Compressed US barcode
  | 'ITF'          // Shipping containers, cartons
  | 'CODABAR'      // Libraries, blood banks, FedEx
  | 'UNKNOWN';     // Unrecognized format

// ─── Scan Result ────────────────────────────────────────────
export interface ScanResult {
  id: string;          // Unique ID (timestamp36 + random36)
  content: string;     // Decoded text content (sanitized)
  type: 'url' | 'email' | 'phone' | 'wifi' | 'vcard' 
      | 'text' | 'sms' | 'geo' | 'other';
  format: BarcodeFormat;
  timestamp: number;   // Date.now()
  method: ScanMethod;
  bounds?: { x: number; y: number }[];  // Corner points for bounding box
}

// ─── History Entry ──────────────────────────────────────────
export interface ScanHistoryEntry extends ScanResult {
  label?: string;      // Optional user label
}

// ─── Bulk Job ───────────────────────────────────────────────
export interface BulkJob {
  id: string;
  file: File;
  fileName: string;
  fileSize: number;
  status: 'pending' | 'processing' | 'success' | 'error' | 'no-code';
  results: ScanResult[];
  error?: string;
  previewUrl?: string;
}

// ─── Exported Constants ─────────────────────────────────────
export const MAX_IMAGE_DIMENSION = 2048;   // Max canvas dimension
export const MAX_FILE_SIZE = 20 * 1024 * 1024;  // 20MB
export const MAX_BULK_FILES = 100;         // Max bulk images
export const ALLOWED_IMAGE_TYPES = [       // NO SVG (XSS risk)
  'image/png', 'image/jpeg', 'image/webp',
  'image/gif', 'image/bmp',
];

// ─── Exported Utility Functions ─────────────────────────────
export function sanitizeContent(content: string): string;
export function getSafeUrl(content: string): string | null;
export function getSafeGeoUrl(content: string): string | null;
export function maskSensitiveData(text: string): string;
export function createScanResult(content, method, format?, bounds?): ScanResult;
```

### worker-pool.ts exports

```typescript
export interface DecodedResult {
  content: string;
  format: string;     // BarcodeFormat as string
  bounds: { x: number; y: number }[];
}

export function getScannerPool(): ScannerWorkerPool;
```

### zxing-worker.ts exports

```typescript
export interface WorkerRequest {
  id: string;
  imageBuffer: ArrayBuffer;  // Zero-copy transfer
  width: number;
  height: number;
  scanMultiple: boolean;
}

export interface WorkerResponse {
  id: string;
  status: 'success' | 'error';
  results: DecodedResult[];
  error?: string;
}
```

---

## 5. State Management (scanner-store.ts)

### Store Shape

```typescript
interface ScannerState {
  // ── Basic ──────────────────────────────
  method: ScanMethod;              // 'upload' (default) | 'camera' | 'bulk'
  setMethod: (method) => void;     // Resets status, error, cameraError
  status: ScanStatus;              // 'idle' | 'scanning' | 'success' | 'error'
  setStatus: (status) => void;

  // ── Camera ─────────────────────────────
  cameraActive: boolean;
  setCameraActive: (active) => void;
  cameraFacing: 'environment' | 'user';  // Default: 'environment'
  setCameraFacing: (facing) => void;
  cameraError: string | null;
  setCameraError: (error) => void;

  // ── Torch & Zoom ───────────────────────
  torchActive: boolean;            // Default: false
  toggleTorch: () => void;
  setTorchActive: (active) => void;
  zoomLevel: number;               // 1.0 - 5.0, default: 1
  setZoom: (level) => void;        // Clamped to [1, 5]

  // ── Live Detections ────────────────────
  liveDetections: ScanResult[];    // Camera bounding box targets
  setLiveDetections: (detections) => void;

  // ── Current Result ─────────────────────
  currentResult: ScanResult | null;  // Single latest result (upload/camera)
  setCurrentResult: (result) => void;
  error: string | null;
  setError: (error) => void;

  // ── History ────────────────────────────
  history: ScanHistoryEntry[];     // Max 100 entries, newest first
  addResult: (content, method, format?, bounds?) => ScanResult;
  addDecodedResults: (decoded, method) => ScanResult[];
  clearHistory: () => void;
  removeFromHistory: (id) => void;

  // ── Flash Effect ───────────────────────
  flashActive: boolean;            // 400ms green flash on success
  setFlashActive: (active) => void;
  scanCount: number;               // Total scans this session

  // ── History UI ─────────────────────────
  historyOpen: boolean;
  setHistoryOpen: (open) => void;

  // ── Bulk ───────────────────────────────
  bulkJobs: BulkJob[];
  isBulkProcessing: boolean;
  bulkAbortController: AbortController | null;
  addBulkFiles: (files) => void;        // Capped at MAX_BULK_FILES
  updateBulkJob: (id, update) => void;  // Defensive: skips missing jobs
  removeBulkJob: (id) => void;
  clearBulkJobs: () => void;
  setIsBulkProcessing: (processing) => void;
  setBulkAbortController: (controller) => void;
  cancelBulkScan: () => void;           // Aborts + resets

  // ── Export ─────────────────────────────
  exportToCSV: () => void;        // UTF-8 BOM + CSV injection prevention
  exportToJSON: () => void;

  // ── Reset ──────────────────────────────
  resetAll: () => void;
}
```

### Key Behavior Rules

| Rule | Detail |
|------|--------|
| `addResult` for bulk | Returns result but does NOT update `currentResult`/`history`/`scanCount` |
| `addDecodedResults` for bulk | Same — bulk state lives in `bulkJobs[]` only |
| `flashActive` | Auto-clears after 400ms via `setTimeout` |
| `history` | Capped at 100 entries (FIFO — newest first) |
| `addBulkFiles` | Caps total at `MAX_BULK_FILES` (100), ignores overflow |
| `updateBulkJob` | Silently skips if job ID doesn't exist (defensive against stale async) |
| `setZoom` | Clamps to [1, 5] |
| `exportToCSV` | Adds UTF-8 BOM, escapes formula characters, includes timestamp |
| `maskSensitiveData` | Luhn-check credit cards, mask SSN pattern |

---

## 6. Worker Infrastructure

### ScannerWorkerPool Architecture

```
                    ┌─────────────────────┐
                    │  ScannerWorkerPool   │
                    │  (Lazy Singleton)    │
                    └─────────┬───────────┘
                              │
            ┌─────────────────┼─────────────────┐
            │                 │                  │
     ┌──────▼──────┐  ┌──────▼──────┐  ┌───────▼─────┐
     │  Worker[0]  │  │  Worker[1]  │  │  Worker[N]  │
     │  zxing.ts   │  │  zxing.ts   │  │  zxing.ts   │
     └─────────────┘  └─────────────┘  └─────────────┘
     
     Worker count = max(2, hardwareConcurrency - 2)
```

### Pool Lifecycle

| Phase | Behavior |
|-------|----------|
| **Lazy init** | Workers created on first `scan()` call, not on import |
| **Task dispatch** | Find first non-busy worker, or queue if all busy |
| **Zero-copy transfer** | `imageData.data.buffer` transferred directly (no clone) |
| **Queue overflow** | Max 200 tasks — drops scans if queue exceeds limit |
| **Abort support** | Each task can have `AbortSignal` — removes from queue on abort |
| **Error recovery** | Worker `onerror` marks it not-busy, processes next task |
| **Termination** | All workers `.terminate()`, all pending tasks resolve with `[]` |
| **SSR guard** | `getScannerPool()` throws if `typeof window === 'undefined'` |

### Worker Message Protocol

```
Main Thread → Worker:
{
  id: string,            // Task UUID
  imageBuffer: ArrayBuffer,  // Zero-copy transfer
  width: number,
  height: number,
  scanMultiple: boolean  // true = find ALL codes, false = stop on first
}

Worker → Main Thread:
{
  id: string,
  status: 'success' | 'error',
  results: DecodedResult[],
  error?: string
}
```

### zxing-worker.ts Decode Pipeline

```
1. Input Validation
   - dimensions > 0
   - buffer.byteLength > 0 (neutered buffer defense)
   - BPP auto-detect (4=RGBA, 3=RGB, else fill 128)

2. Build Luminance Source
   - RawImageDataLuminanceSource (custom, no canvas dependency)
   - BT.601 luminance: Y = 0.299R + 0.587G + 0.114B
   - Premultiplied alpha fix:
     - alpha=0 → white (255) — transparent PNG fix
     - alpha=255 → standard BT.601
     - 0<alpha<255 → un-premultiply then BT.601

3. Dual-Inversion Scan
   - Try normal luminance → HybridBinarizer → decode
   - Try inverted luminance → HybridBinarizer → decode
   - Deduplicate by content string

4. Multi-Scan (if scanMultiple=true)
   - Full image decode first
   - Then 9 quadrant/sub-region crops:
     - 4 quadrants (TL, TR, BL, BR)
     - Center 80% strip
     - 4 corner regions (60%×60%)
   - Cap at 10 results per inversion
   - Skip regions < 50×50px

5. Timeout (PENTEST 3.2)
   - Promise.race between decode and 15s timeout
   - If timeout wins, return [] (worker stays usable)

6. Self-Healing
   - Track readerErrorCount
   - After 10 consecutive errors, reset and re-create MultiFormatReader
   - Reader configured with TRY_HARDER + all 14 barcode formats
```

---

## 7. Component Architecture

### ScannerApp.tsx (2,110 lines) — Component Tree

```
ScannerApp (exported)
├── <main> with schema.org microdata
├── Flash overlay (AnimatePresence + flashActive)
│
├── SECTION A: Scanner Tool Area
│   ├── Title: "QR & Barcode Scanner"
│   ├── Method Tabs: Upload | Camera | Bulk
│   ├── Scan Result Overlay (if currentResult)
│   │   └── ScanResultPanel
│   │       ├── Success header (Check icon, type, method, time)
│   │       ├── Result card (type icon, label, format badge)
│   │       ├── Content display (PII-masked, monospace, scrollable)
│   │       └── Action buttons (Copy, Open, Share, Scan Again)
│   │
│   ├── Scanner Container (aspect-[7/4], rounded-2xl)
│   │   ├── UploadScanner (method === 'upload')
│   │   │   ├── Drop zone (dashed border, drag & drop)
│   │   │   ├── Folder + Upload icon animation
│   │   │   ├── Paste shortcut hint (Ctrl/⌘+V)
│   │   │   ├── File input (hidden, .png/.jpg/.webp/.gif/.bmp)
│   │   │   └── Error toast (AnimatePresence, red card)
│   │   │
│   │   ├── CameraScanner (method === 'camera')
│   │   │   ├── Idle state (dashed border, camera icon, "Open camera")
│   │   │   ├── Live state
│   │   │   │   ├── <video> element (object-cover)
│   │   │   │   ├── Hidden <canvas> for frame capture
│   │   │   │   ├── Overlay canvas (bounding boxes)
│   │   │   │   ├── Dark border frame (top/bottom/left/right)
│   │   │   │   ├── Scan line animation (emerald gradient)
│   │   │   │   ├── Corner brackets (emerald-400)
│   │   │   │   ├── Status badge ("Scanning..." + count)
│   │   │   │   └── Controls (Torch, Zoom slider, Flip, Stop)
│   │   │   └── Error state (red border, retry + upload buttons)
│   │   │
│   │   └── BulkScanner (method === 'bulk')
│   │       └── (entire BulkScanner component)
│   │
│   └── ScanHistoryPanel (below scanner)
│       ├── Toggle header (History badge + count)
│       ├── Export buttons (CSV, JSON)
│       ├── Clear button
│       └── History list (type icon, label, time, copy/delete)
│
├── SECTION B: Hero Banner (dark gradient)
├── SECTION C: "Why This Isn't Just Another Scanner" (3 cards)
├── SECTION D: Unmatched Features (4 cards)
├── SECTION E: Camera Hardware Integration (6 features)
├── SECTION F: Security & Privacy (6 features)
├── SECTION G: Who Is This Built For? (8 industry cards)
├── SECTION H: FAQ (5 items, accordion)
└── SECTION I: Footer CTA
```

### BulkScanner.tsx (1,085 lines) — Component Tree

```
BulkScanner (default export)
├── Drop zone (multi-file drag & drop)
├── File list grid (preview + status per file)
│   ├── Pending (gray)
│   ├── Processing (spinner)
│   ├── Success (green check + result count)
│   ├── No Code (amber warning)
│   └── Error (red X + error message)
├── Progress bar
├── Action buttons
│   ├── Start Scan (emerald)
│   ├── Cancel (red, shown during processing)
│   ├── Add More Files
│   ├── Clear All
│   └── Export (CSV / JSON, shown after results)
└── Results summary
```

---

## 8. Camera System Deep Dive

### Camera Lifecycle

```
IDLE → (user clicks) → startCamera() → SCANNING
SCANNING → (user clicks X) → handleStopScanning() → IDLE
SCANNING → (flip camera) → handleFlipCamera() → restart → SCANNING
SCANNING → (permission revoked) → videoTrack.onended → IDLE + error
SCANNING → (camera disconnected) → devicechange listener → toast
IDLE → (camera error) → ERROR state with retry/upload buttons
```

### Camera Refs

| Ref | Purpose |
|-----|---------|
| `videoRef` | DOM `<video>` element |
| `canvasRef` | Hidden canvas for frame capture |
| `overlayCanvasRef` | Bounding box overlay |
| `animationRef` | requestAnimationFrame ID (for cancel) |
| `streamRef` | Current MediaStream (for track stop) |
| `ctxRef` | Canvas 2D context (reused, not recreated per frame) |
| `scanLoopActive` | Boolean flag — false stops tick loop |
| `cameraVersionRef` | Incremented on each start — discards stale streams |
| `scanInFlightRef` | True while worker processing — prevents queue backlog |
| `previousDetectionKeysRef` | Map<content, timestamp> — 3s dedup cooldown |
| `videoTrackRef` | Current video track — for torch/zoom/onended |
| `droppedFrameCountRef` | Dev-mode monitoring counter |

### Bounding Box Rendering

The overlay canvas uses **object-cover-aware scaling** to map video coordinates to screen coordinates:

```
coverScale = max(rect.width / videoWidth, rect.height / videoHeight)
scaledW = videoWidth * coverScale
scaledH = videoHeight * coverScale
offsetX = (rect.width - scaledW) / 2
offsetY = (rect.height - scaledH) / 2

For each detection with bounds[]:
  canvasX = bounds[i].x * coverScale + offsetX
  canvasY = bounds[i].y * coverScale + offsetY
```

### Camera Error Messages

| Error Name | User Message |
|------------|-------------|
| `NotAllowedError` | "Camera permission denied. Please allow camera access..." |
| `NotFoundError` | "No camera found. Please connect a camera..." |
| `NotReadableError` | "Camera is already in use by another application..." |
| `OverconstrainedError` | "Requested camera type not available..." |
| `TypeError` | "Camera not supported in this browser..." |
| Other | "Camera error. Try image upload instead." |

---

## 9. Upload System Deep Dive

### Upload Validation Pipeline

```
1. File type check: ALLOWED_IMAGE_TYPES.includes(file.type)
   ❌ SVG blocked (XSS risk)

2. File size check: file.size ≤ 20MB

3. Zero-byte check: file.size === 0 → "Empty file"

4. Image load: new Image() + URL.createObjectURL()
   ❌ onerror → "Failed to load image..."

5. Decompression bomb check:
   a. dimensions ≤ 0 → "Invalid image dimensions"
   b. dimension > 16,384 → "Image dimensions too large"
   c. pixels > 4M AND bytes-per-pixel < 0.5 → "Suspiciously small file"

6. Canvas draw + blank check:
   a. Fill white background (transparent PNG fix)
   b. drawImage(img, 0, 0)
   c. isCanvasBlank() → 5-point sample check
   ❌ blank → "Canvas not available or image appears blank"

7. Worker pool scan: getScannerPool().scan(imageData, w, h, true)
   ✅ results.length > 0 → addDecodedResults()
   ❌ results.length === 0 → "No barcode or QR code found..."
```

### Clipboard Paste

```typescript
// Global paste listener (only when not already processing)
document.addEventListener('paste', (e) => {
  if (processing) return;
  for (item of e.clipboardData.items) {
    if (item.type.startsWith('image/')) {
      e.preventDefault();
      processImage(item.getAsFile());
      return;
    }
  }
});
```

---

## 10. Bulk Scanner Deep Dive

### Parallel Processing Algorithm

```
1. Filter pending jobs
2. Create AbortController
3. Process N concurrent jobs (N = worker pool size)
4. For each job:
   a. Mark as 'processing'
   b. Create preview ObjectURL
   c. Load Image from ObjectURL
   d. Decompression bomb check
   e. downscaleImage()
   f. pool.scan(imageData, w, h, true, abortSignal)
   g. On success: mark 'success', store results
   h. On no code: mark 'no-code'
   i. On error: mark 'error', store message
   j. Revoke ObjectURL
5. After all done: setIsBulkProcessing(false)
```

### Bulk File Validation

- Max 100 files total
- Each file validated individually
- Failed files don't block others
- ObjectURLs revoked after processing
- AbortController cancels all in-flight scans

---

## 11. Security & Privacy Architecture

### Defense Layers

| # | Vector | Defense | Where |
|---|--------|---------|-------|
| 1 | Decompression bomb | Dimension check + BPP ratio | ScannerApp, BulkScanner |
| 2 | Neutered buffer | byteLength === 0 check | worker-pool, zxing-worker |
| 3 | Stale async updates | Job existence check before update | scanner-store.updateBulkJob |
| 4 | Worker queue overflow | MAX_QUEUE_SIZE=200 | worker-pool |
| 5 | Invalid BPP | Auto-detect RGBA/RGB, validate buffer size | zxing-worker |
| 6 | XSS via SVG | SVG not in ALLOWED_IMAGE_TYPES | scanner-store |
| 7 | XSS via URL scheme | Blocks javascript:, data:, vbscript:, file: | scanner-store.isUrlSafe |
| 8 | Control char injection | Strips \x00-\x20\x7f before URL check | scanner-store.isUrlSafe |
| 9 | CSV injection | Escapes =, +, -, @, \t, \r with single quote | scanner-store.escapeCsvCell |
| 10 | CSV leading space bypass | trimStart() before formula check | scanner-store.escapeCsvCell |
| 11 | PII exposure | maskSensitiveData() for display, original for copy | scanner-store |
| 12 | Credit card Luhn check | Validates CC numbers before masking | scanner-store |
| 13 | SSN pattern mask | \d{3}-\d{2}-\d{4} → \*-\*-\* | scanner-store |
| 14 | WASM hang | 15s decode timeout per worker | zxing-worker |
| 15 | Worker crash | Self-healing reader after 10 errors | zxing-worker |
| 16 | Zero data retention | No server upload, all browser-based | Architecture |

### URL Validation Details

```typescript
// Blocks these schemes (with control char stripping):
const DANGEROUS_SCHEMES = ['javascript:', 'data:', 'vbscript:', 'file:'];

// Example bypasses prevented:
// java\tscript:alert(1)    → stripped → javascript: → BLOCKED
// java\nscript:alert(1)    → stripped → javascript: → BLOCKED
// ja\x00vaScript:alert(1)  → stripped → javascript: → BLOCKED

// getSafeUrl() also validates:
// - Must parse as valid URL
// - Protocol must be http: or https:
// - Returns null for anything else
```

---

## 12. Image Processing Pipeline

### downscaleImage() — Step by Step

```typescript
function downscaleImage(img: HTMLImageElement, maxDim: number) {
  let w = img.naturalWidth;
  let h = img.naturalHeight;

  // Step 1: Calculate scaled dimensions
  if (w > maxDim || h > maxDim) {
    const ratio = Math.min(maxDim / w, maxDim / h);
    w = Math.max(1, Math.round(w * ratio));
    h = Math.max(1, Math.round(h * ratio));
  }

  // Step 2: Create canvas
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return { canvas, width: w, height: h, ctx: null };

  // Step 3: WHITE BACKGROUND — compositing fix
  // Transparent PNGs become gray sludge without this
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, w, h);

  // Step 4: Draw image on top of white
  ctx.drawImage(img, 0, 0, w, h);

  // Step 5: Blank check — race condition detection
  if (isCanvasBlank(ctx, w, h)) {
    return { canvas, width: w, height: h, ctx: null };  // ← ctx=null signals failure
  }

  return { canvas, width: w, height: h, ctx };
}
```

### isCanvasBlank() — 5-Point Sampling

```
Samples: top-left, top-right, bottom-left, bottom-right, center
Checks: all-transparent, all-black, or all-white → likely blank
Why: Catches race condition where drawImage() runs before image fully decodes
```

### Premultiplied Alpha Fix (in zxing-worker)

```
For each pixel in RGBA data:
  if alpha === 0:       → luminance = 255 (white) — QR on transparent bg
  if alpha === 255:     → standard BT.601
  if 0 < alpha < 255:   → un-premultiply first, then BT.601

Why: Browser canvas stores premultiplied alpha.
  A semi-transparent black pixel (R=0,G=0,B=0,A=128) stores as (0,0,0,128).
  Without un-premultiply, BT.601 gives Y=0 (black), but the actual color
  depends on what's behind it. With white background compositing, it should
  be ~128 (mid-gray). The fix handles this correctly.
```

---

## 13. API Route (Server-Side Fallback)

**File:** `src/app/api/scan/route.ts` (160 lines)
**Status:** ⚠️ NOT used by client-side scanner. Exists as server-side fallback.

### How It Works

```
POST /api/scan
Content-Type: application/json  →  { image: "base64..." }
Content-Type: multipart/form-data  →  file field "image"

1. Size check: max 10MB base64
2. Sharp: resize to max 2048px, ensureAlpha, raw RGBA
3. jsQR: decode with inversionAttempts: 'attemptBoth'
4. Return: { success, data: { content, type, location } }
```

### Why It's Not Used

The client-side scanner uses Web Workers instead of this API route because:
- **Zero latency** — no network round-trip
- **Privacy** — images never leave the device
- **Offline capable** — works without internet
- **Better decoders** — @zxing/library supports 14 formats (jsQR only does QR)

---

## 14. Page Integration

### ToolContentRouter in page.tsx

```typescript
// When mode === 'scanner':
if (mode === 'scanner') {
  return (
    <div className="flex-1 min-h-0 overflow-y-auto scroll-smooth">
      <ScannerApp />
    </div>
  );
}
```

### Mode Navigation

```
AppHeader → "Scanner" button → handleNavClick('scanner') → setMode('scanner')
ToolContentRouter detects mode change → renders ScannerApp
Browser tab title: "Free QR Code Scanner — Scan & Decode Instantly | QRForge PRO"
```

---

## 15. What's Missing / Enhancement Blueprint

### Current Gaps

| # | Gap | Impact |
|---|-----|--------|
| 1 | `ScannerLandingPage.tsx` exists but is NOT used | Missing 12 SEO sections below the scanner tool |
| 2 | `ScannerAdSection.tsx` exists but is NOT used | Duplicate SEO content, unused |
| 3 | No `ScannerEnhanced.tsx` wrapper | ScannerApp renders without SEO content below |
| 4 | WiFi scan result has no "Connect" action | User must manually copy SSID/password |
| 5 | vCard scan result has no "Add to Contacts" | User must manually copy vCard |
| 6 | No scan statistics panel | No session summary (codes by type, method, etc.) |
| 7 | No keyboard shortcuts | No Esc to stop camera, no 1/2/3 for tab switch |
| 8 | No sound/haptic on scan | No audio feedback option |
| 9 | No scan result "Create QR" link | Can't convert scanned content back to QR |
| 10 | No persistent history (IndexedDB) | History lost on page refresh |
| 11 | API route uses jsQR (QR only) | Should use @zxing/library for all 14 formats server-side |
| 12 | No image preview in upload scanner | User can't see what they uploaded |

### Enhancement Architecture (What to Build)

```
NEW FILE: src/components/qr/ScannerEnhanced.tsx
─────────────────────────────────────────────────
Purpose: Wrapper that renders ScannerApp + 12 SEO sections below
Does NOT modify ScannerApp.tsx (read-only)

Structure:
  <ScannerApp />  ← existing scanner, untouched
  <Section1 /> 14 Barcode Formats Grid
  <Section2 /> 3 Professional Scanning Modes
  <Section3 /> Enterprise Security & Privacy
  <Section4 /> Camera Hardware Integration
  <Section5 /> Industry Use Cases (8 cards)
  <Section6 /> Scanner vs Competition Table
  <Section7 /> How Scanning Works (4 steps)
  <Section8 /> Technical Specifications
  <Section9 /> Advanced Image Processing
  <Section10 /> Scan History & Export
  <Section11 /> FAQ (8 items, Accordion)
  <Section12 /> CTA Section
  <PremiumFooter />

UPDATE: src/app/page.tsx
──────────────────────────
Change: ToolContentRouter uses ScannerEnhanced instead of ScannerApp
  if (mode === 'scanner') {
    return (
      <div className="flex-1 min-h-0 overflow-y-auto scroll-smooth">
        <ScannerEnhanced />   ← changed from <ScannerApp />
      </div>
    );
  }
```

### Component Hierarchy (After Enhancement)

```
page.tsx
└── ToolContentRouter
    └── mode === 'scanner'
        └── ScannerEnhanced  ← NEW WRAPPER
            ├── ScannerApp   ← UNTOUCHED
            │   ├── CameraScanner
            │   ├── UploadScanner
            │   ├── BulkScanner
            │   ├── ScanResultPanel
            │   └── ScanHistoryPanel
            ├── SEO Section 1-12  ← NEW
            └── PremiumFooter     ← NEW
```

---

## Summary Statistics

| Metric | Value |
|--------|-------|
| Total scanner code | ~5,500 lines |
| Core component | ScannerApp.tsx (2,110 lines) |
| Bulk scanner | BulkScanner.tsx (1,085 lines) |
| State management | scanner-store.ts (557 lines) |
| Worker pool | worker-pool.ts (341 lines) |
| Decode worker | zxing-worker.ts (467 lines) |
| Server API | route.ts (160 lines, unused) |
| Unused landing pages | ScannerLandingPage (865) + ScannerAdSection (848) |
| Supported formats | 14 barcode formats |
| Security defenses | 16 layers |
| Max image size | 20MB / 16,384px |
| Max bulk files | 100 |
| History limit | 100 entries |
| Camera scan rate | ~24fps |
| Worker count | max(2, hardwareConcurrency - 2) |
| Decode timeout | 15 seconds |
| Dedup cooldown | 3 seconds |

---

**This document is the complete A-to-Z architecture of the Scanner tool. All existing code is READ-ONLY — do not modify, remove, or replace anything. Use this as the blueprint for building the `ScannerEnhanced.tsx` wrapper.**
