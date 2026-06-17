# QR Forge - Complete Project Snapshot (v2.2-Recovered)
**Date:** 2025-06-16 | **Status:** Production Ready | **LOC:** 66,500+

---

## ⚠️ SANDBOX RESET RECOVERY GUIDE

If the sandbox resets and you lose work, recovery is simple:

### Quick Recovery (Project files usually survive in /home/z/my-project)
```bash
cd /home/z/my-project
git log --oneline -5          # Check git history is intact
git status                    # Check for uncommitted changes
bun install                   # Reinstall deps if node_modules wiped
bun run db:push               # Rebuild SQLite db if needed
bun run dev                   # Start dev server on port 3000
```

### If git history is rolled back (commits missing)
The latest stable commit is tagged. Check tags:
```bash
cd /home/z/my-project && git tag -l
```
Restore from a tag:
```bash
git checkout v2.2-recovered -- src/    # Restore source from tag
```

---

## LATEST FIXES (v2.2-Recovered)

### Universal Download — All 7 Formats Working
File: `src/lib/qr-custom-renderer.ts` (appended at end, lines 5507+)

| Function | Purpose |
|---|---|
| `downloadCustomFormat()` | Main universal download — supports all 7 formats |
| `generateCustomQRCanvas()` | Generates QR canvas with optional transparent bg + frame |
| `convertCanvasToPDF()` | Browser-native PDF (binary assembly, no libraries) |
| `convertSVGtoEPS()` | Wraps SVG in PostScript header for EPS |
| `downloadBlob()` | Triggers browser download for a Blob |
| `sanitizeDownloadFilename()` | Filesystem-safe filename |

