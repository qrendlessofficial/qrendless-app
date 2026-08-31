# QRForge PRO Scanner -- Production-Grade Stress Testing Playbook

**Document ID:** QRFORGE-STRESS-PLAYBOOK-v1.0
**Classification:** Internal -- QA/SRE
**Last Updated:** 2026-03-04
**Owner:** Principal QA SRE

---

## Table of Contents

1. [Document Scope and Architecture Summary](#1-document-scope-and-architecture-summary)
2. [Scenario 1: The "United Nations" Format Compatibility Test](#2-scenario-1-the-united-nations-format-compatibility-test)
3. [Scenario 2: The 2,000-Image Bulk Marathon](#3-scenario-2-the-2000-image-bulk-marathon)
4. [Scenario 3: The Camera "Shelf Sweep"](#4-scenario-3-the-camera-shelf-sweep)
5. [Scenario 4: The Adversarial Real-World Pipeline](#5-scenario-4-the-adversarial-real-world-pipeline)
6. [Appendix A: DevTools Quick-Reference Cheat Sheet](#6-appendix-a-devtools-quick-reference-cheat-sheet)
7. [Appendix B: Failure Mode Taxonomy](#7-appendix-b-failure-mode-taxonomy)

---

## 1. Document Scope and Architecture Summary

### 1.1 System Under Test

QRForge PRO Scanner is a 100% browser-based multi-format barcode and QR code scanner. No server-side processing occurs; all decoding runs client-side via ZXing WASM inside a Web Worker pool.

### 1.2 Core Files and Responsibilities

| File | Lines | Role |
|------|-------|------|
| `src/workers/zxing-worker.ts` | 467 | ZXing WASM decoder running off-main-thread. Supports 14 barcode formats via `DecodeHintType.POSSIBLE_FORMATS`. Custom `RawImageDataLuminanceSource` with BT.601 luminance + premultiplied alpha fix. Dual-inversion scan (normal + inverted). Multi-scan mode: 9 quadrant crops. 15-second WASM timeout via `Promise.race`. Self-healing reader (re-creates after `MAX_READER_ERRORS=10`). Buffer validation: rejects neutered (0-byte) buffers, auto-detects RGBA (4 BPP) vs RGB (3 BPP). |
| `src/lib/worker-pool.ts` | 341 | Lazy singleton `ScannerWorkerPool`. Spawns `Math.max(2, navigator.hardwareConcurrency - 2)` workers. Zero-copy `ArrayBuffer` transfer for camera frames. Queue depth cap: `MAX_QUEUE_SIZE=200`. `isKeepingUp` property for backlog monitoring. `terminate()` resolves all pending tasks gracefully. |
| `src/lib/scanner-store.ts` | 557 | Zustand store. `currentResult` + `history` (max 100) for single scans only. `bulkJobs[]` isolated from single-scan state. `addResult()` with `method='bulk'` returns without touching `currentResult/history`. PII masking (Luhn credit card, SSN). CSV injection prevention. URL safety validation. `MAX_BULK_FILES=100`, `MAX_FILE_SIZE=20MB`, `MAX_IMAGE_DIMENSION=2048px`. |
| `src/components/qr/ScannerApp.tsx` | 2110 | 3 tabs (Upload, Camera, Bulk). Camera: 24fps scan loop with `scanInFlightRef`. `DEDUP_COOLDOWN_MS=3000`. `previousDetectionKeysRef` Map (bounded at 500, prunes to 250). Object-cover-aware bounding box drawing. Uses `useScannerStore.getState()` in async callbacks. |
| `src/components/qr/BulkScanner.tsx` | 1085 | Parallel processing with concurrency = worker count. `AbortController` per session. ObjectURL cleanup on unmount. Decompression bomb defense (`SUSPICIOUS_RATIO=0.5` for >4MP images). Canvas blank check (VECTOR 1). Buffer neutering check (VECTOR 2). Uses `createScanResult` (not `addResult`) to avoid overwriting single-scan state. |

### 1.3 Key Constants Reference

| Constant | Value | Location |
|----------|-------|----------|
| `DECODE_TIMEOUT_MS` | 15,000 (15s) | `zxing-worker.ts:63` |
| `MAX_QUEUE_SIZE` | 200 | `worker-pool.ts:38` |
| `MAX_HISTORY` | 100 | `scanner-store.ts:360` |
| `MAX_BULK_FILES` | 100 | `scanner-store.ts:196` |
| `MAX_FILE_SIZE` | 20MB | `scanner-store.ts:194` |
| `MAX_IMAGE_DIMENSION` | 2048px | `scanner-store.ts:192` |
| `DEDUP_COOLDOWN_MS` | 3,000 (3s) | `ScannerApp.tsx:278` |
| `previousDetectionKeysRef` cap | 500 (prune to 250) | `ScannerApp.tsx:662-666` |
| `MAX_READER_ERRORS` | 10 | `zxing-worker.ts:177` |
| `ABSOLUTE_MAX_DIM` | 16384 | `ScannerApp.tsx:1031`, `BulkScanner.tsx:543` |
| `SUSPICIOUS_RATIO` | 0.5 | `ScannerApp.tsx:1032`, `BulkScanner.tsx:544` |
| Camera throttle interval | 42ms (~24fps) | `ScannerApp.tsx:588` |
| Multi-scan result cap | 10 per inversion | `zxing-worker.ts:270` |
| Quadrant crop minimum | 50px | `zxing-worker.ts:271` |
| Flash animation duration | 400ms | `scanner-store.ts:423-425` |
| Allowed image types | png, jpeg, webp, gif, bmp | `scanner-store.ts:198-204` |

### 1.4 State Isolation Model (VECTOR 3 -- Critical)

This is the most important architectural invariant to verify during testing:

- `addResult(content, 'bulk', ...)` -- Returns the result object WITHOUT updating `currentResult` or `history`. See `scanner-store.ts:411-413`.
- `addDecodedResults(results, 'bulk')` -- Returns `ScanResult[]` WITHOUT updating `currentResult`, `history`, `status`, `flashActive`, or `scanCount`. See `scanner-store.ts:441-442`.
- `createScanResult(...)` -- Pure factory function that NEVER touches the Zustand store. See `scanner-store.ts:272-288`. Used exclusively by `BulkScanner.tsx:586-588`.
- `updateBulkJob(id, update)` -- Has defensive check: skips update if the job was already removed from `bulkJobs[]`. See `scanner-store.ts:502-508`.

---

## 2. Scenario 1: The "United Nations" Format Compatibility Test

### 2.1 Objective

Prove the ZXing WASM engine decodes all 14 claimed barcode formats, not just QR_CODE. Verify that the `BarcodeFormat` label displayed in the UI matches the expected format (no misidentification). Additionally, confirm that damaged/degraded codes either decode successfully (via `TRY_HARDER` hints) or fail gracefully with a "No barcode found" error message -- never a WASM crash or worker hang.

### 2.2 Prerequisites

**Software:**
- Node.js >= 18.x
- npm packages: `qrcode`, `bwip-js`, `sharp`, `canvas`
- Chrome >= 120 with DevTools
- QRForge PRO running on `localhost` (HTTPS for camera)

**Hardware:**
- Test machine with at least 4 CPU cores (worker pool spawns `Math.max(2, navigator.hardwareConcurrency - 2)` workers)
- Second monitor or phone for displaying camera test targets (optional, for manual camera verification)

**Environment:**
- `NODE_ENV=development` (enables dev-mode console warnings for VECTOR 2/4/5 diagnostics)
- Chrome DevTools Protocol access enabled

### 2.3 Test Data Generation

Save the following script as `generate-format-test-images.mjs` and execute it:

```javascript
#!/usr/bin/env node
/**
 * QRForge PRO -- Format Compatibility Test Image Generator
 * Generates 20 test images: 14 barcode formats + 6 damaged QR variations.
 *
 * Usage:
 *   npm install qrcode bwip-js sharp
 *   node generate-format-test-images.mjs
 *
 * Output: ./test-images-format/ directory with 20 PNG files
 */

import fs from 'fs';
import path from 'path';
import QRCode from 'qrcode';
import bwipjs from 'bwip-js';
import sharp from 'sharp';

const OUT_DIR = './test-images-format';

if (!fs.existsSync(OUT_DIR)) fs.mkdirSync(OUT_DIR, { recursive: true });

// ─── Helper: Generate 1D barcode via bwip-js ────────────────────────────────

function generateBwip(type, text, filename) {
  return new Promise((resolve, reject) => {
    bwipjs.toBuffer(
      {
        bcid: type,
        text: text,
        scale: 3,
        includetext: true,
        textxalign: 'center',
      },
      (err, pngBuffer) => {
        if (err) return reject(err);
        fs.writeFileSync(path.join(OUT_DIR, filename), pngBuffer);
        console.log(`  [OK] ${filename} (${type})`);
        resolve();
      }
    );
  });
}

// ─── Helper: Generate QR-family code via qrcode library ─────────────────────

async function generateQR(text, filename, options = {}) {
  const buffer = await QRCode.toBuffer(text, {
    type: 'png',
    width: options.width || 400,
    margin: 2,
    errorCorrectionLevel: options.ecLevel || 'M',
    color: options.color || { dark: '#000000', light: '#FFFFFF' },
  });
  fs.writeFileSync(path.join(OUT_DIR, filename), buffer);
  console.log(`  [OK] ${filename} (QR_CODE)`);
}

// ─── Helper: Apply image degradation via sharp ──────────────────────────────

async function degradeImage(inputFilename, outputFilename, transform) {
  const inputPath = path.join(OUT_DIR, inputFilename);
  const outputPath = path.join(OUT_DIR, outputFilename);
  let pipeline = sharp(inputPath);
  if (transform) pipeline = transform(pipeline);
  const buffer = await pipeline.png().toBuffer();
  fs.writeFileSync(outputPath, buffer);
  console.log(`  [OK] ${outputFilename} (degraded)`);
}

// ─── Main Generation ────────────────────────────────────────────────────────

async function main() {
  console.log('Generating 14 standard format test images...\n');

  // 1. QR_CODE
  await generateQR('https://qrforge.test/format/qr', '01-qr-code.png');

  // 2. DATA_MATRIX (bwip-js)
  await generateBwip('datamatrix', 'DATAMATRIX-TEST-01', '02-data-matrix.png');

  // 3. AZTEC (bwip-js)
  await generateBwip('azteccode', 'AZTEC-TEST-01', '03-aztec.png');

  // 4. PDF_417 (bwip-js)
  await generateBwip('pdf417', 'PDF417-TEST-01', '04-pdf417.png');

  // 5. CODE_128
  await generateBwip('code128', 'CODE128-TEST-01', '05-code128.png');

  // 6. CODE_39
  await generateBwip('code39', 'CODE39-01', '06-code39.png');

  // 7. CODE_93
  await generateBwip('code93', 'CODE93-01', '07-code93.png');

  // 8. EAN_13
  await generateBwip('ean13', '5901234123457', '08-ean13.png');

  // 9. EAN_8
  await generateBwip('ean8', '9638507', '09-ean8.png');

  // 10. UPC_A
  await generateBwip('upca', '012345678905', '10-upc-a.png');

  // 11. UPC_E
  await generateBwip('upce', '01234565', '11-upc-e.png');

  // 12. ITF
  await generateBwip('itf14', '15400141288763', '12-itf.png');

  // 13. CODABAR
  await generateBwip('codabar', 'A12345B', '13-codabar.png');

  // 14. RSS_14 (GS1 Databar) -- bwip-js uses 'databaromni'
  await generateBwip('databaromni', '01041234567890', '14-rss14.png');

  console.log('\nGenerating 6 damaged/blurry QR code variations...\n');

  // 15. Rotated QR (45 degrees)
  await degradeImage('01-qr-code.png', '15-qr-rotated-45.png', (p) =>
    p.rotate(45, { background: { r: 255, g: 255, b: 255, alpha: 1 } })
  );

  // 16. Blurry QR (Gaussian blur)
  await degradeImage('01-qr-code.png', '16-qr-blurry.png', (p) =>
    p.blur(3)
  );

  // 17. Low contrast QR
  await degradeImage('01-qr-code.png', '17-qr-low-contrast.png', (p) =>
    p.linear(0.5, 100) // Reduce contrast: out = 0.5*in + 100
  );

  // 18. Partially occluded QR (white rectangle covering bottom-right)
  await degradeImage('01-qr-code.png', '18-qr-partial-occlusion.png', async (p) => {
    const meta = await p.metadata();
    const w = meta.width;
    const h = meta.height;
    // Create a white rectangle overlay for bottom-right 30%
    const overlay = Buffer.from(
      `<svg width="${w}" height="${h}">
        <rect x="${Math.floor(w * 0.7)}" y="${Math.floor(h * 0.7)}" width="${Math.ceil(w * 0.3)}" height="${Math.ceil(h * 0.3)}" fill="white"/>
      </svg>`
    );
    return p.composite([{ input: overlay, blend: 'over' }]);
  });

  // 19. Inverted colors QR (white on black)
  await generateQR('https://qrforge.test/format/inverted', '19-qr-inverted.png', {
    color: { dark: '#FFFFFF', light: '#000000' },
  });

  // 20. Tiny QR (100px, low error correction)
  await generateQR('https://qrforge.test/format/tiny', '20-qr-tiny.png', {
    width: 100,
    ecLevel: 'L',
  });

  console.log('\nDone. 20 test images written to ./test-images-format/');
}

main().catch(console.error);
```

**Execution:**

```bash
mkdir -p test-images-format
npm install qrcode bwip-js sharp
node generate-format-test-images.mjs
```

### 2.4 Step-by-Step Procedure

#### Phase A: Standard Format Decoding (Images 01-14)

1. Launch QRForge PRO in Chrome.
2. Navigate to the **Upload** tab.
3. For each image `01-qr-code.png` through `14-rss14.png`:
   a. Click the upload area or drag the image file into the drop zone.
   b. Wait for the scan result to appear in the result panel.
   c. Record the **Format badge** displayed in the result panel (e.g., "QR Code", "Code 128", "EAN-13").
   d. Click "Scan Again" to reset, or press the upload area again.
4. After all 14 images, verify the following format-to-label mapping:

| Image | Expected Format (ZXing) | Expected UI Label (from `getFormatLabel()`) |
|-------|------------------------|----------------------------------------------|
| 01 | QR_CODE | "QR Code" |
| 02 | DATA_MATRIX | "Data Matrix" |
| 03 | AZTEC | "Aztec" |
| 04 | PDF_417 | "PDF417" |
| 05 | CODE_128 | "Code 128" |
| 06 | CODE_39 | "Code 39" |
| 07 | CODE_93 | "Code 93" |
| 08 | EAN_13 | "EAN-13" |
| 09 | EAN_8 | "EAN-8" |
| 10 | UPC_A | "UPC-A" |
| 11 | UPC_E | "UPC-E" |
| 12 | ITF | "ITF" |
| 13 | CODABAR | "Codabar" |
| 14 | RSS_14 | "Barcode" (RSS_14 not in `toBarcodeFormat()` map, falls through to 'UNKNOWN') |

**Note on RSS_14:** The `toBarcodeFormat()` function in `scanner-store.ts:80-96` does NOT include `RSS_14` or `RSS_EXPANDED` in its mapping table. ZXing may return `BarcodeFormat.RSS_14` as a string, which will map to `'UNKNOWN'` and display as "Barcode" in the UI. This is a known limitation -- verify the decode succeeds and the format string in the worker response is "RSS_14", even though the UI shows "Barcode".

#### Phase B: Damaged/Blurry Code Resilience (Images 15-20)

5. For each degraded image `15-qr-rotated-45.png` through `20-qr-tiny.png`:
   a. Upload the image via the Upload tab.
   b. Record the outcome:
      - **Success:** Result panel shows decoded content with format "QR Code".
      - **Graceful failure:** Error message "No barcode or QR code found in this image" appears. No WASM crash, no worker hang, no browser tab freeze.
6. For image `19-qr-inverted.png` (white-on-black QR):
   a. Upload the image.
   b. This MUST decode successfully. The `decodeWithInversion()` function in `zxing-worker.ts:226-331` explicitly tries `InvertedLuminanceSource` as the second pass. If this fails, the dual-inversion scan is broken.

#### Phase C: Bulk Mode Format Verification

7. Switch to the **Bulk** tab.
8. Drag all 14 standard format images into the bulk drop zone.
9. Click "Start Scan".
10. Verify each job's result card shows the correct format label.
11. Verify `currentResult` and `history` in the Zustand store were NOT modified by the bulk scan (VECTOR 3 isolation).

### 2.5 DevTools Monitoring Setup

**Console Tab:**
1. Open DevTools (F12 or Ctrl+Shift+I).
2. Navigate to Console tab.
3. Enable "Preserve log" to capture any worker errors across uploads.
4. Filter by level: Verbose + Warnings + Errors.
5. Watch for:
   - `[QRForge Worker Pool] VECTOR 2: Neutered buffer detected` -- indicates a buffer was transferred twice.
   - `[QRForge Worker] VECTOR 5: Buffer size ... suggests RGB (3 BPP)` -- indicates non-standard buffer format.
   - Any `WebAssembly` error messages indicating WASM crash.

**Network Tab:**
1. Not applicable -- all processing is client-side. However, verify no network requests are made during scanning.

**Sources Tab -- Worker Inspection:**
1. In DevTools, go to Sources tab.
2. In the left panel, expand "Threads" to see Web Workers.
3. Each worker runs `zxing-worker.ts`. Verify `readerErrorCount` stays at 0 (success resets it per `zxing-worker.ts:442`).

### 2.6 Pass/Fail Criteria

| Criterion | Threshold | Pass Condition |
|-----------|-----------|----------------|
| Standard format decode rate | 13/14 (93%) minimum | At least 13 of 14 standard formats decode correctly. RSS_14 may fail due to ZXing JS limitations -- document separately. |
| Format label accuracy | 100% of decoded results | Every decoded result shows the correct format label from `getFormatLabel()`. No misidentification (e.g., CODE_39 must not show as CODE_128). |
| Inverted QR decode | Must succeed | Image 19 (white-on-black) MUST decode. Dual-inversion is a core feature. |
| Damaged code crash rate | 0% | No WASM crash, worker hang, or browser tab freeze on any degraded image. |
| Graceful failure messages | 100% | Failed decodes show "No barcode or QR code found" -- not generic errors, not WASM stack traces. |
| Worker self-heal | No persistent errors | After any decode error, `readerErrorCount` resets to 0 on next success (`zxing-worker.ts:442`). Verify no `MAX_READER_ERRORS` threshold is ever reached during normal testing. |
| DECODE_TIMEOUT_MS | No timeout | No single decode should take longer than 15 seconds. If a degraded image takes longer, the `Promise.race` at `zxing-worker.ts:431` returns an empty result. |
| Bulk state isolation | 100% | After Phase C, `currentResult` and `history` contain ONLY the last upload-mode scan from Phase A. No bulk results leaked into single-scan state. |

### 2.7 Known Failure Modes

| Failure Mode | Code Path | Root Cause | Expected Behavior |
|-------------|-----------|------------|-------------------|
| RSS_14 / RSS_EXPANDED returns 'UNKNOWN' | `scanner-store.ts:80-96` (`toBarcodeFormat`) | `RSS_14` and `RSS_EXPANDED` are not in the `map` object. ZXing returns the string "RSS_14" but the store maps it to 'UNKNOWN'. | UI shows "Barcode" instead of "RSS-14". Decode still succeeds. |
| Inverted QR fails to decode | `zxing-worker.ts:226-331` (`decodeWithInversion`) | If `InvertedLuminanceSource` constructor throws, the second inversion pass is skipped. The `for (const source of sources)` loop catches per-source errors. | Only normal luminance is tried; inverted QR may not decode. |
| Blurry QR decodes as wrong format | `zxing-worker.ts:183-208` (`getReader`) | `TRY_HARDER` is always set, but very blurry images may cause ZXing to hallucinate patterns, potentially misidentifying format. | Decoded content is garbage, but no crash. Verify content matches expected payload. |
| Rotated QR (45 degrees) fails | `zxing-worker.ts:257-267` (quadrant crops) | Quadrant crops don't help with rotation. ZXing's `HybridBinarizer` handles some rotation, but 45 degrees is extreme. | Graceful "No code found" error. |
| Transparent PNG appears as gray sludge | `zxing-worker.ts:88-123` (`calculateLuminance`) | If `alpha=0 -> white` path is bypassed (regression), transparent pixels get luminance 0 (black), making the QR code unreadable. | Fix verified by Image 01 decoding correctly with transparent PNGs. |
| Tiny QR (100px) fails | `zxing-worker.ts:271` | Quadrant crops skip regions where `w < 50 || h < 50`. Full image scan should still attempt, but low resolution may prevent decode. | Graceful "No code found" or successful decode with 'L' error correction. |

---

## 3. Scenario 2: The 2,000-Image Bulk Marathon

### 3.1 Objective

Verify that 2,000 QR code images process without memory leaks, UI freezes, or data loss, while navigating the 100-file batch limit (`MAX_BULK_FILES=100`). Prove that ObjectURLs are properly revoked, the worker pool queue does not overflow, and the Zustand store size remains bounded.

### 3.2 Prerequisites

**Software:**
- Node.js >= 18.x
- npm packages: `qrcode`
- Chrome >= 120 with DevTools
- At least 2GB free disk space for 2,000 PNG images (~50KB each)

**Environment:**
- `NODE_ENV=development`
- Chrome launched with `--js-flags="--max-old-space-size=4096"` (default V8 heap)
- Close all other tabs to minimize memory noise

### 3.3 Test Data Generation

Save the following script as `generate-bulk-test-images.mjs` and execute it:

```javascript
#!/usr/bin/env node
/**
 * QRForge PRO -- Bulk Marathon Test Image Generator
 * Generates 2,000 unique QR code PNG images encoding "SCAN-0001" to "SCAN-2000".
 *
 * Usage:
 *   npm install qrcode
 *   node generate-bulk-test-images.mjs
 *
 * Output: ./test-images-bulk/ directory with 2,000 PNG files
 *         Organized into 20 subdirectories of 100 files each for batch testing.
 */

import fs from 'fs';
import path from 'path';
import QRCode from 'qrcode';

const TOTAL = 2000;
const BATCH_SIZE = 100;
const BATCHES = TOTAL / BATCH_SIZE; // 20
const BASE_DIR = './test-images-bulk';

async function main() {
  console.log(`Generating ${TOTAL} QR code images in ${BATCHES} batches of ${BATCH_SIZE}...\n`);

  for (let batch = 0; batch < BATCHES; batch++) {
    const batchDir = path.join(BASE_DIR, `batch-${String(batch + 1).padStart(2, '0')}`);
    if (!fs.existsSync(batchDir)) fs.mkdirSync(batchDir, { recursive: true });

    const startId = batch * BATCH_SIZE + 1;
    const endId = startId + BATCH_SIZE;

    for (let id = startId; id < endId; id++) {
      const payload = `SCAN-${String(id).padStart(4, '0')}`;
      const filename = `scan-${String(id).padStart(4, '0')}.png`;
      const filepath = path.join(batchDir, filename);

      const buffer = await QRCode.toBuffer(payload, {
        type: 'png',
        width: 200,       // Small images to save disk space
        margin: 2,
        errorCorrectionLevel: 'M',
      });

      fs.writeFileSync(filepath, buffer);
    }

    console.log(`  Batch ${batch + 1}/${BATCHES} complete: IDs SCAN-${String(startId).padStart(4, '0')} to SCAN-${String(endId - 1).padStart(4, '0')}`);
  }

  console.log(`\nDone. ${TOTAL} images written to ./${BASE_DIR}/`);
  console.log(`Total disk usage: ~${Math.round(TOTAL * 50 / 1024)}MB`);
}

main().catch(console.error);
```

**Execution:**

```bash
mkdir -p test-images-bulk
npm install qrcode
node generate-bulk-test-images.mjs
# Expected: ~100MB of PNG files in ./test-images-bulk/batch-01/ through batch-20/
```

### 3.4 Step-by-Step Procedure

#### Phase A: Sequential Batch Processing (20 batches x 100 files)

1. Launch QRForge PRO in Chrome.
2. Open DevTools (F12) and configure monitoring (see Section 3.5 below).
3. Navigate to the **Bulk** tab.
4. For each batch `batch-01` through `batch-20`:
   a. Select all 100 files in the batch directory.
   b. Drag them into the Bulk Scanner drop zone.
   c. Wait for all 100 files to appear as job cards with "Pending" status.
   d. Click "Start Scan".
   e. Wait for all 100 jobs to show a final status (success, no-code, or error).
   f. Record:
      - Number of successful decodes.
      - Number of "no-code" results.
      - Number of errors.
      - Time to completion (from clicking "Start Scan" to all jobs showing final status).
   g. Click "Clear All" to reset.
   h. Verify the drop zone reappears and no residual jobs remain.
5. After batch 10, perform a detailed memory snapshot (see Phase B).

#### Phase B: Memory Snapshot Between Batch 10 and 11

6. After completing batch 10 and clicking "Clear All":
   a. In DevTools Memory tab, click "Take heap snapshot".
   b. Name the snapshot "After-Batch-10".
   c. Record the following metrics:
      - **JS Heap Size** (from DevTools Memory tab summary)
      - **DOM Nodes** count (from DevTools Memory tab summary)
      - **Worker Threads** count (from Chrome Task Manager: Shift+Esc)
      - **ObjectURL count** (from Console: run the snippet below)

```javascript
// Run in DevTools Console to count active ObjectURLs
// This works by checking if URL.revokeObjectURL would throw
(function countObjectURLs() {
  // There is no direct API to enumerate ObjectURLs.
  // Instead, we check the scanner store for bulkJobs with previewUrls.
  const store = window.__ZUSTAND_DEVTOOLS__ || {};
  console.log('[ObjectURL Check] Run this instead:');
  console.log('  useScannerStore.getState().bulkJobs.filter(j => j.previewUrl).length');
  // After clearAll, this should be 0
})();
```

   d. Navigate to batch 11 and repeat steps 4a-4h.
   e. After completing batch 11 and clearing all, take another heap snapshot named "After-Batch-11".

#### Phase C: Memory Regression Analysis

7. Compare "After-Batch-10" and "After-Batch-11" heap snapshots:
   a. In DevTools Memory tab, select "After-Batch-11" snapshot.
   b. Change view from "Summary" to "Comparison".
   c. Compare against "After-Batch-10".
   d. Look for:
      - **Retained size delta**: Should be < 1MB between batches (no accumulation).
      - **Detached DOM trees**: Should be 0 (indicates DOM nodes not garbage collected).
      - **ObjectURL strings**: Should not accumulate (cleared by `handleClearAll`).
      - **ArrayBuffer count**: Should not grow monotonically (worker pool reuses buffers).

#### Phase D: Data Integrity Verification

8. After all 20 batches are complete, verify data integrity:
   a. For each batch, during step 4f, record the decoded content from the result cards.
   b. Compile all decoded payloads into a list.
   c. Verify:
      - Total unique decoded payloads = 2,000 (no duplicates, no drops).
      - Each payload matches the pattern `SCAN-NNNN` where NNNN is 0001-2000.
      - No two images produced the same decoded content.

**Data Integrity Verification Script** (run after completing all 20 batches):

```javascript
// Run in DevTools Console after completing all 20 batches
// This script checks the history for completeness
(function verifyBulkIntegrity() {
  const store = useScannerStore.getState();
  // Note: history is capped at MAX_HISTORY=100, so we cannot verify all 2000 from history.
  // Instead, verify per-batch: after each batch completes, export the results before clearing.
  console.log('History length:', store.history.length, '(max 100)');
  console.log('Bulk jobs remaining:', store.bulkJobs.length);
  console.log('Current result:', store.currentResult);
  console.log('IMPORTANT: Per-batch verification must be done during step 4f, before Clear All.');
})();
```

**Important:** Because `MAX_HISTORY=100` (`scanner-store.ts:360`) and bulk results use `createScanResult` which bypasses the store entirely, the single-scan history cannot be used for bulk integrity verification. Each batch's results must be verified from the Bulk Scanner UI cards before clicking "Clear All".

### 3.5 DevTools Monitoring Setup

**Performance Monitor:**
1. Open DevTools.
2. Press Ctrl+Shift+P to open Command Menu.
3. Type "Show Performance Monitor" and select it.
4. Pin the Performance Monitor panel.
5. Watch these metrics throughout all 20 batches:
   - **JS Heap Size**: Should stay within 50-200MB range. Alert if > 500MB.
   - **DOM Nodes**: Should stay < 5,000. Alert if > 10,000.
   - **JS Event Listeners**: Should stay < 500. Alert if > 1,000.
   - **Layout Shifts**: Should be 0 during batch processing (no layout thrashing).

**Memory Tab:**
1. Before starting batch 1: Take baseline heap snapshot "Before-Batch-1".
2. After each "Clear All": Observe JS Heap size in the summary.
3. After batch 10: Take detailed snapshot (Phase B).
4. After batch 20: Take final snapshot "After-Batch-20".
5. Compare "After-Batch-20" vs "Before-Batch-1":
   - Total heap growth should be < 10MB (allowing for WASM module caching).

**Console Tab -- Worker Pool Monitoring:**
1. Enable "Preserve log".
2. Watch for:
   - `[QRForge] Scanner Worker Pool: N workers spawned` -- confirms pool initialization.
   - `[QRForge Worker Pool] VECTOR 4: Queue depth N` -- warns when pool is falling behind.
   - `[QRForge Worker Pool] VECTOR 2: Neutered buffer detected` -- indicates buffer corruption.

**Chrome Task Manager:**
1. Press Shift+Esc to open Chrome Task Manager.
2. Right-click the column headers and enable:
   - "JavaScript Memory"
   - "Worker Processes"
3. Watch the "Worker Processes" count. It should equal `Math.max(2, navigator.hardwareConcurrency - 2)` and remain constant throughout testing.

### 3.6 Pass/Fail Criteria

| Criterion | Threshold | Pass Condition |
|-----------|-----------|----------------|
| Total decode success rate | >= 99.5% | At least 1,990 out of 2,000 images decode successfully. Some images may fail due to downscaling (200px source -> decode), but the failure rate must be < 0.5%. |
| Data integrity (no duplicates) | 0 duplicates | Every decoded `SCAN-NNNN` payload is unique. |
| Data integrity (no drops) | 0 drops | Every image that was added to a batch produced a result (success or no-code). No "vanished" jobs. |
| JS Heap growth per batch | < 5MB | Heap after "Clear All" does not grow monotonically. Compare batch N+1 vs batch N. |
| JS Heap total growth | < 50MB | Heap after batch 20 is < 50MB above baseline. |
| DOM nodes after Clear All | < 2,000 | No DOM leak from removed job cards. |
| ObjectURL revocation | 100% | After each "Clear All", `bulkJobs.filter(j => j.previewUrl).length === 0`. |
| Worker pool stability | No restarts | Worker count remains constant. No worker crash/restart cycles. |
| UI responsiveness | No freeze > 500ms | Browser tab remains responsive during all 20 batches. No "Page Unresponsive" dialog. |
| Queue overflow | 0 drops from MAX_QUEUE_SIZE | Worker pool queue depth never reaches `MAX_QUEUE_SIZE=200`. |
| Per-batch completion time | < 60 seconds | Each batch of 100 images completes in < 60 seconds on a machine with 4+ cores. |

### 3.7 Known Failure Modes

| Failure Mode | Code Path | Root Cause | Expected Behavior |
|-------------|-----------|------------|-------------------|
| ObjectURL leak on rapid Clear All | `BulkScanner.tsx:706-714` (`handleClearAll`) | If `clearBulkJobs()` fires before all `processJob` promises resolve, the `mountedRef.current` check in `processNext` (`BulkScanner.tsx:645`) prevents further processing, but in-flight jobs may still call `updateBulkJob`. The `VECTOR 3` defensive check in `updateBulkJob` (`scanner-store.ts:502-508`) silently skips these. | No leak -- jobs are cleaned up. But toast messages may reference already-cleared jobs. |
| ArrayBuffer neutering during bulk | `worker-pool.ts:170` (`scan` method) | Zero-copy transfer detaches the buffer. If `getImageData` is called again on the same canvas context before the worker responds, the data is gone. However, bulk processing creates fresh `ImageData` per job (`BulkScanner.tsx:571`), so this should not occur. | No issue in bulk path. Camera path is protected by `scanInFlightRef`. |
| Zustand store size unbounded | `scanner-store.ts:360` (`MAX_HISTORY=100`) | History is capped at 100 entries via `.slice(0, MAX_HISTORY)`. However, `bulkJobs[]` is NOT capped during a single batch -- it grows to `MAX_BULK_FILES=100`. Between batches, `clearBulkJobs()` resets it. | Store size stays bounded. |
| Canvas element leak | `BulkScanner.tsx:84-113` (`downscaleImage`) | Each `processJob` call creates a canvas via `document.createElement('canvas')` (`BulkScanner.tsx:95`). If garbage collection is delayed, 100 canvases may be in memory simultaneously. | Canvases are local variables and eligible for GC after `processJob` returns. But GC pressure may cause transient heap spikes. |
| Worker pool queue overflow | `worker-pool.ts:158-162` | If 100 images are dispatched faster than workers can process them, the queue depth may exceed `MAX_QUEUE_SIZE=200`. With concurrency = worker count (typically 2-6), and each decode taking 50-500ms, the queue depth should stay well under 200. | If overflow occurs, `scan()` returns `[]` (empty results) for the overflow tasks. The bulk job will show "No code found" status, which is a false negative. |
| Premultiplied alpha distortion | `zxing-worker.ts:104-111` (semi-transparent path) | If `downscaleImage` in `BulkScanner.tsx:98-105` fills with white background first, then composites the image on top, the canvas data should have alpha=255 for all pixels. However, if the image has anti-aliased edges with semi-transparent pixels, the un-premultiply path in `calculateLuminance` may produce slightly off luminance values. | Should not affect QR decode -- black/white modules are fully opaque. Only affects edge pixels. |

---

## 4. Scenario 3: The Camera "Shelf Sweep" (Real-Time Multi-Scan)

### 4.1 Objective

Verify the camera Multi-ROI decoder and bounding box rendering under rapid visual changes. Specifically:
- The scan loop processes frames at ~24fps without promise stacking.
- The dedup cooldown (`DEDUP_COOLDOWN_MS=3000`) prevents history spam while still allowing new codes to enter.
- Bounding boxes render with correct object-cover coordinate mapping.
- The `previousDetectionKeysRef` Map is properly bounded (pruned at 500 to 250).

### 4.2 Prerequisites

**Software:**
- QRForge PRO running on HTTPS (required for camera access)
- Chrome >= 120

**Hardware:**
- Device with working camera (built-in webcam or USB camera)
- Second monitor or phone screen for displaying QR code grids

**Test Materials:**
- A grid of 20 different QR codes displayed on a second screen (see generation script below)

**Camera Test Grid Generation:**

```javascript
#!/usr/bin/env node
/**
 * QRForge PRO -- Camera Shelf Sweep Test Grid Generator
 * Generates a single HTML page containing a 5x4 grid of 20 unique QR codes.
 *
 * Usage:
 *   npm install qrcode
 *   node generate-camera-grid.mjs
 *
 * Output: ./camera-test-grid.html (open in browser on second monitor)
 */

import QRCode from 'qrcode';
import fs from 'fs';

async function main() {
  const codes = [];
  for (let i = 1; i <= 20; i++) {
    const payload = `SHELF-${String(i).padStart(2, '0')}`;
    const dataUrl = await QRCode.toDataURL(payload, {
      width: 200,
      margin: 2,
      errorCorrectionLevel: 'M',
    });
    codes.push({ payload, dataUrl });
  }

  const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>QRForge Camera Test Grid -- 20 Codes</title>
  <style>
    body { margin: 0; padding: 20px; background: white; font-family: monospace; }
    .grid {
      display: grid;
      grid-template-columns: repeat(5, 1fr);
      gap: 20px;
      max-width: 1200px;
      margin: 0 auto;
    }
    .cell {
      text-align: center;
      border: 2px solid #ccc;
      padding: 10px;
      border-radius: 8px;
    }
    .cell img { width: 200px; height: 200px; image-rendering: pixelated; }
    .cell .label { margin-top: 8px; font-size: 14px; font-weight: bold; }
  </style>
</head>
<body>
  <h1 style="text-align:center">QRForge Camera Test Grid</h1>
  <div class="grid">
    ${codes.map(c => `
    <div class="cell">
      <img src="${c.dataUrl}" alt="${c.payload}" />
      <div class="label">${c.payload}</div>
    </div>`).join('')}
  </div>
</body>
</html>`;

  fs.writeFileSync('./camera-test-grid.html', html);
  console.log('Written ./camera-test-grid.html -- Open in a browser on a second screen');
}

main().catch(console.error);
```

### 4.3 Step-by-Step Procedure

#### Phase A: Steady-Hold Multi-Scan Detection

1. Open `camera-test-grid.html` on a second monitor or phone screen.
2. Launch QRForge PRO and navigate to the **Camera** tab.
3. Click the camera drop zone to start scanning.
4. Hold the camera steady, pointing at the grid of 20 QR codes.
5. Hold for **5 seconds** without moving.
6. Open the scan history panel (bottom-right icon).
7. Count the number of unique history entries.
8. Verify: At least 15 of the 20 codes appear in history within 5 seconds.
   - The 3-second `DEDUP_COOLDOWN_MS` prevents the same code from being added multiple times.
   - However, the camera scan loop at `ScannerApp.tsx:576-680` calls `getScannerPool().scan(imageData, w, h, true)` with `scanMultiple=true`, which enables the 9-quadrant crop search in `zxing-worker.ts:257-267`.

#### Phase B: Rapid Pan Stress Test

9. With the camera still active, rapidly pan the camera away from the QR grid and back.
10. Perform **10 pan-away-and-back cycles in 10 seconds**.
11. During panning, observe:
    a. Bounding boxes should appear and disappear without lag.
    b. No bounding box should remain rendered for > 300ms after the code is out of frame.
12. After panning, hold steady on the grid again for 3 seconds.
13. Check the history panel again -- new codes may have been added.

#### Phase C: Dedup and Detection Map Bounding

14. Point the camera at a single QR code from the grid.
15. Hold steady for 10 seconds.
16. Verify: The same code appears in history only ONCE (dedup prevents re-addition within 3 seconds).
17. After 3 seconds, the code can be added again if it was out of frame and came back. Verify no more than 3 additions in 10 seconds.

18. To test `previousDetectionKeysRef` bounding:
    a. Open DevTools Console.
    b. Run: `// Cannot directly access the ref from outside the component.`
    c. Instead, verify indirectly: if 500+ unique codes are scanned over a long session, the Map should prune to 250 without errors. This is a theoretical boundary test -- in practice, scanning 500 unique codes via camera in one session is unlikely.

#### Phase D: Bounding Box Coordinate Accuracy

19. Point the camera at a single QR code at an angle.
20. Verify the bounding box polygon:
    a. The green outline should align with the QR code's visible corners.
    b. The polygon should not extend beyond the video frame.
    c. The object-cover transformation at `ScannerApp.tsx:525-529` correctly maps video coordinates to display coordinates:
       - `coverScale = Math.max(rect.width / vw, rect.height / vh)` -- uses the LARGER scale factor.
       - `offsetX = (rect.width - scaledW) / 2` -- centers horizontally.
       - `offsetY = (rect.height - scaledH) / 2` -- centers vertically.

### 4.4 DevTools Monitoring Setup

**Performance Tab -- Frame Timing:**
1. Open DevTools Performance tab.
2. Click the gear icon and set:
   - CPU throttling: 4x slowdown (simulates mid-range device).
   - Network: Online (camera doesn't use network).
3. Click "Record" during Phase B (rapid pan).
4. Stop recording after 10 seconds.
5. Analyze:
   - Look for long tasks > 50ms in the main thread.
   - Verify `requestAnimationFrame` callbacks are scheduled at ~42ms intervals.
   - Check that `scanInFlightRef` prevents promise stacking: there should be at most 1 pending `scan()` call at any time.

**Console Tab -- Dropped Frame Counter:**
1. In `NODE_ENV=development`, the camera scanner logs dropped frames every 5 seconds:
   - `[QRForge Camera] VECTOR 4: N frames skipped -- worker pool queue depth: X, busy: Y/Z`
2. During Phase B, this counter may increase. Acceptable threshold: < 20 dropped frames per 10-second panning session.

**Performance Monitor:**
1. Pin the Performance Monitor (same as Scenario 2).
2. Watch during all phases:
   - **FPS**: Should stay >= 20 during active scanning (24fps target, some frames skipped by `scanInFlightRef`).
   - **JS Heap Size**: Should not grow during steady scanning (no memory leak in scan loop).

### 4.5 Pass/Fail Criteria

| Criterion | Threshold | Pass Condition |
|-----------|-----------|----------------|
| Multi-code detection rate | >= 75% (15/20) | At least 15 of 20 codes in the grid appear in history within 5 seconds of steady hold. |
| Dedup accuracy | 0 duplicate entries | Same code does not appear in history within the 3-second `DEDUP_COOLDOWN_MS` window. |
| Bounding box lag | < 300ms | Bounding box appears/updates within 300ms of code entering/leaving frame. |
| Bounding box coordinate accuracy | < 20px error | Bounding box corners are within 20px of actual QR code corners on screen. |
| Dropped frames | < 20 per 10s | Worker pool backlog causes < 20 skipped frames during rapid panning. |
| Main thread freeze | 0 events > 100ms | No main thread task exceeds 100ms during active scanning (all decode work is off-thread). |
| `previousDetectionKeysRef` growth | Bounded at 500 | Map prunes from 500 to 250 entries when threshold is hit. No unbounded growth. |
| `scanInFlightRef` integrity | At most 1 in-flight scan | Never more than 1 pending `scan()` call at any time. Prevents promise stacking. |
| Camera version race guard | No stale stream | Switching camera facing or stopping/restarting does not produce duplicate video streams. `cameraVersionRef` increments on each start, and stale streams are discarded. |

### 4.6 Known Failure Modes

| Failure Mode | Code Path | Root Cause | Expected Behavior |
|-------------|-----------|------------|-------------------|
| Promise stacking | `ScannerApp.tsx:613` (`scanInFlightRef`) | If `scanInFlightRef` is not set to `true` before calling `scan()`, or not reset in the `.catch()` handler (`ScannerApp.tsx:672-675`), multiple `scan()` calls can be in flight simultaneously, overwhelming the worker pool. | The code sets `scanInFlightRef.current = true` at line 614 and resets it in both `.then()` (635) and `.catch()` (673). If a scan takes > 42ms (one frame), the next frame is skipped, preventing stacking. |
| Bounding box offset miscalculation | `ScannerApp.tsx:525-529` | If `video.videoWidth` or `video.videoHeight` is 0 (video not ready), the calculation produces `Infinity` or `NaN`, causing boxes to render off-screen. | Guard at `ScannerApp.tsx:522`: `if (vw === 0 || vh === 0) return;` prevents this. |
| Detection map unbounded growth | `ScannerApp.tsx:662-666` | If the pruning logic at line 662-666 has a bug (e.g., `entries.sort()` is unstable, or the Map is replaced with a new Map but the ref is stale), the map could grow unbounded. | The code creates a new Map and assigns it to the ref: `previousDetectionKeysRef.current = new Map(entries.slice(-250))`. This is correct. |
| Quadrant crop returns same code | `zxing-worker.ts:269-311` | Multi-scan quadrant crops may find the same code in overlapping regions. The `seenContents` Set at line 234 prevents duplicate results. | Each unique content is decoded once per `decodeWithInversion` call. |
| Camera permission mid-scan revoke | `ScannerApp.tsx:386-396` | If the user revokes camera permission via browser chrome, `videoTrack.onended` fires. The handler calls `stopCameraResources()` and sets error state. | Camera stops cleanly, error message displayed, no crash. |
| Object-cover scaling produces negative offset | `ScannerApp.tsx:528-529` | If `rect.width > scaledW` (which happens when `coverScale < 1`, i.e., the video is smaller than the display), `offsetX` would be positive, not negative. This is fine. However, if `vw` is larger than `rect.width`, `coverScale > 1`, and `scaledW > rect.width`, making `offsetX` negative. | Negative offsets are correct -- they shift the coordinate system to center the video. Bounding box coordinates must be offset by this negative value. |
| Dual-inversion doubles processing time | `zxing-worker.ts:238-239` | The `sources` array has 2 entries (normal + inverted). Each entry triggers a full decode attempt. In camera mode, this doubles per-frame decode time. | The `DECODE_TIMEOUT_MS=15000` timeout at line 431-432 prevents infinite hang, but dual-inversion may cause the worker pool to fall behind the 24fps rate. |

---

## 5. Scenario 4: The Adversarial Real-World Pipeline

### 5.1 Objective

Simulate an enterprise user switching contexts rapidly between Upload, Camera, and Bulk modes. Verify that:
- Bulk scan state is completely isolated from single-scan state (VECTOR 3).
- Cancelling a bulk scan mid-progress cleanly aborts remaining jobs.
- Camera scan results appear in history and are NOT overwritten by concurrent bulk results.
- Upload clipboard paste works even after tab switching.
- No Zustand state desync occurs.

### 5.2 Prerequisites

**Software:**
- QRForge PRO running on HTTPS
- Chrome >= 120 with DevTools
- A QR code image copied to clipboard (screenshot or saved file)

**Hardware:**
- Working camera
- Second monitor or phone screen with a single QR code displayed

**Test Materials:**
- 50 QR code images (use a subset of the batch files from Scenario 2, e.g., `batch-01`)
- One QR code image copied to system clipboard (take a screenshot of a QR code)

### 5.3 Step-by-Step Procedure

#### Phase A: Start Bulk Scan

1. Launch QRForge PRO.
2. Open DevTools Console (F12). Enable "Preserve log".
3. Navigate to the **Bulk** tab.
4. Drag 50 QR code images into the drop zone.
5. Click "Start Scan".
6. Wait until the progress bar shows approximately 50% completion (~25 images processed).

#### Phase B: Switch to Camera and Scan

7. While the bulk scan is still processing, switch to the **Camera** tab.
8. Click the camera drop zone to start camera scanning.
9. Point the camera at a QR code (displayed on second screen).
10. Wait for the camera scan result to appear in the result panel.
11. Verify:
    a. The result panel shows the camera-scanned QR code content.
    b. The format badge is correct (likely "QR Code").
    c. The `currentResult` state is set to this camera result.
12. Open the history panel and verify the camera scan appears in history with `method='camera'`.

#### Phase C: Switch Back to Bulk and Cancel

13. Switch back to the **Bulk** tab while the camera is still active.
14. Click the "Cancel" button (stop icon).
15. Verify:
    a. A toast message "Cancelling bulk scan..." appears.
    b. The progress bar stops.
    c. Remaining "pending" and "processing" jobs are NOT updated (they remain in their current state).
    d. The `isBulkProcessing` state is set to `false`.
    e. The `bulkAbortController` is set to `null`.
16. Check the DevTools Console for any errors during cancellation.

#### Phase D: Switch to Upload and Paste

17. Switch to the **Upload** tab. The camera should continue running in the background.
18. Press Ctrl+V (or Cmd+V) to paste the QR code image from clipboard.
19. Wait for the pasted image to be scanned.
20. Verify:
    a. The upload scan result appears in the result panel.
    b. The `currentResult` is updated to the upload scan result.
    c. The history now contains both the camera scan (from step 12) and the upload scan.

#### Phase E: State Isolation Verification

21. Open DevTools Console and run the following verification script:

```javascript
(function verifyStateIsolation() {
  const store = useScannerStore.getState();

  console.group('=== State Isolation Verification ===');

  // 1. History should contain camera + upload results, NOT bulk results
  const bulkInHistory = store.history.filter(h => h.method === 'bulk');
  console.log('Bulk results in history:', bulkInHistory.length, '(expected: 0)');
  if (bulkInHistory.length > 0) {
    console.error('FAIL: Bulk results leaked into history!', bulkInHistory);
  }

  // 2. currentResult should be the upload scan (last single-scan action)
  console.log('currentResult method:', store.currentResult?.method, '(expected: upload)');
  if (store.currentResult?.method === 'bulk') {
    console.error('FAIL: currentResult is from bulk scan -- VECTOR 3 violation!');
  }

  // 3. bulkJobs should contain the cancelled jobs
  const totalJobs = store.bulkJobs.length;
  const successJobs = store.bulkJobs.filter(j => j.status === 'success').length;
  const pendingJobs = store.bulkJobs.filter(j => j.status === 'pending').length;
  const processingJobs = store.bulkJobs.filter(j => j.status === 'processing').length;
  console.log(`bulkJobs: ${totalJobs} total, ${successJobs} success, ${pendingJobs} pending, ${processingJobs} processing`);

  // 4. isBulkProcessing should be false
  console.log('isBulkProcessing:', store.isBulkProcessing, '(expected: false)');

  // 5. bulkAbortController should be null
  console.log('bulkAbortController:', store.bulkAbortController, '(expected: null)');

  // 6. Camera should still be active
  console.log('cameraActive:', store.cameraActive, '(may be true or false depending on tab switch behavior)');

  console.groupEnd();
})();
```

22. Verify all assertions pass:
    - `bulkInHistory.length === 0` -- VECTOR 3 isolation holds.
    - `store.currentResult.method !== 'bulk'` -- currentResult was never overwritten by bulk.
    - `store.isBulkProcessing === false` -- cancel worked.
    - `store.bulkAbortController === null` -- cleanup worked.

#### Phase F: Post-Cancellation Bulk Integrity

23. Switch back to the Bulk tab.
24. Click "Clear All" to remove cancelled bulk jobs.
25. Verify the drop zone reappears cleanly.
26. Add 5 new images and start a new bulk scan.
27. Verify the new bulk scan completes successfully without any residual state from the cancelled scan.

### 5.4 DevTools Monitoring Setup

**Console Tab -- State Tracking:**
1. Before starting Phase A, inject a Zustand state change monitor:

```javascript
// Monitor all Zustand state changes during the test
const originalSet = useScannerStore.setState;
useScannerStore.setState = function(partial, replace) {
  const state = typeof partial === 'function' ? partial(useScannerStore.getState()) : partial;
  if (state.currentResult !== undefined || state.history !== undefined || state.bulkJobs !== undefined || state.isBulkProcessing !== undefined) {
    console.log('[ZUSTAND]', {
      currentResultMethod: state.currentResult?.method,
      historyLength: state.history?.length,
      bulkJobsLength: state.bulkJobs?.length,
      isBulkProcessing: state.isBulkProcessing,
    });
  }
  return originalSet.call(this, partial, replace);
};
```

2. This will log every state change to `currentResult`, `history`, `bulkJobs`, and `isBulkProcessing` during the test.

**Network Tab -- Abort Verification:**
1. Although no network requests occur, the Network tab can confirm that no unexpected requests are made during tab switching.

**Sources Tab -- Breakpoint on cancelBulkScan:**
1. In Sources tab, open `scanner-store.ts`.
2. Set a breakpoint on line 520 (`cancelBulkScan`).
3. When the user clicks Cancel in Phase C, execution pauses.
4. Verify:
   - `get().bulkAbortController` is not null (the controller exists).
   - `controller.abort()` is called.
   - State is set to `{ bulkAbortController: null, isBulkProcessing: false }`.

**Performance Tab -- Tab Switch Latency:**
1. Record a Performance trace during Phase B (switching to Camera) and Phase C (switching back to Bulk).
2. Look for long tasks during tab switch -- React re-rendering should be < 50ms.

### 5.5 Pass/Fail Criteria

| Criterion | Threshold | Pass Condition |
|-----------|-----------|----------------|
| VECTOR 3: Bulk results in history | 0 | `history.filter(h => h.method === 'bulk').length === 0` at all times during the test. |
| VECTOR 3: currentResult not from bulk | Never | `currentResult.method !== 'bulk'` at all times during the test. |
| Camera result in history | Present | Camera scan from Phase B appears in `history` with `method='camera'`. |
| Upload result in history | Present | Upload scan from Phase D appears in `history` with `method='upload'`. |
| Cancel aborts remaining jobs | >= 50% cancelled | After clicking Cancel, at least 50% of the 50 jobs are in a non-terminal state (pending/processing) and are no longer being processed. |
| AbortController cleanup | null | `bulkAbortController === null` after cancel. |
| isBulkProcessing cleanup | false | `isBulkProcessing === false` after cancel. |
| Clipboard paste functionality | Works | Pasted image from clipboard decodes successfully in Phase D. |
| No Zustand state desync | 0 inconsistencies | All state invariants hold: `history` contains only single-scan results, `currentResult` reflects the most recent single scan, `bulkJobs` is independent. |
| Tab switch responsiveness | < 200ms | Switching between tabs does not cause visible lag or UI freeze. |
| Post-cancel bulk scan | 100% success | New bulk scan in Phase F completes without errors. No residual state from cancelled scan. |
| No console errors | 0 | No unhandled promise rejections, no React key warnings, no WASM crashes in DevTools Console. |

### 5.6 Known Failure Modes

| Failure Mode | Code Path | Root Cause | Expected Behavior |
|-------------|-----------|------------|-------------------|
| Bulk overwrites currentResult | `scanner-store.ts:411-413` | If `addResult()` with `method='bulk'` does not early-return, it would call `set({ currentResult: result, ... })`, overwriting the camera scan result. | The `if (method === 'bulk') { return result; }` guard at line 411-413 prevents this. A regression here would be catastrophic. |
| Cancel does not abort in-flight worker tasks | `worker-pool.ts:176-188` | The `AbortSignal` listener in `scan()` removes the task from the queue and resolves with `[]`. However, tasks already dispatched to workers cannot be interrupted -- the WASM decode is running and will complete. | In-flight tasks complete normally, but their results are ignored because `updateBulkJob` checks if the job still exists. |
| Stale updateBulkJob after cancel | `scanner-store.ts:502-508` | After cancel, `clearBulkJobs` removes all jobs. But in-flight worker tasks may still resolve and call `updateBulkJob`. The defensive check `const jobExists = state.bulkJobs.some(j => j.id === id)` prevents updating a removed job. | Update is silently skipped. No state corruption. |
| Camera continues running after tab switch | `ScannerApp.tsx:568-692` | The camera scan loop is controlled by `status === 'scanning'` (line 569). Tab switching does NOT change the status -- the camera continues scanning even when the Bulk tab is visible. | Camera scan loop continues in background. Results are still added to history via `addResult(content, 'camera', ...)`. This is correct behavior. |
| Clipboard paste intercepted by wrong tab | `BulkScanner.tsx:442-461` and `ScannerApp.tsx:1115-1131` | Both BulkScanner and ScannerApp register `paste` event listeners on `document`. If both are active simultaneously, both handlers fire. BulkScanner checks `isBulkProcessing` (line 444), ScannerApp checks `processing` (line 1117). | When the user is on the Upload tab, the Upload component is rendered and its paste handler fires. The BulkScanner's paste handler also fires but does nothing if the bulk component is not in the drop-zone state. |
| ObjectURL leak on cancelled jobs | `BulkScanner.tsx:691-703` (`handleRemoveJob`) | When a bulk scan is cancelled, the jobs remain in `bulkJobs` with their `previewUrl` ObjectURLs. Clicking "Clear All" revokes them. But if the user navigates away without clearing, the ObjectURLs persist until the component unmounts. | `BulkScanner.tsx:463-479` unmount handler revokes all ObjectURLs: `objectUrlsRef.current.forEach(url => URL.revokeObjectURL(url))`. |
| Worker pool not terminated on unmount | `BulkScanner.tsx:474` | The unmount handler calls `getScannerPool().terminate()`, which terminates all workers. But if the camera is also using the same worker pool (it is -- `getScannerPool()` returns a singleton), terminating the pool kills camera scanning. | **This is a real concern.** If the BulkScanner unmounts while the camera is active, the worker pool is terminated, and the camera scan loop will fail silently (returns `[]` from `scan()` because `!this.isAvailable`). The pool is re-initialized on the next `scan()` call because `terminate()` sets `initialized = false`. |
| Race condition in camera start | `ScannerApp.tsx:351-353` | `cameraVersionRef` is incremented on each `startCamera()` call. If `startCamera()` is called rapidly (e.g., user clicking camera button multiple times), old streams are discarded when `version !== cameraVersionRef.current`. | No race condition -- the version guard is correct. However, rapid clicking may cause brief flickers as old streams are stopped and new ones start. |

---

## 6. Appendix A: DevTools Quick-Reference Cheat Sheet

### 6.1 Performance Monitor Setup (All Scenarios)

```
1. Open DevTools (F12)
2. Ctrl+Shift+P -> "Show Performance Monitor"
3. Pin the panel to the right side
4. Metrics to watch:
   - JS Heap Size: Alert if > 500MB
   - DOM Nodes: Alert if > 10,000
   - JS Event Listeners: Alert if > 1,000
   - Layout Shifts: Alert if > 0 during scanning
   - Long Tasks: Alert if any > 100ms
```

### 6.2 Memory Snapshot Protocol (Scenario 2)

```
1. Memory tab -> "Take heap snapshot"
2. Name the snapshot with a descriptive label
3. To compare: Select later snapshot -> View: "Comparison" -> Compare to: earlier snapshot
4. Key metrics:
   - Retained Size delta between batches should be < 5MB
   - "Detached" nodes should be 0
   - ArrayBuffer count should not grow monotonically
5. Class filter: Search for "HTMLCanvasElement", "ImageData", "ArrayBuffer"
   to find leaked scanning artifacts
```

### 6.3 Console Monitoring Commands (All Scenarios)

```javascript
// Check worker pool status
console.log('Pool available:', getScannerPool().isAvailable);
console.log('Worker count:', getScannerPool().workerCount);
console.log('Queue depth:', getScannerPool().queueDepth);
console.log('Busy workers:', getScannerPool().busyCount);
console.log('Is keeping up:', getScannerPool().isKeepingUp);

// Check Zustand store state
const store = useScannerStore.getState();
console.log('History length:', store.history.length, '/ max 100');
console.log('Bulk jobs:', store.bulkJobs.length);
console.log('Current result method:', store.currentResult?.method);
console.log('Is bulk processing:', store.isBulkProcessing);
console.log('Bulk abort controller:', store.bulkAbortController ? 'exists' : 'null');
console.log('Camera active:', store.cameraActive);
console.log('Scan count:', store.scanCount);

// Check for VECTOR 3 violations
const bulkInHistory = store.history.filter(h => h.method === 'bulk');
if (bulkInHistory.length > 0) {
  console.error('VECTOR 3 VIOLATION: Bulk results found in history!', bulkInHistory);
}

// Check for ObjectURL leaks
const jobsWithPreviewUrls = store.bulkJobs.filter(j => j.previewUrl);
console.log('Jobs with ObjectURLs:', jobsWithPreviewUrls.length);
```

### 6.4 Worker Inspection (All Scenarios)

```
1. DevTools -> Sources tab
2. Left panel -> Expand "Threads" section
3. Each worker thread is listed as "zxing-worker.ts"
4. Click a worker to see its source and set breakpoints
5. Key breakpoints:
   - zxing-worker.ts:355 (buffer neutering check)
   - zxing-worker.ts:405 (luminance source construction)
   - zxing-worker.ts:431 (Promise.race timeout)
   - zxing-worker.ts:446 (fatal error catch)
```

---

## 7. Appendix B: Failure Mode Taxonomy

### 7.1 Complete Vector Reference

| Vector | Description | File | Line(s) | Status |
|--------|-------------|------|---------|--------|
| VECTOR 1 | Canvas blank check (race condition in drawImage) | `BulkScanner.tsx`, `ScannerApp.tsx` | 63-82, 216-237 | Fixed -- `isCanvasBlank()` + white fill before `drawImage` |
| VECTOR 2 | Buffer neutering (zero-byte ArrayBuffer after transfer) | `worker-pool.ts`, `zxing-worker.ts` | 220-233, 355-363 | Fixed -- byteLength check before transfer and on receipt |
| VECTOR 3 | Bulk state isolation (bulk results must not touch currentResult/history) | `scanner-store.ts` | 411-413, 441-442, 502-508 | Fixed -- early return + defensive updateBulkJob check |
| VECTOR 4 | Queue depth monitoring (worker pool falling behind camera scan rate) | `worker-pool.ts`, `ScannerApp.tsx` | 107-119, 620-630 | Fixed -- `isKeepingUp` property + dev-mode dropped frame logging |
| VECTOR 5 | BPP auto-detection (RGBA vs RGB buffer size mismatch) | `zxing-worker.ts` | 366-395 | Fixed -- auto-detect 3 BPP vs 4 BPP from buffer size |

### 7.2 Critical Invariant Checklist

Before each test run, verify these invariants hold:

- [ ] `addResult(content, 'bulk', ...)` never calls `set()` on the Zustand store (early return at `scanner-store.ts:411-413`).
- [ ] `addDecodedResults(results, 'bulk')` never calls `set()` on the Zustand store (early return at `scanner-store.ts:441-442`).
- [ ] `createScanResult(...)` is a pure function with zero side effects on the store (`scanner-store.ts:272-288`).
- [ ] `updateBulkJob(id, update)` silently skips if the job was already removed (`scanner-store.ts:502-508`).
- [ ] `scanInFlightRef.current` is set to `true` before `scan()` and reset in both `.then()` and `.catch()` (`ScannerApp.tsx:614, 635, 673`).
- [ ] `previousDetectionKeysRef` prunes at 500 entries to 250 (`ScannerApp.tsx:662-666`).
- [ ] `MAX_QUEUE_SIZE=200` prevents worker pool queue from growing unbounded (`worker-pool.ts:158-162`).
- [ ] `DECODE_TIMEOUT_MS=15000` prevents WASM hangs via `Promise.race` (`zxing-worker.ts:431`).
- [ ] `MAX_READER_ERRORS=10` triggers self-healing reader re-creation (`zxing-worker.ts:181`).
- [ ] `MAX_BULK_FILES=100` caps the number of files per bulk session (`scanner-store.ts:196`).
- [ ] `MAX_HISTORY=100` caps the history array (`scanner-store.ts:360`).
- [ ] `ALLOWED_IMAGE_TYPES` does NOT include SVG (`scanner-store.ts:198-204`).
- [ ] `isUrlSafe()` strips control characters before scheme check (`scanner-store.ts:67-75`).
- [ ] `escapeCsvCell()` prefixes formula characters with single quote (`scanner-store.ts:219-229`).
- [ ] Decompression bomb defense: `SUSPICIOUS_RATIO=0.5` for images > 4MP (`ScannerApp.tsx:1032`, `BulkScanner.tsx:544`).
- [ ] `RawImageDataLuminanceSource.calculateLuminance` forces `alpha=0` to white (255) (`zxing-worker.ts:96-100`).

### 7.3 Regression Test Matrix

After any code change to the scanner pipeline, re-run this minimum regression set:

| Test | Scenario | Phase | Time | Priority |
|------|----------|-------|------|----------|
| QR decode via upload | 1 | A (image 01) | 10s | P0 |
| Inverted QR decode via upload | 1 | B (image 19) | 10s | P0 |
| Bulk scan 10 images + Clear All | 2 | A (1 batch) | 30s | P0 |
| Camera scan 1 code | 3 | A (1 code) | 15s | P0 |
| VECTOR 3 isolation check | 4 | E (full) | 60s | P0 |
| Cancel bulk mid-scan | 4 | C | 30s | P1 |
| Clipboard paste via Upload | 4 | D | 15s | P1 |
| Memory snapshot comparison | 2 | B-C | 120s | P1 |
| All 14 format decode | 1 | A (all) | 120s | P2 |
| 20-code camera grid scan | 3 | A (full) | 60s | P2 |

**Total minimum regression time: ~7 minutes for P0 tests, ~15 minutes for P0+P1, ~25 minutes for all.**

---

*End of document. This playbook is designed to be self-contained and executable by any QA engineer with access to the QRForge PRO codebase and a Chrome browser.*
