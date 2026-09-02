# QRForge PRO -- Decoder Tool: A-to-Z Deep Code Architecture

> Complete technical blueprint for the Decoder tool. **READ ONLY -- do not modify, remove, or replace any existing code.**

---

## Table of Contents

1. [System Overview](#1-system-overview)
2. [File Map -- Every File & Its Role](#2-file-map--every-file--its-role)
3. [Data Flow Architecture](#3-data-flow-architecture)
4. [Core Types & Interfaces](#4-core-types--interfaces)
5. [State Management (decoder-store.ts)](#5-state-management-decoder-storets)
6. [Image Processing Pipeline](#6-image-processing-pipeline)
7. [Code Generation Engine](#7-code-generation-engine)
8. [UI Component Architecture](#8-ui-component-architecture)
9. [Server API Route](#9-server-api-route)
10. [Syntax Highlighting System](#10-syntax-highlighting-system)
11. [Security Considerations](#11-security-considerations)
12. [Integration with App Shell](#12-integration-with-app-shell)
13. [Comparison with Scanner Tool](#13-comparison-with-scanner-tool)
14. [What's Missing / Enhancement Blueprint](#14-whats-missing--enhancement-blueprint)

---

## 1. System Overview

The Decoder tool is a 100% browser-based QR-to-Code converter. Unlike the Scanner tool (which uses ZXing WASM in Web Workers for multi-format barcode scanning), the Decoder uses the lighter **jsQR** library on the main thread for QR-only decoding, then converts the decoded content into 9 different programming/markup language formats.

```
+-------------------------------------------------------------------+
|                        QRForge PRO App                             |
|  page.tsx --> AppHeader --> ToolContentRouter                     |
|                     |                                             |
|             mode === 'decoder'                                    |
|                     |                                             |
|  +-----------------------------------------------------------------+
|  |                    DecoderApp (616 lines)                       |
|  |                                                                |
|  |  +------------------+    +------------------+                  |
|  |  |   UploadZone     |    | CodeOutputPanel  |                  |
|  |  |  (drag/drop/     |    | (syntax highlight |                  |
|  |  |   file input)    |    |  copy/download)  |                  |
|  |  +--------+---------+    +--------+---------+                  |
|  |           |                       |                            |
|  |  jsQR decode              FormatSelector                      |
|  |  (main thread)            (9 format pills)                    |
|  |           |                       |                            |
|  |  +--------v---------+    +--------v---------+                  |
|  |  |  decoder-store   |    | generateQR()     |                  |
|  |  |  (Zustand)       |    | (qr-generator)   |                  |
|  |  |  - content       |    | - dataUrl (PNG)   |                  |
|  |  |  - detectedType  |    | - svgString       |                  |
|  |  |  - format        |    +------------------+                  |
|  |  |  - codeOutput    |                                          |
|  |  |  - qrDataUrl     |                                          |
|  |  |  - qrSvgString   |                                          |
|  |  +------------------+                                          |
|  |                                                                |
|  |  Fallback: /api/scan (server-side jsQR + sharp)               |
|  +-----------------------------------------------------------------+
+-------------------------------------------------------------------+
```

### Key Architectural Differences from Scanner

| Aspect | Decoder | Scanner |
|--------|---------|---------|
| Decode engine | jsQR (pure JS, main thread) | ZXing WASM (Web Workers) |
| Barcode formats | QR only | 14 formats (QR, DataMatrix, Aztec, etc.) |
| Processing | Main thread | Worker pool (N-2 threads) |
| Camera support | None | Full camera with bounding boxes |
| Bulk scanning | None | Up to 100 images per batch |
| Output | 9 code formats | Raw decoded text |
| QR re-generation | Yes (generates SVG/Base64 from decoded content) | No |
| Server fallback | Yes (POST /api/scan) | No |

---

## 2. File Map -- Every File & Its Role

| File | Lines | Role |
|------|-------|------|
| `src/components/qr/DecoderApp.tsx` | 616 | Main component. Upload zone, format selector, code output panel with syntax highlighting. Uses jsQR for client-side decode with server fallback. |
| `src/lib/decoder-store.ts` | 238 | Zustand store. State management for decoded content, type detection, code format selection, and code output generation. Contains the `generateCodeOutput()` engine. |
| `src/lib/qr-generator.ts` | 1,086 | QR generation library. Used by Decoder to re-generate QR codes (PNG dataUrl + SVG string) from decoded content for SVG/HTML/Base64/CSS/Markdown format outputs. Only `generateQR()` and `sanitizeFilename()` are used. |
| `src/app/api/scan/route.ts` | 160 | Server-side fallback API. Uses sharp (Node.js) for image decoding + jsQR for QR detection. Called when client-side jsQR fails. |
| `src/lib/scanner-store.ts` | 557 | Scanner store. Decoder imports ONLY the constants: `ALLOWED_IMAGE_TYPES`, `MAX_FILE_SIZE`, `MAX_IMAGE_DIMENSION`. No store actions are shared. |
| `src/app/page.tsx` | 365 | App shell. Decoder is mounted when `mode === 'decoder'` in the `ToolContentRouter`. |

---

## 3. Data Flow Architecture

### 3.1 Primary Decode Flow (Happy Path)

```
User drops image file
        |
        v
UploadZone.processImage(file)
        |
        +-- Validate: ALLOWED_IMAGE_TYPES, MAX_FILE_SIZE (20MB)
        |
        +-- URL.createObjectURL(file) --> objectUrl
        |
        +-- new Image() --> img.src = objectUrl
        |       |
        |       v (img.onload)
        +-- downscaleImage(img, MAX_IMAGE_DIMENSION=2048)
        |       |
        |       +-- Canvas drawImage + getContext('2d', {willReadFrequently:true})
        |       +-- Returns: {canvas, width, height}
        |
        +-- ctx.getImageData(0, 0, width, height) --> imageData
        |
        +-- jsQR(imageData.data, width, height, {inversionAttempts: 'attemptBoth'})
        |       |
        |       +-- SUCCESS: code.data contains decoded string
        |       |       |
        |       |       +-- store.setContent(code.data)
        |       |       |       +-- detectQRType(code.data) --> detectedType
        |       |       |       +-- generateCodeOutput(content, type, format) --> codeOutput
        |       |       |       +-- decodeCount++
        |       |       |
        |       |       +-- generateQR(code.data, {errorCorrectionLevel:'M', width:512})
        |       |       |       +-- Returns: {dataUrl, svgString}
        |       |       |
        |       |       +-- store.setQROutput(dataUrl, svgString)
        |       |               +-- Regenerates codeOutput (SVG/Base64/CSS/HTML need qrDataUrl)
        |       |
        |       +-- FAILURE: code.data is null
        |               |
        |               +-- Server fallback: fetch('/api/scan', POST, {image: base64})
        |               |       +-- SUCCESS: setContent(result.data.content) + generateQR
        |               |       +-- FAILURE: setError('No QR code found...')
        |
        +-- finally: URL.revokeObjectURL(objectUrl)
```

### 3.2 Format Switch Flow (No Re-decode)

```
User clicks format pill (e.g., "JSON")
        |
        v
store.setFormat('json')
        |
        +-- generateCodeOutput(content, detectedType, 'json', qrSvgString, qrDataUrl)
        |       |
        |       +-- JSON branch: builds structured object with parsed fields
        |       +-- Returns: '{\n  "type": "url",\n  "content": "https://...",\n  ...}'
        |
        +-- set({ format: 'json', codeOutput: result })
        |
        v
CodeOutputPanel re-renders with new codeOutput
highlightCode(codeOutput, 'json') --> syntax-highlighted HTML
```

### 3.3 Code Output Regeneration Triggers

The `codeOutput` string is recomputed whenever any of its dependencies change:

| Trigger | Store Action | What Regenerates |
|---------|-------------|-----------------|
| New decode | `setContent()` | `detectQRType()` + `generateCodeOutput()` |
| QR re-generation completes | `setQROutput()` | `generateCodeOutput()` (SVG/Base64/CSS/HTML/Markdown formats) |
| Format change | `setFormat()` | `generateCodeOutput()` with new format |

This ensures `codeOutput` is ALWAYS consistent with the current `(content, detectedType, format, qrDataUrl, qrSvgString)` tuple.

---

## 4. Core Types & Interfaces

### 4.1 QRContentType (`decoder-store.ts:16`)

```typescript
export type QRContentType = 'url' | 'email' | 'phone' | 'wifi' | 'vcard' | 'text' | 'sms' | 'geo' | 'other';
```

Detection logic in `detectQRType()` (`decoder-store.ts:21-32`):

| Pattern | Detected Type | Example |
|---------|--------------|---------|
| `/^https?:\/\//i` | `'url'` | `https://example.com` |
| `/^mailto:/i` | `'email'` | `mailto:user@example.com` |
| `/^tel:/i` | `'phone'` | `tel:+1234567890` |
| `/^WIFI:/i` | `'wifi'` | `WIFI:T:WPA;S:MySSID;P:password;;` |
| `/^BEGIN:VCARD/i` | `'vcard'` | `BEGIN:VCARD\nVERSION:3.0\n...` |
| `/^BEGIN:VEVENT/i` | `'other'` | `BEGIN:VEVENT\n...` |
| `/^smsto:/i` | `'sms'` | `smsto:+1234567890:Hello` |
| `/^geo:/i` | `'geo'` | `geo:40.7128,-74.0060` |
| (default) | `'text'` | `Hello World` |

### 4.2 CodeFormat (`decoder-store.ts:17`)

```typescript
export type CodeFormat = 'raw' | 'json' | 'svg' | 'html' | 'base64' | 'css' | 'markdown' | 'python' | 'javascript';
```

9 output formats, each with a label and file extension:

| Format | Label | Extension | Requires QR Re-generation? |
|--------|-------|-----------|---------------------------|
| `raw` | Raw | `.txt` | No |
| `json` | JSON | `.json` | No |
| `svg` | SVG | `.svg` | Yes (needs `svgString`) |
| `html` | HTML | `.html` | Yes (needs `dataUrl`) |
| `base64` | Base64 | `.txt` | Yes (needs `dataUrl`) |
| `css` | CSS | `.css` | Yes (needs `dataUrl`) |
| `markdown` | Markdown | `.md` | Yes (needs `dataUrl`) |
| `python` | Python | `.py` | No |
| `javascript` | JavaScript | `.js` | No |

### 4.3 DecoderState (`decoder-store.ts:155-183`)

```typescript
interface DecoderState {
  // Decoded content
  content: string | null;           // The raw decoded QR string, or null
  setContent: (content: string | null) => void;
  detectedType: QRContentType;      // Auto-detected from content

  // QR generation result (for SVG, Base64 outputs)
  qrDataUrl: string | null;         // PNG base64 data URL from generateQR()
  qrSvgString: string | null;       // SVG markup string from generateQR()
  setQROutput: (dataUrl: string | null, svgString: string | null) => void;

  // Selected code format
  format: CodeFormat;               // Default: 'raw'
  setFormat: (format: CodeFormat) => void;

  // Code output (computed from content + format + qr output)
  codeOutput: string;               // The final code string shown in the preview
  setCodeOutput: (output: string) => void;

  // Decode count
  decodeCount: number;              // Incremented on each successful setContent

  // Error
  error: string | null;
  setError: (error: string | null) => void;

  // Reset
  resetAll: () => void;             // Returns to initialState
}
```

### 4.4 QRGenerationResult (`qr-generator.ts:22-32`)

```typescript
export interface QRGenerationResult {
  success: boolean;
  dataUrl?: string;       // base64 PNG data URL
  svgString?: string;     // SVG markup string
  matrix?: boolean[][];   // raw QR matrix (not used by Decoder)
  version?: number;       // QR version (not used by Decoder)
  moduleCount?: number;   // modules per side (not used by Decoder)
  dataLength?: number;    // bytes of data (not used by Decoder)
  generationTime?: number; // ms taken (not used by Decoder)
  error?: string;
}
```

The Decoder only uses `success`, `dataUrl`, and `svgString` from this result.

---

## 5. State Management (decoder-store.ts)

### 5.1 Store Creation

```typescript
const initialState = {
  content: null as string | null,
  detectedType: 'text' as QRContentType,
  qrDataUrl: null as string | null,
  qrSvgString: null as string | null,
  format: 'raw' as CodeFormat,
  codeOutput: '',
  decodeCount: 0,
  error: null as string | null,
};

export const useDecoderStore = create<DecoderState>((set, get) => ({
  ...initialState,
  // ...actions
}));
```

### 5.2 Action: setContent (`decoder-store.ts:199-214`)

This is the primary entry point after a successful decode.

```typescript
setContent: (content) => {
  if (content === null) {
    set({ content: null, detectedType: 'text', codeOutput: '', error: null });
    return;
  }
  const detectedType = detectQRType(content);
  const { format, qrDataUrl, qrSvgString } = get();
  const codeOutput = generateCodeOutput(content, detectedType, format, qrSvgString, qrDataUrl);
  set((state) => ({
    content,
    detectedType,
    codeOutput,
    error: null,
    decodeCount: state.decodeCount + 1,
  }));
},
```

**Key behavior:**
- `null` content resets to initial state (but keeps `format`, `qrDataUrl`, `qrSvgString`).
- Non-null content triggers `detectQRType()` + `generateCodeOutput()`.
- `decodeCount` increments on every successful decode (displayed in the top bar).
- `error` is cleared on success.

### 5.3 Action: setQROutput (`decoder-store.ts:216-222`)

Called after `generateQR()` completes with PNG dataUrl and SVG string.

```typescript
setQROutput: (dataUrl, svgString) => {
  const { content, detectedType, format } = get();
  const codeOutput = content
    ? generateCodeOutput(content, detectedType, format, svgString, dataUrl)
    : '';
  set({ qrDataUrl: dataUrl, qrSvgString: svgString, codeOutput });
},
```

**Key behavior:**
- Regenerates `codeOutput` because SVG/Base64/CSS/HTML/Markdown formats depend on `qrDataUrl` and `qrSvgString`.
- If `content` is null (shouldn't happen in practice), `codeOutput` is empty string.

### 5.4 Action: setFormat (`decoder-store.ts:224-230`)

Called when user clicks a format pill in FormatSelector.

```typescript
setFormat: (format) => {
  const { content, detectedType, qrSvgString, qrDataUrl } = get();
  const codeOutput = content
    ? generateCodeOutput(content, detectedType, format, qrSvgString, qrDataUrl)
    : '';
  set({ format, codeOutput });
},
```

**Key behavior:**
- No re-decode needed. Just regenerates the code string in the new format.
- If `content` is null, `codeOutput` is empty (format pills are disabled when no content).

### 5.5 Action: resetAll (`decoder-store.ts:236`)

```typescript
resetAll: () => set(initialState),
```

Resets everything to initial state. Called by the "New" button in CodeOutputPanel.

### 5.6 State Dependency Graph

```
content ──────────────────────────────────────────┐
  |                                               |
  v                                               |
detectQRType() ──> detectedType ──────────────────┤
                                                  |
format ───────────────────────────────────────────┤
                                                  |
qrDataUrl ────────────────────────────────────────┤
                                                  |
qrSvgString ──────────────────────────────────────┤
                                                  |
          All 5 inputs ───> generateCodeOutput() ──┤
                                                  |
                                                  v
                                            codeOutput
```

Any change to any of the 5 inputs triggers a full `generateCodeOutput()` recomputation. This is a simple but correct approach -- the function is pure and fast (no I/O, no WASM, just string manipulation).

---

## 6. Image Processing Pipeline

### 6.1 File Validation (`DecoderApp.tsx:239-247`)

```typescript
if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
  setError('Unsupported file type. Please upload a PNG, JPG, WebP, GIF, or BMP image.');
  return;
}
if (file.size > MAX_FILE_SIZE) {
  setError(`File too large. Max ${Math.round(MAX_FILE_SIZE / 1024 / 1024)}MB.`);
  return;
}
```

Constants imported from `scanner-store.ts`:
- `ALLOWED_IMAGE_TYPES`: `['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/bmp']`
- `MAX_FILE_SIZE`: `20 * 1024 * 1024` (20MB)
- `MAX_IMAGE_DIMENSION`: `2048`

**Notable difference from Scanner:** SVG is NOT in the allowed types list. The Scanner also excludes SVG (XSS risk), but the Decoder does not have an explicit comment about this. The omission is intentional for security.

### 6.2 Image Loading (`DecoderApp.tsx:253-260`)

```typescript
const img = new Image();
objectUrl = URL.createObjectURL(file);
await new Promise<void>((resolve, reject) => {
  img.onload = () => resolve();
  img.onerror = () => reject(new Error('Failed to load image.'));
  img.src = objectUrl;
});
```

**ObjectURL lifecycle:**
- Created: `URL.createObjectURL(file)` at line 255
- Revoked: `URL.revokeObjectURL(objectUrl)` in the `finally` block at line 314
- This ensures no memory leak regardless of success/failure

### 6.3 Image Downscaling (`DecoderApp.tsx:123-137`)

```typescript
function downscaleImage(img: HTMLImageElement, maxDim: number) {
  let w = img.naturalWidth;
  let h = img.naturalHeight;
  if (w > maxDim || h > maxDim) {
    const ratio = Math.min(maxDim / w, maxDim / h);
    w = Math.max(1, Math.round(w * ratio));
    h = Math.max(1, Math.round(h * ratio));
  }
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (ctx) ctx.drawImage(img, 0, 0, w, h);
  return { canvas, width: w, height: h };
}
```

**Differences from Scanner's downscaleImage:**
1. **No white background fill.** The Scanner fills the canvas with `#FFFFFF` before drawing (to handle transparent PNGs). The Decoder does NOT do this. This means transparent PNGs may decode incorrectly if jsQR interprets transparent pixels as black.
2. **No blank canvas check.** The Scanner verifies the canvas received actual pixel data via `isCanvasBlank()`. The Decoder skips this safety check.
3. **No premultiplied alpha handling.** The Scanner's WASM worker has explicit alpha=0 -> white (255) luminance fix. The Decoder relies entirely on jsQR's internal handling.

These are known gaps that could cause transparent PNGs to fail decoding in the Decoder but succeed in the Scanner.

### 6.4 jsQR Decode (`DecoderApp.tsx:267-269`)

```typescript
const code = jsQR(imageData.data, imageData.width, imageData.height, {
  inversionAttempts: 'attemptBoth',
});
```

**jsQR library characteristics:**
- Pure JavaScript (no WASM, no Workers)
- Runs on the main thread (can cause brief UI freeze for large images)
- QR code format only (no DataMatrix, Aztec, PDF417, etc.)
- `inversionAttempts: 'attemptBoth'` tries normal and inverted luminance (white-on-black QR codes)
- Returns `{ data, location }` or `null`
- Typically decodes in 5-50ms for a standard 400x400 QR image

### 6.5 Server Fallback (`DecoderApp.tsx:287-308`)

```typescript
try {
  const base64 = canvas.toDataURL('image/png').split(',')[1];
  const response = await fetch('/api/scan', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ image: base64 }),
  });
  const result = await response.json();
  if (result.success && typeof result.data?.content === 'string') {
    setContent(result.data.content);
    // ... generateQR + setQROutput (same as happy path)
    return;
  }
} catch { /* server fallback failed */ }
```

**When is the server fallback used?**
- When jsQR returns `null` (could not decode client-side)
- The server uses `sharp` for image decoding which handles more formats (TIFF, AVIF) and may succeed where canvas-based decoding fails

**Limitation:** The server fallback also uses jsQR (not ZXing), so it still only decodes QR codes. If the image contains a DataMatrix or other barcode, the server fallback will also fail.

### 6.6 QR Re-generation (`DecoderApp.tsx:274-283`)

After successful decode, the Decoder re-generates a QR code from the decoded content:

```typescript
const qrResult = await generateQR(code.data, {
  errorCorrectionLevel: 'M',
  width: 512,
});
if (qrResult.success) {
  setQROutput(qrResult.dataUrl ?? null, qrResult.svgString ?? null);
}
```

**Why re-generate?** Several code output formats (SVG, HTML, Base64, CSS, Markdown) embed the QR code image. The re-generated QR provides:
- `dataUrl`: PNG base64 data URL for HTML `<img>`, CSS `background-image`, Markdown `![]()`
- `svgString`: SVG markup for the SVG format output

This re-generation is non-critical -- wrapped in try/catch with empty catch. If it fails, formats that need the QR image fall back to placeholder text.

---

## 7. Code Generation Engine

### 7.1 generateCodeOutput (`decoder-store.ts:48-123`)

This is the core function that converts decoded QR content into a specific code format.

```typescript
export function generateCodeOutput(
  content: string,
  type: QRContentType,
  format: CodeFormat,
  svgString?: string | null,
  dataUrl?: string | null
): string
```

### 7.2 Format-by-Format Breakdown

#### raw (`decoder-store.ts:56-57`)
```typescript
case 'raw':
  return content;
```
No transformation. Returns the decoded QR string as-is.

#### json (`decoder-store.ts:59-88`)
```typescript
case 'json': {
  const obj: Record<string, string> = {
    type,
    content,
    length: String(content.length),
    detectedFormat: type,
  };
  // Add parsed fields based on type
  if (type === 'wifi') {
    obj.ssid = content.match(/S:([^;]*)/)?.[1] || '';
    obj.password = content.match(/P:([^;]*)/)?.[1] || '';
    obj.encryption = content.match(/T:([^;]*)/)?.[1] || 'WPA';
  } else if (type === 'url') {
    try {
      const url = new URL(content);
      obj.protocol = url.protocol.replace(':', '');
      obj.hostname = url.hostname;
      obj.pathname = url.pathname;
      obj.query = url.search;
    } catch {}
  } else if (type === 'email') {
    obj.to = content.replace(/^mailto:/i, '').split('?')[0];
  } else if (type === 'phone') {
    obj.number = content.replace(/^tel:/i, '');
  }
  return JSON.stringify(obj, null, 2);
}
```

**WiFi parsing limitation:** The regex `/S:([^;]*)/` does not handle escaped semicolons (`\;`) per the WiFi QR spec. Most QR generators don't escape semicolons, so this covers 99%+ of cases.

#### svg (`decoder-store.ts:90-91`)
```typescript
case 'svg':
  return svgString || `<!-- SVG not available. Upload a QR image to generate SVG code. -->`;
```
Returns the re-generated SVG string, or a fallback HTML comment if SVG generation failed.

#### html (`decoder-store.ts:93-97`)
```typescript
case 'html':
  if (dataUrl) {
    return `<img src="${dataUrl}" alt="QR Code" width="256" height="256" />\n<!-- QR Content: ${escapeHtml(content.slice(0, 100))}${content.length > 100 ? '...' : ''} -->`;
  }
  return `<!-- QR Code Image -->\n<img src="YOUR_QR_IMAGE_URL" alt="QR Code" width="256" height="256" />\n<!-- Content: ${escapeHtml(content)} -->`;
```
Embeds the PNG data URL directly in the `<img>` tag. Falls back to a placeholder URL if no dataUrl.

#### base64 (`decoder-store.ts:99-100`)
```typescript
case 'base64':
  return dataUrl || `<!-- Base64 data URL not available -->`;
```
Returns the raw PNG data URL string, or a fallback comment.

#### css (`decoder-store.ts:102-106`)
```typescript
case 'css':
  if (dataUrl) {
    return `.qr-code {\n  width: 256px;\n  height: 256px;\n  background-image: url("${dataUrl}");\n  background-size: contain;\n  background-repeat: no-repeat;\n  background-position: center;\n}\n\n/* QR Content: ${escapeHtml(content.slice(0, 80))} */`;
  }
  return `.qr-code {\n  width: 256px;\n  height: 256px;\n  background-image: url("YOUR_QR_IMAGE_URL");\n  background-size: contain;\n  background-repeat: no-repeat;\n  background-position: center;\n}`;
```
CSS class with the QR code as a background image.

#### markdown (`decoder-store.ts:108-112`)
```typescript
case 'markdown':
  if (dataUrl) {
    return `![QR Code](${dataUrl})\n\n> **Type:** ${type} | **Content:** \`${content.slice(0, 60)}${content.length > 60 ? '...' : ''}\``;
  }
  return `![QR Code](YOUR_QR_IMAGE_URL)\n\n> **Type:** ${type} | **Content:** \`${content.slice(0, 60)}${content.length > 60 ? '...' : ''}\``;
```
Markdown image syntax with metadata blockquote.

#### python (`decoder-store.ts:114-115`)
```typescript
case 'python':
  return `# QR Code Data - Auto-detected type: ${type}\nqr_content = '${escapePython(content)}'\nqr_type = '${type}'\n\n# Parse by type\nif qr_type == 'url':\n    print(f"URL: {qr_content}")\nelif qr_type == 'wifi':\n    import re\n    ssid = re.search(r'S:([^;]*)', qr_content).group(1) if re.search(r'S:([^;]*)', qr_content) else ''\n    password = re.search(r'P:([^;]*)', qr_content).group(1) if re.search(r'P:([^;]*)', qr_content) else ''\n    print(f"WiFi: {ssid}")\nelif qr_type == 'email':\n    print(f"Email: {qr_content.replace('mailto:', '')}")\nelse:\n    print(f"Content: {qr_content}")`;
```
Generates a runnable Python script with type-based parsing.

#### javascript (`decoder-store.ts:117-118`)
```typescript
case 'javascript':
  return `// QR Code Data - Auto-detected type: ${type}\nconst qrContent = "${escapeJs(content)}";\nconst qrType = "${type}";\n\n// Parse by type\nswitch (qrType) {\n  case "url":\n    console.log("URL:", qrContent);\n    break;\n  case "wifi": {\n    const ssid = qrContent.match(/S:([^;]*)/)?.[1] ?? "";\n    const password = qrContent.match(/P:([^;]*)/)?.[1] ?? "";\n    console.log("WiFi:", ssid);\n    break;\n  }\n  case "email":\n    console.log("Email:", qrContent.replace(/^mailto:/i, ""));\n    break;\n  default:\n    console.log("Content:", qrContent);\n}`;
```
Generates a runnable JavaScript script with switch/case type parsing.

### 7.3 Escape Functions

| Function | Input | Output | Used By |
|----------|-------|--------|---------|
| `escapeHtml(str)` | `& < > "` | `&amp; &lt; &gt; &quot;` | HTML, CSS, Markdown, SVG formats |
| `escapeJs(str)` | `\ ' " \n \r \t` | `\\ \\' \\" \\n \\r \\t` | JavaScript format |
| `escapePython(str)` | `\ ' \n \r \t` | `\\\\ \\' \\n \\r \\t` | Python format |

---

## 8. UI Component Architecture

### 8.1 Component Tree

```
DecoderApp (616 lines, main export)
  |
  +-- Top Bar (inline, lines 546-568)
  |     +-- Icon + Title + Badges (Real-time, Secure, Unlimited)
  |
  +-- CodeOutputPanel (lines 411-533)
  |     |
  |     +-- [if no content] --> UploadZone (lines 229-407)
  |     |     +-- Drag & Drop zone
  |     |     +-- File input (hidden)
  |     |     +-- Error display (AnimatePresence)
  |     |
  |     +-- [if content exists]:
  |           +-- Header bar (type badge, char count, "New" button)
  |           +-- FormatSelector (lines 199-225)
  |           |     +-- 9 format pills (horizontal scrollable)
  |           +-- Code preview (dark terminal theme)
  |           |     +-- macOS-style window chrome (red/yellow/green dots)
  |           |     +-- Syntax-highlighted <pre><code> block
  |           +-- Action buttons (Copy + Download)
  |
  +-- Bottom Section (inline, lines 577-612)
        +-- Supported QR types (URL, WiFi, Email, etc.)
        +-- Code format labels (9 formats)
        +-- Privacy note ("100% browser-based")
```

### 8.2 UploadZone Component (lines 229-407)

**State:**
- `processing: boolean` -- loading spinner while decoding
- `dragActive: boolean` -- drag highlight state
- `fileInputRef: RefObject<HTMLInputElement>` -- hidden file input

**Event Handlers:**
- `onDragOver` -- set `dragActive=true`
- `onDragLeave` -- set `dragActive=false`
- `onDrop` -- extract first file, call `processImage(file)`
- `onClick` -- trigger hidden file input click
- `onChange` (file input) -- call `processImage(file)`, reset input value

**Key design decisions:**
1. Single file only -- unlike Scanner's Bulk mode, Decoder handles one image at a time
2. Drag-and-drop is restricted to `ALLOWED_IMAGE_TYPES` at the drop handler level
3. The file input `accept` attribute lists `.png,.jpg,.jpeg,.webp,.gif,.bmp`
4. Error state uses `AnimatePresence` for smooth enter/exit transitions

### 8.3 CodeOutputPanel Component (lines 411-533)

**Conditional rendering:**
- If `!content` --> renders `UploadZone` (replaces itself)
- If `content` exists --> renders the full code output UI

**Key features:**
- **Type badge** -- shows detected QR type (URL, WiFi, etc.) with color-coded icon
- **Character count** -- `content.length` displayed in header
- **"New" button** -- calls `resetAll()` to return to upload state
- **Terminal-style code preview** -- dark background (`#0d1117`), macOS window chrome dots
- **Line count** -- `codeOutput.split('\n').length` shown in code header
- **Copy button** -- copies `codeOutput` (raw code, not highlighted HTML) to clipboard
- **Download button** -- saves `codeOutput` as a file with appropriate extension

### 8.4 FormatSelector Component (lines 199-225)

**Rendering:**
- Horizontal scrollable row of 9 format pills
- Active format pill: `bg-violet-500 text-white shadow-md shadow-violet-500/20`
- Inactive but content-available: `bg-muted/40 text-muted-foreground hover:...`
- No content (disabled): `bg-muted/20 text-muted-foreground/40 cursor-not-allowed`

**Behavior:**
- Clicking a pill calls `setFormat(f)` which triggers code output regeneration
- All pills disabled when `!content` (no QR decoded yet)

### 8.5 Visual Theme

The Decoder uses a **violet/indigo** theme (distinct from the Scanner's emerald/green theme):
- Primary accent: `bg-violet-500`, `shadow-violet-500/20`
- Type badges: individual colors (URL=blue, WiFi=purple, Email=amber, etc.)
- Code preview: GitHub-dark theme (`#0d1117` / `#161b22`)

---

## 9. Server API Route

### 9.1 Endpoint: POST /api/scan (`src/app/api/scan/route.ts`)

```
POST /api/scan
Content-Type: application/json

{ "image": "<base64-encoded PNG>" }
```

**Response (success):**
```json
{
  "success": true,
  "data": {
    "content": "https://example.com",
    "type": "url",
    "location": {
      "topLeft": { "x": 10, "y": 10 },
      "topRight": { "x": 390, "y": 10 },
      "bottomLeft": { "x": 10, "y": 390 },
      "bottomRight": { "x": 390, "y": 390 }
    }
  }
}
```

**Response (failure):**
```json
{
  "success": false,
  "error": "No QR code found. Ensure the image is clear, well-lit, and contains a valid QR code."
}
```

### 9.2 Security Hardening

| Protection | Implementation |
|-----------|---------------|
| Size limit (header) | `content-length > MAX_BASE64_SIZE * 1.4` --> 413 |
| Size limit (body) | `base64.length > 10MB` --> 413 |
| Size limit (file) | `file.size > 10MB` --> 413 |
| Input validation | Empty image data --> 400 |
| Content type check | Only JSON, multipart, or octet-stream accepted |
| Error sanitization | Internal errors return generic message, details logged server-side only |

### 9.3 Image Processing with Sharp

```typescript
const MAX_SCAN_DIMENSION = 2048;
const sharp = (await import('sharp')).default;
const { data, info } = await sharp(imageData)
  .resize(MAX_SCAN_DIMENSION, MAX_SCAN_DIMENSION, {
    fit: 'inside',
    withoutEnlargement: true,
  })
  .ensureAlpha()
  .raw()
  .toBuffer({ resolveWithObject: true });
```

**Why sharp instead of canvas?** On the server, there's no DOM/canvas API. Sharp handles:
- All image formats (PNG, JPG, WebP, GIF, BMP, TIFF, AVIF, SVG)
- Proper alpha channel handling (`ensureAlpha()`)
- Resizing with aspect ratio preservation
- Raw RGBA pixel output for jsQR

### 9.4 Dynamic Import Pattern

```typescript
const sharp = (await import('sharp')).default;
```

Sharp is imported dynamically to avoid bundling it in the client-side code. Next.js only includes it in the Node.js server bundle.

---

## 10. Syntax Highlighting System

### 10.1 highlightCode (`DecoderApp.tsx:141-171`)

A simple, regex-based syntax highlighter that produces HTML for `dangerouslySetInnerHTML`.

```typescript
function highlightCode(code: string, format: CodeFormat): string {
  // Step 1: HTML-escape the entire code
  let highlighted = code
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  // Step 2: Apply format-specific highlighting
  // ...
  return highlighted;
}
```

### 10.2 Format-Specific Highlighting Rules

| Format | What Gets Highlighted | Colors |
|--------|----------------------|--------|
| `json` | Keys, string values, numbers | violet keys, green strings, yellow numbers |
| `html` / `svg` | Tags, attributes, attribute values | pink tags, violet attributes, green values |
| `css` | Properties, comments | violet properties, gray comments |
| `python` / `javascript` | Comments, keywords, strings, numbers | gray comments, pink keywords, green strings, yellow numbers |

### 10.3 Security Note on dangerouslySetInnerHTML

```typescript
// Line 508:
<code dangerouslySetInnerHTML={{ __html: highlighted }} />
```

The `highlightCode()` function HTML-escapes the input FIRST (lines 143-146), then applies syntax highlighting by wrapping matched patterns in `<span>` tags. This means:

1. Raw QR content like `<script>alert(1)</script>` is escaped to `&lt;script&gt;alert(1)&lt;/script&gt;` before any highlighting is applied.
2. The regex replacements only ADD `<span>` tags around already-escaped content.
3. No user-controlled content is injected as raw HTML.

**However**, there is a theoretical risk: if a regex replacement breaks an HTML entity (e.g., splitting `&amp;` into `&am<span>p;</span>`), it could produce malformed HTML. In practice, the regex patterns are specific enough that this should not occur.

---

## 11. Security Considerations

### 11.1 XSS Prevention

| Vector | Protection | Location |
|--------|-----------|----------|
| Code output preview | HTML-escape before highlighting | `DecoderApp.tsx:143-146` |
| `dangerouslySetInnerHTML` | Escaped first, highlighted second | `DecoderApp.tsx:508` |
| SVG format output | SVG string from `qrcode` library (trusted) | `decoder-store.ts:90-91` |
| HTML format output | `escapeHtml()` on content in HTML comments | `decoder-store.ts:95-97` |

### 11.2 ObjectURL Cleanup

```typescript
// DecoderApp.tsx:251-255, 314
let objectUrl: string | null = null;
// ...
objectUrl = URL.createObjectURL(file);
// ...
finally {
  if (objectUrl) URL.revokeObjectURL(objectUrl);
  setProcessing(false);
}
```

The `finally` block ensures ObjectURL is always revoked. No leak possible.

### 11.3 Server API Security

- Request size limits at both header and body level
- Error messages sanitized (no internal details leaked to client)
- Sharp handles image parsing (no server-side XSS from SVG processing)
- Dynamic import prevents client-side bundling of sharp

### 11.4 Missing Security Protections (vs. Scanner)

The Scanner has several security features that the Decoder lacks:

| Protection | Scanner | Decoder |
|-----------|---------|---------|
| URL safety validation | `isUrlSafe()` blocks `javascript:`, `data:`, `vbscript:` | Not present |
| PII masking | `maskSensitiveData()` (credit cards, SSN) | Not present |
| CSV injection prevention | `escapeCsvCell()` prefixes formula chars | Not applicable |
| SVG file rejection | Explicit comment about XSS risk | Implicit (not in allowed types) |
| Canvas blank check | `isCanvasBlank()` verifies pixel data | Not present |
| Premultiplied alpha fix | White fill before drawImage | Not present |

---

## 12. Integration with App Shell

### 12.1 Mode Registration (`page.tsx`)

```typescript
// Line 53: Import
import { DecoderApp } from '@/components/qr/DecoderApp';

// Line 66: Browser tab title
decoder: 'Free QR Code Decoder -- Read Any QR Code Online | QRForge PRO',

// Line 80: Tool metadata (nav pill color/gradient)
decoder: { label: 'Decoder', icon: Code2, color: 'text-violet-500', gradient: 'from-violet-500 to-purple-600' },

// Line 129: Navigation order (6th of 7 tools)
const TOOL_NAV_ITEMS: AppMode[] = ['single', 'bulk', 'customize', 'scanner', 'converter', 'decoder', 'protect'];

// Line 340: Rendering (inside the "other tool views" section)
{mode === 'decoder' && <DecoderApp />}
```

### 12.2 Layout Constraints

The Decoder is rendered inside:
```tsx
<div className="flex-1 min-h-0 flex flex-col overflow-hidden">
  {mode === 'decoder' && <DecoderApp />}
</div>
```

This means:
- **Fixed height** -- the container takes up remaining viewport space after the header
- **No scrolling on the outer container** -- DecoderApp manages its own internal scrolling
- **overflow-hidden** -- prevents any bleed outside the container

DecoderApp's own layout:
```tsx
<div className="flex-1 flex flex-col min-h-0 relative overflow-hidden">
  <div className="flex-1 min-h-0 flex flex-col px-3 sm:px-4 pt-2 sm:pt-3">
    {/* Top bar */}
    {/* CodeOutputPanel (flex-1 min-h-0) */}
  </div>
  <div className="shrink-0 px-3 sm:px-4 pb-2 sm:pb-3 pt-1 sm:pt-2 space-y-1.5 sm:space-y-2">
    {/* Bottom badges */}
  </div>
</div>
```

### 12.3 Dynamic Tab Title

When `mode === 'decoder'`, `document.title` is set to:
```
Free QR Code Decoder -- Read Any QR Code Online | QRForge PRO
```

This is handled by the `useEffect` in `page.tsx` that watches `mode` changes.

---

## 13. Comparison with Scanner Tool

### 13.1 Architecture Comparison

| Aspect | Decoder | Scanner |
|--------|---------|---------|
| **Decode library** | jsQR (pure JS, ~50KB) | @zxing/library (WASM, ~2MB) |
| **Thread model** | Main thread | Web Worker pool (N-2 threads) |
| **Barcode support** | QR only | 14 formats |
| **Multi-scan** | No (1 image at a time) | Yes (up to 100 bulk) |
| **Camera support** | No | Yes (24fps, bounding boxes, torch, zoom) |
| **Server fallback** | Yes (POST /api/scan with sharp) | No |
| **State store** | `useDecoderStore` (238 lines) | `useScannerStore` (557 lines) |
| **UI theme** | Violet/indigo | Emerald/green |
| **Output** | 9 code formats (Raw, JSON, SVG, etc.) | Raw decoded text only |
| **History** | No (single result) | Yes (max 100 entries) |
| **Export** | Download code file | CSV/JSON export |
| **QR re-generation** | Yes (generates SVG/PNG from decoded content) | No |
| **PII masking** | No | Yes (credit cards, SSN) |
| **URL validation** | No | Yes (blocks dangerous schemes) |
| **Clipboard paste** | No | Yes (Upload + Bulk tabs) |
| **ObjectURL handling** | Single, revoked in finally | Multiple, tracked in Set, revoked on clear/unmount |

### 13.2 Why jsQR Instead of ZXing?

The Decoder uses jsQR instead of the Scanner's ZXing WASM for several reasons:

1. **Simplicity**: jsQR is a single import, no Worker pool needed
2. **Size**: jsQR is ~50KB vs ZXing's ~2MB WASM bundle
3. **QR-only focus**: The Decoder only needs QR decoding, not 14 barcode formats
4. **Main thread is acceptable**: The Decoder processes one image at a time (no camera loop), so blocking the main thread briefly is tolerable
5. **Server fallback covers edge cases**: When jsQR fails, the server's sharp+jsQR pipeline may succeed

### 13.3 Shared Code

| Module | What's Shared | Used By |
|--------|--------------|---------|
| `scanner-store.ts` | `ALLOWED_IMAGE_TYPES`, `MAX_FILE_SIZE`, `MAX_IMAGE_DIMENSION` | Decoder (constants only, no store) |
| `qr-generator.ts` | `generateQR()`, `sanitizeFilename()` | Decoder (for QR re-generation) |
| `jsQR` | Same library, different invocation contexts | Decoder (client + server) |
| `lucide-react` icons | Same icon set | Both |

---

## 14. What's Missing / Enhancement Blueprint

### 14.1 Functional Gaps

| Gap | Description | Priority |
|-----|-------------|----------|
| **No camera support** | Cannot scan QR codes via camera; upload only | High |
| **QR-only decoding** | Cannot decode DataMatrix, Aztec, PDF417, or 1D barcodes | High |
| **No clipboard paste** | Scanner supports Ctrl+V paste; Decoder does not | Medium |
| **No transparent PNG handling** | No white background fill before canvas drawImage; transparent PNGs may fail | Medium |
| **No blank canvas check** | Scanner's `isCanvasBlank()` detects race conditions; Decoder skips this | Medium |
| **No history** | Each decode replaces the previous; no way to review past decodes | Low |
| **No bulk mode** | Only one image at a time; no batch processing | Low |

### 14.2 Security Gaps

| Gap | Description | Priority |
|-----|-------------|----------|
| **No URL validation** | Scanner's `isUrlSafe()` blocks `javascript:` etc.; Decoder has no equivalent | High |
| **No PII masking** | Scanner masks credit card numbers and SSNs; Decoder shows raw content | High |
| **dangerouslySetInnerHTML** | Even though input is escaped first, a pure React approach would be safer | Medium |
| **No SVG rejection comment** | Scanner explicitly documents why SVG is excluded; Decoder just omits it silently | Low |

### 14.3 UX/SEO Gaps

| Gap | Description | Priority |
|-----|-------------|----------|
| **No SEO landing page** | Scanner has `ScannerEnhanced` + `ScannerAdSection` (848 lines of SEO content); Decoder has none | High |
| **No FAQ section** | Scanner has expandable FAQ; Decoder has none | Medium |
| **No feature cards** | Scanner has marketing feature cards; Decoder has minimal bottom badges | Medium |
| **No "Thin Content" fix** | Google/AdSense see minimal text; same problem Scanner had before ScannerEnhanced | High |

### 14.4 Code Quality Gaps

| Gap | Description | Priority |
|-----|-------------|----------|
| **Template literal code generation** | Python and JavaScript formats use single-line template literals with `\n` instead of multi-line strings | Medium |
| **No code format tests** | `generateCodeOutput()` is untested; malformed QR content could produce invalid code | Medium |
| **Regex-based highlighting** | Simple regex can break on edge cases (e.g., strings containing `//` in JS) | Low |
| **Shared type detection** | `detectQRType()` is duplicated in `decoder-store.ts` and `api/scan/route.ts` | Low |

### 14.5 Enhancement Blueprint

If the Decoder were to be enhanced, the recommended order would be:

1. **Add DecoderEnhanced.tsx wrapper** (like ScannerEnhanced) with SEO content to solve the "Thin Content" problem
2. **Add clipboard paste support** (Ctrl+V handler like Scanner's Upload tab)
3. **Add URL validation** (import `isUrlSafe()` from scanner-store or create shared utility)
4. **Add PII masking** (import `maskSensitiveData()` from scanner-store)
5. **Add white background fill** in `downscaleImage()` (like Scanner does)
6. **Add blank canvas check** (import `isCanvasBlank()` from Scanner)
7. **Add camera support** (would require switching to ZXing WASM or adding a separate camera component)
8. **Refactor template literal code generation** to use proper multi-line strings
9. **Extract shared type detection** to a common utility file
10. **Replace dangerouslySetInnerHTML** with a proper React syntax highlighting library (e.g., Prism.js or highlight.js)

---

*End of document. This architecture document provides a complete blueprint for understanding, maintaining, and enhancing the QRForge PRO Decoder tool.*