**7 Supported Formats:**
1. **PNG** — Standard canvas toBlob
2. **JPG** — Canvas composited on white background, JPEG quality 0.92
3. **WebP** — Canvas toBlob with webp, quality 0.92
4. **PNG-Transparent** — Canvas with transparent background (#FFFFFF00)
5. **SVG** — generateCustomSVG string export (or framed SVG)
6. **PDF** — Browser-native PDF 1.4 with DCTDecode (JPEG) image stream
7. **EPS** — SVG wrapped in PostScript header (BoundingBox + embedded SVG)

### CustomizeDownloadPanel.tsx Updated
- `handleDownload` now calls `downloadCustomFormat()` with `format: downloadFormat`
- Removed old always-PNG logic
- Removed unused `downloadCustomPNG` import

### Frame Preview (Already Intact — No Recovery Needed)
File: `src/components/qr/CustomizeQRApp.tsx` `useLiveQRRegeneration` hook (line 537+)
- Detects SVG template frames via `isSvgTemplateFrame(frameStyle)`
- Generates QR canvas via `generateCustomQROnCanvas()`
- Applies frame via `generateFramedQR()`
- Rasterizes at 512px preview for speed via `rasterizeSvgToCanvas()`
- Falls back to unframed QR if frame rendering fails

---

## PROJECT OVERVIEW

**Name:** QR Forge - Ultimate QR Code Toolkit  
**Framework:** Next.js 16 (App Router) + TypeScript 5  
**Styling:** Tailwind CSS 4 + shadcn/ui (New York style)  
**State Management:** Zustand stores  
**Database:** Prisma ORM (SQLite)  

### Features
1. **QR Generator** — 15+ data types (URL, WiFi, vCard, Email, SMS, etc.)
2. **Customize QR** — Full visual customization (colors, logo, frames, dot patterns, corner styles)
3. **Bulk QR** — Up to 5,000 QR codes with CSV import, ZIP download, tier-based chunking
4. **QR Scanner** — Camera/upload scanner with bulk mode
5. **QR Decoder** — Advanced decoder with ZXing worker
6. **QR Protect** — Password-encrypt QR codes (AES-256-GCM)
7. **Quality Converter** — Convert QR sizes/formats with print presets
8. **Renamer** — Batch rename QR codes

---

## APP ROUTING (src/app/page.tsx)

Single-page architecture with mode-based rendering:

| Mode | Component |
|---|---|
| home | PremiumHomePage |
| generator | QRGeneratorLandingPage |
| customize | CustomizeQRApp |
| bulk | BulkQRLandingPage |
| scanner | ScannerLandingPage |
| decoder | DecoderApp |
| protect | QRProtectApp |
| converter | QualityConverterApp |
| renamer | RenamerApp |

Navigation managed by `src/lib/mode-store.ts`.

---

## KEY ARCHITECTURAL PATTERNS

### 1. State Management (Zustand)
Each feature has its own store in `src/lib/`:
- `qr-store.ts` → QR Generator
- `customize-store.ts` → Customize QR
- `bulk-store.ts` → Bulk QR (tier system, chunking)
- `scanner-store.ts` → Scanner
- `decoder-store.ts` → Decoder
- `qr-protect-store.ts` → QR Protect
- `converter-store.ts` → Quality Converter
- `renamer-store.ts` → Renamer
- `mode-store.ts` → App navigation

### 2. QR Rendering Pipeline
```
qr-generator.ts (core data)
  → qr-custom-renderer.ts (visual rendering, 5800+ lines)
    → qr-frame-templates.ts (SVG frame templates)
    → frame-geometry.ts (frame math)
    → qr-visual-utils.ts (visual helpers)
    → qr-library-renderer.ts (batch rendering)
```

### 3. Bulk QR Tier System
```
CSV Parse / Manual Entry → Data Validation → Tier Assignment
  → Chunked Generation (adaptive chunk sizes)
  → Progress Tracking (parsing/generating/packing/done)
  → ZIP Packaging (JSZip)
  → Download
```
- Tier 1: 1-500 rows → chunk size 10
- Tier 2: 501-2000 rows → chunk size 20
- Tier 3: 2001-5000 rows → chunk size 5 (prevents OOM)

### 4. Scanner Pipeline
```
Camera Feed / Upload → Canvas Frame Capture
  → Worker Pool (decode-worker, zxing-worker, enhance-worker)
  → Multi-format Detection (jsQR + ZXing)
  → Enhancement (contrast, sharpen, binarize)
  → Result Aggregation
```

### 5. QR Protect (AES-256-GCM)
```
Input → Password → PBKDF2 Key Derivation → AES-256-GCM Encrypt
  → Encrypted Payload → QR Code
Decryption: QR Scan → Encrypted Payload → Password → AES-256-GCM Decrypt → Original
```

---

## CRITICAL FILES (Do Not Lose)

### Rendering Engine
| File | Lines | Purpose |
|---|---|---|
| `src/lib/qr-custom-renderer.ts` | 5834 | QR rendering + all 7 download formats |
| `src/lib/qr-generator.ts` | 1090 | Core QR generation |
| `src/lib/qr-library-renderer.ts` | 1853 | Batch rendering |
| `src/lib/qr-frame-templates.ts` | 683 | SVG frame templates |
| `src/lib/frame-geometry.ts` | 536 | Frame geometry |
| `src/lib/qr-types.ts` | 13768 | All QR type definitions |

### State Stores
| File | Lines | Purpose |
|---|---|---|
| `src/lib/bulk-store.ts` | 1024 | Bulk QR state + tier system |
| `src/lib/customize-store.ts` | 981 | Customize QR state |
| `src/lib/qr-store.ts` | 223 | Main QR generator state |
| `src/lib/scanner-store.ts` | 556 | Scanner state |
| `src/lib/decoder-store.ts` | 575 | Decoder state |

### Main Components
| File | Lines | Purpose |
|---|---|---|
| `src/app/page.tsx` | 352 | App entry + mode routing |
| `src/components/qr/CustomizeQRApp.tsx` | 650 | Customize app + frame preview |
| `src/components/qr/CustomizeDownloadPanel.tsx` | 2011 | Download UI (all formats) |
| `src/components/qr/BulkQRLandingPage.tsx` | 1427 | Bulk QR landing |
| `src/components/qr/BulkDataEntry.tsx` | 2851 | Bulk data entry |
| `src/components/qr/BulkDownloadPanel.tsx` | 2563 | Bulk ZIP download |
| `src/components/qr/ScannerApp.tsx` | 2109 | Scanner app |

---

## DEPENDENCIES

### Production (key packages)
```
next@^16.1.1, react@^19, typescript@^5
tailwindcss@^4, @radix-ui/* (20+), lucide-react
zustand, @tanstack/react-query, @tanstack/react-virtual
qrcode, @zxing/library, jsqr, jszip, jspdf, file-saver
framer-motion, next-themes, next-auth, prisma, @prisma/client
z-ai-web-dev-sdk, zod, react-hook-form
```

### Dev
```
eslint, eslint-config-next, @tailwindcss/postcss, tw-animate-css, bun-types
```

Full list in `package.json`.

---

## VERIFICATION CHECKLIST

After recovery, verify:
1. ✅ `bun run lint` — 0 errors (2 pre-existing warnings OK)
2. ✅ `bun run dev` — Server starts on port 3000, returns 200
3. ✅ Home page loads with all tool cards
4. ✅ QR Generator creates QR codes
5. ✅ Customize QR shows live preview with frames
6. ✅ All 7 download formats work (PNG, JPG, WebP, PNG-Transparent, SVG, PDF, EPS)
7. ✅ Bulk QR: CSV import, manual entry, ZIP download
8. ✅ Scanner: Camera mode + upload mode
9. ✅ Decoder: Multi-format decoding
10. ✅ QR Protect: Encrypt + Decrypt
11. ✅ Sticky footer on all pages
12. ✅ Mobile responsive layout

---

## GIT RECOVERY COMMANDS

```bash
# Check current state
cd /home/z/my-project
git log --oneline -10
git tag -l
git status

# If working tree has uncommitted changes you want to keep:
git add -A && git commit -m "Save current state"

# If working tree is dirty and you want to discard:
git checkout -- .

# Restore from a specific commit:
git checkout <commit-hash> -- src/

# Create a fresh tag after recovery:
git tag -a v2.X-recovered -m "Recovered state"
```

---

**Last Updated:** 2025-06-16  
**Git Commit:** 4ff3bd9 (Recover: universal downloadCustomFormat)  
**Total Source Files:** 100+  
**Total Lines of Code:** 66,500+
