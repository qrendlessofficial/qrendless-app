# Upload Box Unification — "same box, same redesign, everywhere"
### Verified against the live repo (Nov 2026) · icons ALWAYS preserved · fonts/colors untouched

## ⭐ RULE #1 — NEVER remove icons or sibling content
Every existing SVG icon (big brand marks AND the small icons under/around the
boxes), format badges, trust lines and hint text **stay exactly where they are**.
The redesign only restyles the drop *surface* (border, texture, shadow, hover).
When migrating a file to `<UploadDropzone>`, pass the tool's existing icon via
the `icon` prop — never delete it.

---

## ✅ DONE — 65+ tools already fixed by this kit (copy the files, nothing else)

| Mechanism | Tools |
|---|---|
| `shared/PdfUploadDropzone.tsx` (kit file) | 41 PDF tools + jpg-to-pdf, pdf-add-image, DocumentScanner |
| `shared/ImageToolShell.tsx` (kit file) | 18 image tools incl. combiner, collage, image-to-pdf, bulk-image-resizer |

## ⚡ DONE AUTOMATICALLY — global CSS in `globals.css` (kit file, zero edits)

The "GLOBAL DROPZONE AUTO-UPGRADE" block at the bottom of the kit's
`globals.css` restyles every remaining legacy box site-wide the moment you
deploy it — dashed border, dot-grid texture, indigo hover lift, hard-shadow
browse button, dark-mode fix (kills hard-coded `bg-white`):

- **Family 1** — gold-standard large box (Image Resizer pattern):
  `image-resizer`, `image-cropper`, `image-flipper`, `image-rotator` (+ any page
  using the same pattern — selector detects them automatically)
- **Family 3** — compact dashed boxes: `hash-generator`, `barcode-scanner`,
  `barcode-verifier`, `base64-encoder-decoder` (+ pattern matches)

Drag-over states are excluded via `:not()` guards — they keep working as-is.

## ✅ DONE — 6 truly custom overlay drop areas (kit files, all patched)

All six now carry the SIGNAL drag state (solid orange border + `bg-signal/10`
+ hard shadow "release to drop") and the Blueprint Bench idle state
(`border-border bg-card/50` + dot-grid texture via globals.css). Icons, file
handlers, busy/processing states: untouched.

| File | Status |
|---|---|
| `src/components/qr/DecoderApp.tsx` | ✅ in kit |
| `src/components/qr/ScannerApp.tsx` | ✅ in kit |
| `src/components/qr/BulkScanner.tsx` | ✅ in kit |
| `src/components/qr/QRExpiryChecker.tsx` | ✅ in kit |
| `src/components/barcode/QualityConverterApp.tsx` | ✅ in kit |
| `src/components/qr/QualityConverterApp.tsx` | ✅ in kit |

Agent recipe per file:
```
1. Find the drop container (grep "onDrop=")
2. Restyle ITS classes only → THEME.md §5.5 look:
   dashed border-2 · dot-grid bg · hover lift · signal dragOver state
   (border-solid border-signal bg-signal/5 scale-[1.01])
3. KEEP: every SVG icon, badge, hint, handler, ref, aria
4. bun run build → commit: fix(ui): dropzone — <tool> · blueprint bench
```

## Where to start (order)

```
Step 1 · Deploy the kit           → 65+ tools fixed instantly (shells + CSS)
Step 2 · QR family (files 1–4)    → flagship traffic, biggest visible win
Step 3 · QualityConverter ×2      → done
```

After Step 1, every upload surface on the site already shares the Blueprint
Bench DNA (dashed + dot-grid + hard shadows + indigo hover). Steps 2–3 are
polish — safe to do anytime, one small commit each.
