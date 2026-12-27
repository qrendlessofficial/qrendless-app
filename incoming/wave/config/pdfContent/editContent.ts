import type { PdfToolRichContent } from './types';

/**
 * Complete, codebase-verified content for all 15 Edit & Sign PDF tools.
 * Every control, limit, button label, and output matches components/pdf/EditPdfTools.tsx.
 */
export const EDIT_PDF_CONTENT: Record<string, PdfToolRichContent> = {
  'pdf-edit': {
    steps: [
      {
        title: 'Open your PDF document',
        body: 'Drop, select, or paste your PDF file to launch the interactive page canvas with Undo/Redo and Zoom toolbar controls.',
      },
      {
        title: 'Place text, highlights & boxes',
        body: 'Pick Text, Highlight, or Rect mode in the settings panel, adjust text/font size (8–48 pt) and color, click anywhere on the page to place, and drag to fine-tune position.',
      },
      {
        title: 'Fine-tune & save PDF',
        body: 'Click any placed overlay to adjust size, font size, color, opacity (20%–100%), or rotation (−30° to +30°), then click Save PDF.',
      },
    ],
    deepGuide: [
      {
        title: 'What PDF Edit Does',
        body: 'PDF Edit is an interactive visual studio for adding custom text labels, translucent highlight bars, and opaque cover-up rectangles onto any page of a PDF directly inside your browser.',
      },
      {
        title: 'Toolbar: Page Jump, Undo/Redo & Zoom',
        body: 'The dedicated top studio toolbar includes Previous/Next arrows, an editable Jump-to-Page input, Undo and Redo history buttons for placed items, and live Zoom controls from 75% to 175% in 25% steps.',
      },
      {
        title: 'Interactive Overlay Editing & Dragging',
        body: 'Click directly on any page preview to drop the active item type (Text, Highlight, or Rect). Once placed, drag any item smoothly across the page, select it to tweak font size, opacity (20%–100%), color, or rotation (−30° to +30°), or remove it individually.',
      },
      {
        title: 'Placed Items Manager',
        body: 'The settings panel lists every item placed across all pages (`label · P.N`). Clicking an entry jumps straight to that page and selects it; Clear removes all overlays in one click.',
      },
      {
        title: 'Real PDF Output & Zero Uploads',
        body: 'Changes are embedded directly onto matching pages via pdf-lib inside your browser memory. Nothing is uploaded, and zero watermarks are added.',
      },
      {
        title: 'Need Freehand Drawing or Signatures?',
        body: 'For freehand ink sketching, switch to PDF Annotate. For typed/drawn/uploaded signatures with 17 fonts and a 3×3 snap grid, open PDF Sign.',
      },
    ],
    aToZGuide: [
      { area: 'Input & Dropzone', details: 'Single-PDF dropzone supporting click, drag-and-drop, and paste (.pdf).' },
      { area: 'Top Toolbar', details: 'Previous/Next page, Jump-to-Page box, Undo/Redo overlay stack, Zoom out/in (75%–175%).' },
      { area: 'Mode Switcher', details: 'Three interactive tools: Text, Highlight (translucent bar), and Rect (solid cover-up block).' },
      { area: 'Style Controls', details: 'Text input, Font size slider (8–48 pt), and native Color picker.' },
      { area: 'Selected Item Inspector', details: 'Per-item sliders for Size / Font Size, Color, Opacity (20%–100%), and Rotate (−30° to +30°).' },
      { area: 'Placed Items List', details: 'Shows all overlays across every page; click to jump/select, Trash icon to remove, or Clear all.' },
      { area: 'Output Action', details: 'Save PDF writes all overlays into the exported document via pdf-lib.' },
    ],
    features: [
      { title: 'Text, Highlight & Cover-Ups', body: 'Switch cleanly between text labels, highlighter bars, and opaque cover-up rectangles.' },
      { title: 'Undo/Redo & Zoom (75%–175%)', body: 'Step backward/forward through edits and zoom in for pixel-accurate alignment.' },
      { title: 'Drag & Fine-Tune Inspector', body: 'Drag placed items live and tweak font size, opacity, color, or angle.' },
      { title: '100% Client-Side Privacy', body: 'All edits happen locally in browser memory with zero server uploads.' },
    ],
    specs: [
      { label: 'Input Format', value: 'Single PDF (.pdf)' },
      { label: 'Output Format', value: 'Edited PDF (.pdf)' },
      { label: 'Tools', value: 'Text · Highlight · Rectangle Cover-Up' },
      { label: 'Canvas Controls', value: 'Drag · Undo/Redo · Zoom 75%–175%' },
      { label: 'Processing', value: '100% client-side (pdf-lib + PDF.js)' },
    ],
    useCases: [
      'Filling in blank lines, dates, or corrections on non-fillable PDF forms',
      'Covering up typos or outdated numbers cleanly with white/colored rectangles',
      'Highlighting key clauses or totals before sending a contract for review',
      'Adding quick review notes directly across multi-page reports',
    ],
    faqs: [
      { q: 'Can I reposition an item after clicking to place it?', a: 'Yes. Simply drag any placed text, highlight, or rectangle directly on the page preview to adjust its exact position.' },
      { q: 'Does PDF Edit support Undo and Redo?', a: 'Yes. Use the Undo and Redo arrow buttons inside the top toolbar to step through your placement history.' },
      { q: 'How do I remove a cover-up rectangle securely?', a: 'Note that cover-up rectangles overlay visually; for permanently destroying confidential text underneath, use PDF Redact.' },
      { q: 'Are my edited PDFs uploaded anywhere?', a: 'Never. Everything runs locally inside your browser tab.' },
    ],
  },

  'pdf-add-text': {
    steps: [
      {
        title: 'Load your PDF document',
        body: 'Drop, select, or paste your PDF to display page 1 inside the interactive placement stage.',
      },
      {
        title: 'Configure text, size & color',
        body: 'Type your text inside the settings panel, set Font size (8–48 pt) and Color, then click anywhere on the page preview to stamp it.',
      },
      {
        title: 'Adjust & save PDF',
        body: 'Drag placed text into exact alignment, tweak opacity or rotation if desired, and click Save PDF to download.',
      },
    ],
    deepGuide: [
      {
        title: 'What PDF Add Text Does',
        body: 'PDF Add Text gives you a streamlined click-to-place workflow for stamping clean text strings onto any page of a PDF without extra clutter.',
      },
      {
        title: 'Live Styling Before & After Placement',
        body: 'Enter your desired text, drag the Font Size slider (8–48 pt), and pick any ink color before clicking the page. Once stamped, click any text block to adjust its font size, color, opacity (20%–100%), or rotation (−30° to +30°) individually.',
      },
      {
        title: 'Precision Dragging, Zoom & Undo/Redo',
        body: 'Use the top toolbar to zoom from 75% to 175%, jump between pages, and Undo/Redo placements cleanly.',
      },
      {
        title: 'Multi-Page Placed Items Tracker',
        body: 'Every added text element appears in the Placed items list showing its snippet and page number so you can jump back to any label instantaneously.',
      },
      {
        title: 'Real Vector Text Embedding',
        body: 'Stamped text is written directly into the PDF via pdf-lib rather than rasterized, keeping letters crisp and selectable.',
      },
      {
        title: 'Private Browser Execution',
        body: 'Forms, applications, letters, and certificates stay completely inside local browser memory with zero uploads.',
      },
    ],
    aToZGuide: [
      { area: 'Input & Dropzone', details: 'Single-PDF dropzone supporting click, drag-and-drop, and paste (.pdf).' },
      { area: 'Top Toolbar', details: 'Page jump, Previous/Next arrows, Undo/Redo stack, Zoom (75%–175%), and Save PDF button.' },
      { area: 'Text & Style Controls', details: 'Text input field, Font size slider (8–48 pt), and native Color picker.' },
      { area: 'Placement & Drag', details: 'Click anywhere on the preview to stamp text; drag live to fine-tune position.' },
      { area: 'Per-Item Inspector', details: 'Adjust Font size, Color, Opacity (20%–100%), and Rotate (−30° to +30°) on selected text.' },
      { area: 'Placed Items List', details: 'Jump-to-item, delete individual text labels, or Clear all.' },
    ],
    features: [
      { title: 'Click-to-Stamp Text', body: 'Add dates, names, labels, or answers directly onto any spot on any page.' },
      { title: 'Custom Size, Color & Angle', body: 'Dial in 8–48 pt typography, any color, 20%–100% opacity, and −30° to +30° tilt.' },
      { title: 'Undo/Redo & Zoom', body: 'Fine-tune alignment accurately at up to 175% zoom.' },
      { title: 'Lossless Vector Text', body: 'Writes crisp selectable text straight into the exported PDF via pdf-lib.' },
    ],
    specs: [
      { label: 'Input Format', value: 'Single PDF (.pdf)' },
      { label: 'Output Format', value: 'Updated PDF (.pdf)' },
      { label: 'Font Size', value: '8–48 pt slider + custom color' },
      { label: 'Transforms', value: 'Drag · Opacity 20–100% · Rotate ±30°' },
      { label: 'Processing', value: '100% client-side (pdf-lib)' },
    ],
    useCases: [
      'Typing names, dates, and answers onto flat scanned application forms',
      'Labeling charts, architectural PDFs, or printed instructions cleanly',
      'Adding invoice status stamps like PAID or APPROVED in crisp color',
      'Personalizing PDF certificates and award templates quickly',
    ],
    faqs: [
      { q: 'Can I add different text strings on multiple pages?', a: 'Yes. Update the "Text to add" input, navigate to any page with the top Page Bar, and click to place.' },
      { q: 'Can I move text after placing it?', a: 'Yes. Drag any placed text label directly across the page preview.' },
      { q: 'Will the added text be sharp when printed?', a: 'Yes. Text is embedded directly as crisp PDF vector glyphs via pdf-lib.' },
      { q: 'Are my files uploaded?', a: 'Never. Everything runs locally inside your browser tab.' },
    ],
  },

  'pdf-add-image': {
    steps: [
      {
        title: 'Load your PDF document',
        body: 'Drop, select, or paste the target PDF file into the workspace stage.',
      },
      {
        title: 'Upload logo or photo stamp',
        body: 'Click Upload Logo / Photo in the right settings panel (bottom panel on mobile), then click anywhere on the page preview to place it.',
      },
      {
        title: 'Resize, position & save',
        body: 'Drag the placed image to align it, tune Size (5%–60% width), Opacity (20%–100%), and Rotate (−30° to +30°), then click Save PDF.',
      },
    ],
    deepGuide: [
      {
        title: 'What PDF Add Image Does',
        body: 'PDF Add Image stamps logos, seals, QR codes, headshots, or photo attachments directly onto any page of a PDF inside your browser with live drag placement.',
      },
      {
        title: 'Logo & Photo Intake',
        body: 'Click "Upload Logo / Photo" to load any image file (`image/*`). A clean thumbnail preview confirms your active stamp before you click the page preview to place it (default 24% width).',
      },
      {
        title: 'Live Drag, Size, Opacity & Rotation',
        body: 'Select any stamped image on the canvas to drag it cleanly into position and adjust its exact Size slider (5%–60% of page width), Opacity slider (20%–100%), and Rotation angle (−30° to +30°).',
      },
      {
        title: 'Multi-Page Stamping & Undo/Redo',
        body: 'Use the top toolbar to jump across pages, zoom between 75% and 175%, and Undo/Redo placements. The Placed items list lets you jump back to or delete any stamp.',
      },
      {
        title: 'Transparent PNG Support',
        body: 'PNG logos and company seals preserve clean transparency when stamped on top of PDF letterheads or certificates.',
      },
      {
        title: 'Zero-Upload Privacy',
        body: 'Both your PDF and your brand logos or ID photos stay strictly in local browser memory with zero network transfer.',
      },
    ],
    aToZGuide: [
      { area: 'Input & Dropzone', details: 'Single-PDF dropzone supporting click, drag-and-drop, and paste (.pdf).' },
      { area: 'Upload Logo / Photo', details: 'Accepts `image/*` inside the settings panel and displays an active stamp preview.' },
      { area: 'Top Toolbar', details: 'Page navigation, Jump-to-Page, Undo/Redo stack, Zoom (75%–175%), and Save PDF CTA.' },
      { area: 'Interactive Placement', details: 'Click anywhere on the preview to stamp the image (default 24% width); drag live to move.' },
      { area: 'Selected Image Controls', details: 'Size slider (5%–60% width), Opacity slider (20%–100%), and Rotate slider (−30° to +30°).' },
      { area: 'Placed Items List', details: 'Tracks every stamped image with page number, jump-select, delete, and Clear all.' },
    ],
    features: [
      { title: 'Transparent PNG & JPG Stamps', body: 'Drop company logos, official seals, QR codes, or photos directly onto any page.' },
      { title: 'Live Resize & Rotate Sliders', body: 'Scale from 5% to 60% width, tweak opacity (20%–100%), and rotate ±30°.' },
      { title: 'Drag Placement & Zoom', body: 'Position stamps visually at up to 175% zoom with Undo/Redo support.' },
      { title: '100% Local Processing', body: 'Never uploads PDFs or proprietary image stamps.' },
    ],
    specs: [
      { label: 'Input Formats', value: 'PDF (.pdf) + Logo/Photo (PNG, JPG, WebP)' },
      { label: 'Output Format', value: 'Updated PDF (.pdf)' },
      { label: 'Stamp Controls', value: 'Size 5%–60% · Opacity 20–100% · Rotate ±30°' },
      { label: 'Processing', value: '100% client-side (pdf-lib)' },
    ],
    useCases: [
      'Stamping a company logo or official seal onto invoices and letters',
      'Placing a custom QREndless QR code onto flyers, menus, or ticket PDFs',
      'Adding a passport photo onto flat PDF application forms',
      'Embedding product screenshots or diagrams onto presentation handouts',
    ],
    faqs: [
      { q: 'Does it preserve transparent backgrounds on PNG logos?', a: 'Yes. PNG stamps embed with transparency intact so they blend cleanly onto white or tinted PDF pages.' },
      { q: 'Can I stamp the same logo on multiple pages?', a: 'Yes. Once your image is loaded, switch pages via the top Page Bar and click wherever you want to place another copy.' },
      { q: 'How do I resize a stamped image?', a: 'Click the placed image on the page to select it, then drag the Size slider (5%–60%) inside the settings panel.' },
      { q: 'Are my files uploaded?', a: 'Never. Everything runs locally in browser RAM.' },
    ],
  },

  'pdf-annotate': {
    steps: [
      {
        title: 'Load your PDF document',
        body: 'Drop, select, or paste your PDF file to launch the full markup and freehand drawing studio.',
      },
      {
        title: 'Pick markup tool & color',
        body: 'Choose Text, Highlight, Rect, or Draw (freehand pen with 1–14 px width slider). Draw directly on pages or click to place overlays.',
      },
      {
        title: 'Review & save annotated PDF',
        body: 'Switch pages freely (ink saves automatically per page), clear ink if needed, and click Save PDF to embed all annotations.',
      },
    ],
    deepGuide: [
      {
        title: 'What PDF Annotate Does',
        body: 'PDF Annotate combines structured markup tools (Text notes, translucent Highlights, and Rectangle callouts) with a smooth freehand pen canvas so you can mark up proofs, homework, and contracts right inside your browser.',
      },
      {
        title: 'Four Markup Modes',
        body: 'Switch instantaneously between Text (8–48 pt notes), Highlight (translucent marker bars), Rect (solid box callouts), and Draw (pressure-free rounded freehand ink with a 1–14 px pen width slider).',
      },
      {
        title: 'Per-Page Freehand Ink Layer',
        body: 'Each page keeps its own independent transparent ink layer (`pageInkUrls`). Moving between pages saves your strokes automatically, and "Clear Page Ink" wipes only the currently active page.',
      },
      {
        title: 'Undo/Redo, Zoom & Drag Positioning',
        body: 'Zoom from 75% to 175% for detailed markup, drag placed text/highlight/rect items live, tweak selected item opacity/size/angle, and step through overlay history via Undo/Redo.',
      },
      {
        title: '100% Local Confidentiality',
        body: 'Draft feedback, legal markups, and graded exams never leave your device memory.',
      },
      {
        title: 'Signature Alternative',
        body: 'If you specifically need typed calligraphy fonts, initials, dates, or a 3×3 snap grid for contract signing, open PDF Sign.',
      },
    ],
    aToZGuide: [
      { area: 'Input & Dropzone', details: 'Single-PDF dropzone supporting click, drag-and-drop, and paste (.pdf).' },
      { area: 'Top Toolbar', details: 'Page Jump, Previous/Next arrows, Undo/Redo stack, Zoom (75%–175%), and Save PDF CTA.' },
      { area: 'Markup Modes', details: 'Four buttons: Text, Highlight, Rect, and Draw (freehand pen canvas).' },
      { area: 'Draw Pen Controls', details: 'Color picker, Pen width slider (1–14 px), and per-page Clear Page Ink button.' },
      { area: 'Per-Page Ink Persistence', details: 'Stores separate PNG ink layer per page number as you navigate.' },
      { area: 'Overlay Inspector', details: 'Adjust Size, Font Size, Color, Opacity (20%–100%), and Rotate (±30°) on selected items.' },
    ],
    features: [
      { title: 'Freehand Pen + Markup Tools', body: 'Draw with a smooth 1–14 px pen or place text, highlights, and callout boxes.' },
      { title: 'Per-Page Ink Storage', body: 'Annotate page 1, switch to page 3, and return — every stroke stays right where you drew it.' },
      { title: 'Clear Single-Page Ink', body: 'Reset freehand ink on the current page without disturbing other pages.' },
      { title: 'Zero Server Uploads', body: 'Markup proofs and exams privately inside browser memory.' },
    ],
    specs: [
      { label: 'Input Format', value: 'Single PDF (.pdf)' },
      { label: 'Output Format', value: 'Annotated PDF (.pdf)' },
      { label: 'Tools', value: 'Text · Highlight · Rect · Freehand Draw (1–14 px)' },
      { label: 'Canvas Controls', value: 'Per-page ink · Drag · Undo/Redo · Zoom 75–175%' },
      { label: 'Processing', value: '100% client-side (pdf-lib + HTML5 Canvas)' },
    ],
    useCases: [
      'Grading student PDF essays and assignments with red pen feedback',
      'Marking up design proofs and floor plans on tablets or touchscreens',
      'Highlighting key takeaways across research papers while reading',
      'Leaving visual review callouts before sending documents back to teammates',
    ],
    faqs: [
      { q: 'Does drawing on page 2 erase what I drew on page 1?', a: 'No. Freehand ink is stored independently per page number so every page keeps its own strokes.' },
      { q: 'Does "Clear Page Ink" erase my text notes too?', a: 'No. It clears only the freehand drawing layer on the currently viewed page; placed items have their own Clear button.' },
      { q: 'Can I draw with my finger or stylus on a tablet?', a: 'Yes. The freehand canvas uses touch-safe pointer events (`touch-none`) so drawing never scrolls the page accidentally.' },
      { q: 'Are my annotated files uploaded?', a: 'Never. Everything stays strictly inside your browser tab.' },
    ],
  },

  'pdf-sign': {
    steps: [
      {
        title: 'Open your document',
        body: 'Click, drag, or paste your contract, NDA, or offer letter to render pages inside the signing studio.',
      },
      {
        title: 'Create signature & stamps',
        body: 'Pick Sign, Init (Initials), Date, Check (✓), or Cross (✕) with an 8-color ink palette. Create signatures via Draw (1–8 px pen), Type (17 fonts, B/I/U, spacing, 5 presets, box/border), or Upload image.',
      },
      {
        title: 'Snap, fine-tune & save',
        body: 'Click anywhere on the page or tap the 3×3 quick-snap grid (TL–BR), drag to fine-tune, adjust size/opacity/rotation, and click Apply Signature & Download.',
      },
    ],
    deepGuide: [
      {
        title: 'What PDF Sign Does',
        body: 'PDF Sign gives you a complete client-side signing studio to add handwritten, typed, or uploaded visible signatures — plus initials, dates, checkmarks, and X marks — directly onto any page of a PDF.',
      },
      {
        title: '5 Placeable Items & 8-Color Ink Palette',
        body: 'Switch between Sign, Init (editable initials), Date (defaults to today’s locale date), ✓ Checkmark, and ✕ Cross. Choose ink from an 8-color palette: Black, Navy, Blue, Charcoal, Crimson, Emerald, Violet, or Sepia.',
      },
      {
        title: 'Draw, Type (17 Fonts & 5 Presets) or Upload',
        body: 'Draw smoothly with an adjustable 1–8 px pen. Type your name using 17 serif/script/calligraphy fonts, Bold/Italic/Underline toggles, letter spacing slider (−2 to +8 px), 5 one-click style presets (Classic Ink, Pen Blue, Formal Slate, Bold Marker, Angled Stamp), and optional background box & border. Or Upload any signature image file.',
      },
      {
        title: '3×3 Quick-Snap Grid & Live Fine-Tuning',
        body: 'Click straight on the document preview OR tap any of the 9 instant snap positions (TL, TC, TR, ML, C, MR, BL, BC, BR). After placing, drag items live, zoom 75%–175%, Undo/Redo, and fine-tune Size (5%–60%), Opacity (20%–100%), and Rotation (−30° to +30°).',
      },
      {
        title: 'Visible Flattened Signature Notice',
        body: 'PDF Sign applies a visible flattened signature graphic directly onto your document locally in RAM (not a cryptographic PKI certificate-based digital signature). Signatures never leave your browser.',
      },
      {
        title: 'Recommended Signing Workflow',
        body: 'Need fillable fields completed first? Use PDF Form Filler. Once your signature is applied and downloaded, lock the signed contract from accidental edits using PDF Protect.',
      },
    ],
    aToZGuide: [
      { area: 'Input & Dropzone', details: 'Single-PDF dropzone supporting click, drag-and-drop, and paste (.pdf).' },
      { area: 'Top Toolbar', details: 'Page Jump, Previous/Next arrows, Undo/Redo, Zoom (75%–175%), and Apply Signature & Download CTA.' },
      { area: '5 Placeable Item Types', details: 'Sign (signature image), Init (initials text), Date (editable date stamp), ✓ Check, and ✕ Cross.' },
      { area: '8-Color Ink Palette', details: 'Black, Navy, Blue, Charcoal, Crimson, Emerald, Violet, and Sepia circular swatches.' },
      { area: 'Draw Mode', details: 'Touch-safe canvas pad with Pen width slider (1–8 px), Use Signature, and Clear pad button.' },
      { area: 'Type Mode', details: '17 fonts, 5 one-click style presets, B/I/U toggles, letter spacing slider (−2 to +8 px), live preview, and box/border checkbox.' },
      { area: 'Upload Mode', details: 'Upload any existing PNG/JPG signature image directly from your device.' },
      { area: '3×3 Snap Grid', details: 'Instant one-tap placement at TL, TC, TR, ML, C, MR, BL, BC, or BR positions.' },
      { area: 'Selected Item Inspector', details: 'Adjust Size (5%–60%), Opacity (20%–100%), and Rotation (−30° to +30°), or delete/clear.' },
    ],
    features: [
      { title: 'Draw, Type & Upload Signatures', body: '17 fonts, 5 style presets, B/I/U, spacing, box/border, 1–8 px draw pad, or image upload.' },
      { title: '5 Stamps + 8 Ink Colors', body: 'Sign, Initials, Date, Check (✓), and Cross (✕) across 8 curated ink shades.' },
      { title: '3×3 Snap Grid & Live Drag', body: 'Drop instantly into any corner or drag freely at up to 175% zoom with Undo/Redo.' },
      { title: '100% Private Local Signing', body: 'Your signature and contracts stay strictly inside your browser tab memory.' },
    ],
    specs: [
      { label: 'Item Types', value: 'Signature · Initials · Date · Check · Cross' },
      { label: 'Type Styling', value: '17 Fonts · 5 Presets · B/I/U · Spacing · Box/Border' },
      { label: 'Ink Palette', value: '8 colors (Black, Navy, Blue, Charcoal, Crimson, Emerald, Violet, Sepia)' },
      { label: 'Placement', value: 'Click · Drag · 3×3 Snap Grid · Zoom 75–175% · Undo/Redo' },
      { label: 'Output Type', value: 'Visible flattened signature · Client-side only' },
    ],
    useCases: [
      'Signing rental leases, NDAs, offer letters, and freelance agreements without printing',
      'Adding initials and dates across multi-page compliance packets',
      'Checking off Yes/No boxes on PDF checklists using ✓ and ✕ stamps',
      'Applying consistent formal inked stamps across invoices and approvals',
    ],
    faqs: [
      { q: 'Is this a cryptographic certificate-based digital signature?', a: 'No. PDF Sign places a clean visible flattened signature image directly onto your PDF pages. It does not require or generate a paid PKI certificate.' },
      { q: 'Can I sign once and place my signature on multiple pages?', a: 'Yes. Once created, switch pages using the top Page Bar and click (or tap the 3×3 grid) on every page that needs your signature.' },
      { q: 'Is my drawn signature saved to any server?', a: 'Never. Everything stays purely inside your browser tab memory and clears when you close or refresh.' },
      { q: 'Can I lock the signed PDF so others cannot edit it?', a: 'Yes. Open PDF Protect right after downloading to password-lock your signed copy.' },
    ],
    guide: {
      slug: 'sign-pdf-online-guide',
      title: 'Sign a PDF Online — Draw, Type, or Upload Your Signature',
      summary: 'Step-by-step guide to signing contracts and approvals without printing.',
    },
  },

  'pdf-watermark': {
    steps: [
      {
        title: 'Load your PDF document',
        body: 'Drop, select, or paste your PDF file to preview page 1 with a live watermark overlay.',
      },
      {
        title: 'Customize watermark style',
        body: 'Edit Watermark text (default CONFIDENTIAL), Color, Size (18–100 pt), Opacity (8%–85%), and Rotation (−60° to +60°) while watching the live stage.',
      },
      {
        title: 'Save watermarked PDF',
        body: 'Step through pages if needed to verify visibility, then click Save PDF to stamp every page losslessly.',
      },
    ],
    deepGuide: [
      {
        title: 'What PDF Watermark Does',
        body: 'PDF Watermark stamps centered diagonal or horizontal text watermarks across every page of a PDF using pdf-lib, with real-time visual preview inside the studio stage.',
      },
      {
        title: 'Complete Style Controls',
        body: 'Customize exact wording (e.g. CONFIDENTIAL, DRAFT, SAMPLE, DO NOT COPY), pick any hex color, resize from 18 pt to 100 pt (default 52 pt), tune opacity from 8% to 85% (default 28%), and rotate between −60° and +60° (default 35°).',
      },
      {
        title: 'Real-Time Stage Preview',
        body: 'Every slider adjustment reflects instantaneously centered over your active PDF page so you can guarantee underlying text remains readable before exporting.',
      },
      {
        title: 'Multi-Page Checking',
        body: 'Use the top Page Bar to step through light, dark, or graphic-heavy pages and ensure your watermark opacity looks balanced throughout.',
      },
      {
        title: 'Lossless Vector Embedding',
        body: 'Watermarks are written as crisp vector text objects across every page via pdf-lib without rasterizing original page typography.',
      },
      {
        title: 'Zero Uploads',
        body: 'Draft proposals, unpublished portfolios, and confidential briefs remain completely local inside your browser.',
      },
    ],
    aToZGuide: [
      { area: 'Input & Dropzone', details: 'Single-PDF dropzone supporting click, drag-and-drop, and paste (.pdf).' },
      { area: 'Top Toolbar', details: 'Page Bar navigation (Previous/Next + Jump-to-Page) and Save PDF CTA.' },
      { area: 'Watermark Text & Color', details: 'Custom text input (default `CONFIDENTIAL`) and native Color picker (default `#0284c7`).' },
      { area: 'Size, Opacity & Angle Sliders', details: 'Size 18–100 pt (default 52 pt), Opacity 8%–85% (default 28%), Rotation −60° to +60° (default 35°).' },
      { area: 'Live Preview Overlay', details: 'Renders centered watermark live over the currently selected page preview.' },
      { area: 'Output Quality', details: 'Applies vector text watermark across all pages via pdf-lib.' },
    ],
    features: [
      { title: 'Instant Live Preview', body: 'Watch size, opacity, color, and diagonal rotation update smoothly over your real page.' },
      { title: 'Precision Sliders', body: 'Size 18–100 pt, Opacity 8%–85%, and Rotation −60° to +60°.' },
      { title: 'Vector Text Stamping', body: 'Crisp watermark lettering across every page without blurring source text.' },
      { title: '100% Client-Side', body: 'Private drafts never touch an external server.' },
    ],
    specs: [
      { label: 'Input Format', value: 'Single PDF (.pdf)' },
      { label: 'Output Format', value: 'Watermarked PDF (.pdf)' },
      { label: 'Controls', value: 'Text · Color · Size 18–100pt · Opacity 8–85% · Angle ±60°' },
      { label: 'Processing', value: '100% client-side (pdf-lib)' },
    ],
    useCases: [
      'Marking draft contracts and proposals with a clear DRAFT diagonal stamp',
      'Protecting client proofs or portfolios with a subtle SAMPLE watermark',
      'Flagging sensitive financial documents as CONFIDENTIAL before review',
      'Adding brand names or copyright notices across distributed guides',
    ],
    faqs: [
      { q: 'Will the watermark apply to every page automatically?', a: 'Yes. Clicking Save PDF stamps the configured watermark across all pages in your document.' },
      { q: 'What opacity keeps underlying text easy to read?', a: 'Between 18% and 30% usually stays clearly visible without obstructing fine print.' },
      { q: 'Can I make a flat horizontal watermark instead of diagonal?', a: 'Yes. Slide Rotation to `0°` inside the settings panel.' },
      { q: 'Does watermarking convert pages to images?', a: 'No. Watermarks are stamped as crisp vector text via pdf-lib.' },
    ],
  },

  'pdf-page-numbers': {
    steps: [
      {
        title: 'Load your PDF document',
        body: 'Drop, select, or paste your PDF file to preview page 1 with a live page number badge.',
      },
      {
        title: 'Pick position, format & start',
        body: 'Select Position (Bottom Center/Right/Left, Top Center/Right), Format (`Page 1 of N`, `1, 2, 3...`, or `— 1 —`), and Start number.',
      },
      {
        title: 'Save numbered PDF',
        body: 'Use the top Page Bar to verify preview numbering on later pages, then click Save PDF to stamp every page.',
      },
    ],
    deepGuide: [
      {
        title: 'What PDF Page Numbers Does',
        body: 'PDF Page Numbers stamps clean, evenly positioned page numbering across every page of a PDF document using pdf-lib — ideal after combining documents inside PDF Merger.',
      },
      {
        title: 'Five Margin Positions',
        body: 'Choose Bottom Center (default), Bottom Right, Bottom Left, Top Center, or Top Right to avoid colliding with existing titles or logos.',
      },
      {
        title: 'Three Numbering Formats & Custom Start',
        body: 'Select `Page 1 of N` (default), simple numeric `1, 2, 3...`, or decorative `— 1 —`. Change Start number from `1` to any positive integer when numbering continuation chapters or appendices.',
      },
      {
        title: 'Live Page-by-Page Preview',
        body: 'The studio stage renders the exact formatted label right in the chosen margin position on the current page, updating live as you step through pages.',
      },
      {
        title: 'Lossless Vector Stamping',
        body: 'Numbers render as sharp vector text via pdf-lib while keeping original text, links, and fonts completely intact.',
      },
      {
        title: 'Need Full Headers & Footers?',
        body: 'If you also want custom left/center/right text lines alongside `{n}` and `{total}` tokens, switch to PDF Header Footer.',
      },
    ],
    aToZGuide: [
      { area: 'Input & Dropzone', details: 'Single-PDF dropzone supporting click, drag-and-drop, and paste (.pdf).' },
      { area: 'Top Toolbar', details: 'Page Bar navigation (Previous/Next + Jump-to-Page) and Save PDF button.' },
      { area: 'Position Selector', details: 'Bottom Center, Bottom Right, Bottom Left, Top Center, and Top Right.' },
      { area: 'Format Selector', details: '`Page 1 of N`, `1, 2, 3...`, and `— 1 —`.' },
      { area: 'Start Number Input', details: 'Starts numbering from any positive integer (default 1).' },
      { area: 'Live Stage Preview', details: 'Shows the exact positioned page number badge live on the preview page.' },
    ],
    features: [
      { title: '5 Margin Positions', body: 'Place numbers cleanly in Bottom Center/Left/Right or Top Center/Right.' },
      { title: '3 Clean Formats', body: 'Choose `Page 1 of N`, `1, 2, 3...`, or `— 1 —` with live preview.' },
      { title: 'Custom Starting Number', body: 'Start at page 5, 11, or any offset when numbering merged chapters.' },
      { title: 'Zero Server Uploads', body: 'Stamped losslessly via pdf-lib inside your browser memory.' },
    ],
    specs: [
      { label: 'Input Format', value: 'Single PDF (.pdf)' },
      { label: 'Output Format', value: 'Numbered PDF (.pdf)' },
      { label: 'Positions', value: 'Bottom C/L/R · Top C/R' },
      { label: 'Formats', value: 'Page 1 of N · Simple · — 1 —' },
      { label: 'Processing', value: '100% client-side (pdf-lib)' },
    ],
    useCases: [
      'Adding sequential numbers right after combining files in PDF Merger',
      'Preparing court submissions, reports, or theses requiring page counts',
      'Numbering appendix packets starting from a custom continuation number',
      'Improving navigation inside printed multi-page training binders',
    ],
    faqs: [
      { q: 'Can I start numbering from page 10 instead of page 1?', a: 'Yes. Set Start number to `10` and pages will stamp sequentially as 10, 11, 12, etc.' },
      { q: 'Does it preserve existing text quality?', a: 'Yes. Numbers are added losslessly via pdf-lib with zero rasterization.' },
      { q: 'Can I put numbers in the top corner instead of the bottom?', a: 'Yes. Pick Top Center or Top Right from the Position dropdown.' },
      { q: 'Are my PDFs uploaded?', a: 'Never. Everything stays strictly inside your browser tab.' },
    ],
  },

  'pdf-header-footer': {
    steps: [
      {
        title: 'Load your PDF document',
        body: 'Drop, select, or paste your PDF file to preview live header and footer strips on page 1.',
      },
      {
        title: 'Fill header & footer zones',
        body: 'Type custom text into Left, Center, and Right inputs for both Header and Footer. Use `{n}` for current page and `{total}` for total pages.',
      },
      {
        title: 'Verify & save PDF',
        body: 'Preview live token replacement across pages using the top Page Bar, then click Save PDF.',
      },
    ],
    deepGuide: [
      {
        title: 'What PDF Header Footer Does',
        body: 'PDF Header Footer adds crisp running headers and footers across all six margin slots (Header Left/Center/Right and Footer Left/Center/Right) across every page of your PDF.',
      },
      {
        title: 'Dynamic Page Tokens',
        body: 'Include `{n}` and `{total}` anywhere inside any header or footer field (for example: `Page {n} of {total}`). The preview stage and exported PDF automatically substitute exact numbers per page.',
      },
      {
        title: 'Flexible Empty Slots',
        body: 'Leave any of the six inputs blank to omit that slot cleanly — add only a centered title at the top, or a full three-column footer across the bottom.',
      },
      {
        title: 'Live Multi-Page Verification',
        body: 'Both top and bottom margins render live over your document preview. Step through pages to confirm alignment and token output before exporting.',
      },
      {
        title: 'Lossless Vector Output',
        body: 'Headers and footers write as sharp vector text via pdf-lib without touching underlying page content or increasing file size noticeably.',
      },
      {
        title: 'Zero-Upload Privacy',
        body: 'All header/footer stamping runs strictly inside local browser memory with zero network transfer.',
      },
    ],
    aToZGuide: [
      { area: 'Input & Dropzone', details: 'Single-PDF dropzone supporting click, drag-and-drop, and paste (.pdf).' },
      { area: 'Header Inputs (3 Zones)', details: 'Left, Center (default `Document Title`), and Right inputs.' },
      { area: 'Footer Inputs (3 Zones)', details: 'Left (default `QREndless Studio`), Center, and Right (default `Page {n} of {total}`).' },
      { area: 'Dynamic Tokens', details: '`{n}` inserts current page number; `{total}` inserts total page count.' },
      { area: 'Live Stage Preview', details: 'Renders top and bottom 3-column margin strips live over every previewed page.' },
      { area: 'Output Quality', details: 'Vector pdf-lib stamping across all pages.' },
    ],
    features: [
      { title: '6 Independent Margin Slots', body: 'Customize Left, Center, and Right text across both Header and Footer.' },
      { title: 'Dynamic `{n}` & `{total}` Tokens', body: 'Auto-insert live page numbers inside any running text line.' },
      { title: 'Instant Visual Preview', body: 'Verify spacing and token text live over every page before exporting.' },
      { title: 'Lossless Vector Stamping', body: 'Crisp typography without rasterizing original PDF pages.' },
    ],
    specs: [
      { label: 'Input Format', value: 'Single PDF (.pdf)' },
      { label: 'Output Format', value: 'Updated PDF (.pdf)' },
      { label: 'Zones', value: 'Header L/C/R · Footer L/C/R' },
      { label: 'Tokens', value: '`{n}` (page) · `{total}` (total pages)' },
      { label: 'Processing', value: '100% client-side (pdf-lib)' },
    ],
    useCases: [
      'Branding client reports with document titles, dates, and page counts',
      'Adding confidentiality notices across every footer of a board packet',
      'Labeling multi-page SOPs with revision IDs and company names',
      'Standardizing mixed merged PDFs with uniform headers and footers',
    ],
    faqs: [
      { q: 'How do dynamic page numbers work in headers or footers?', a: 'Type `{n}` for the current page number and `{total}` for the document’s total page count (e.g. `Page {n} of {total}`).' },
      { q: 'Can I leave the header blank and only add a footer?', a: 'Yes. Clear any header or footer box and that slot will be skipped cleanly.' },
      { q: 'Does this rasterize my PDF pages?', a: 'No. Text stamps losslessly as vector PDF objects via pdf-lib.' },
      { q: 'Are my files uploaded?', a: 'Never. Everything stays strictly inside browser memory.' },
    ],
  },

  'pdf-bates-numbering': {
    steps: [
      {
        title: 'Load your legal or archive PDF',
        body: 'Drop, select, or paste your PDF document to preview the bottom-right Bates stamp live on page 1.',
      },
      {
        title: 'Configure prefix, start, digits & suffix',
        body: 'Set Prefix (default `DOC-`), Start #, zero-padded Digits (1–10, default 6), and optional Suffix while checking the live monospace preview.',
      },
      {
        title: 'Apply Bates stamps & save',
        body: 'Step through pages to verify sequential increments, then click Save PDF to stamp every page losslessly.',
      },
    ],
    deepGuide: [
      {
        title: 'What PDF Bates Numbering Does',
        body: 'PDF Bates Numbering stamps sequential, zero-padded identification codes (such as `DOC-000001`, `DOC-000002`, `DOC-000003`) in the bottom-right corner of every page for legal discovery, compliance archives, and audit packets.',
      },
      {
        title: 'Prefix, Start #, Digits & Suffix',
        body: 'Customize Prefix (e.g. `CASE-A-` or `EX-`), Start # (e.g. `1` or `250`), Digits padding (1–10 digits, defaulting to 6), and optional Suffix (e.g. `-CONF`).',
      },
      {
        title: 'Live Monospace Stamp Preview',
        body: 'Both the settings panel (`Preview: DOC-000001`) and the bottom-right corner of the page stage update in real time as you type or switch pages.',
      },
      {
        title: 'Sequential Continuation Across Files',
        body: 'Need to Bates-stamp multiple exhibit PDFs sequentially? Note the last number of Exhibit A and enter the next integer as Start # for Exhibit B.',
      },
      {
        title: 'Zero-Upload Legal Confidentiality',
        body: 'Privileged legal filings, evidence packets, and discovery documents never touch an external server — everything processes locally inside browser memory.',
      },
      {
        title: 'Lossless Vector Output',
        body: 'Bates stamps embed as crisp vector text without disturbing original document fonts, scans, or searchability.',
      },
    ],
    aToZGuide: [
      { area: 'Input & Dropzone', details: 'Single-PDF dropzone supporting click, drag-and-drop, and paste (.pdf).' },
      { area: 'Top Toolbar', details: 'Page Bar navigation (Previous/Next + Jump-to-Page) and Save PDF CTA.' },
      { area: 'Prefix & Suffix Inputs', details: 'Custom text before (default `DOC-`) and after the zero-padded number.' },
      { area: 'Start # & Digits', details: 'Start integer (min 1) and zero-padding width (1–10 digits, default 6).' },
      { area: 'Live Preview', details: 'Monospace stamp readout in settings panel + bottom-right overlay on the page preview.' },
      { area: 'Output Quality', details: 'Lossless vector stamping across every page via pdf-lib.' },
    ],
    features: [
      { title: 'Standard Legal Bates Format', body: 'Supports custom Prefix, zero-padded 1–10 Digits, Start #, and optional Suffix.' },
      { title: 'Live Corner Preview', body: 'Confirm exact stamp wording and sequential increment across every page.' },
      { title: 'Cross-File Continuation', body: 'Start at any sequence number to stamp multi-file discovery sets seamlessly.' },
      { title: '100% Private Local Stamping', body: 'Confidential legal documents never leave your browser.' },
    ],
    specs: [
      { label: 'Input Format', value: 'Single PDF (.pdf)' },
      { label: 'Output Format', value: 'Bates-stamped PDF (.pdf)' },
      { label: 'Controls', value: 'Prefix · Start # · 1–10 Digits · Suffix' },
      { label: 'Default Example', value: '`DOC-000001`, `DOC-000002`, ...' },
      { label: 'Processing', value: '100% client-side (pdf-lib)' },
    ],
    useCases: [
      'Indexing litigation discovery and exhibit packets with unique page IDs',
      'Tagging financial audit binders or compliance submissions sequentially',
      'Assigning archival serial numbers across scanned record batches',
      'Continuing exact Bates sequences across multiple separate PDF volumes',
    ],
    faqs: [
      { q: 'How do I format a 6-digit stamp starting at 100?', a: 'Set Prefix (e.g. `EX-`), Start # to `100`, and Digits to `6` to produce `EX-000100`, `EX-000101`, etc.' },
      { q: 'Where is the Bates stamp placed?', a: 'It stamps cleanly in the bottom-right margin of every page.' },
      { q: 'Does stamping disturb existing selectable text?', a: 'No. Stamps write losslessly via pdf-lib without rasterizing pages.' },
      { q: 'Are legal files kept strictly local?', a: 'Yes. Zero files ever leave your device.' },
    ],
  },

  'pdf-background': {
    steps: [
      {
        title: 'Load your PDF document',
        body: 'Drop, select, or paste your PDF file to display page 1 in the preview stage.',
      },
      {
        title: 'Pick backdrop color & opacity',
        body: 'Choose any background tint with the Color picker (default `#f0f9ff`) and tune Opacity between 10% and 100% (default 60%).',
      },
      {
        title: 'Apply & download PDF',
        body: 'Preview the tinted backdrop blended live behind your document text, then click Save PDF to export.',
      },
    ],
    deepGuide: [
      {
        title: 'What PDF Background Does',
        body: 'PDF Background adds a solid tinted color backdrop behind every page in your PDF — great for soft cream reading backgrounds, subtle brand tints, or color-coded document sets.',
      },
      {
        title: 'Color Picker & Opacity Controls',
        body: 'Choose any hex shade via the native Color picker and slide Opacity from 10% to 100% (in 5% steps, default 60%) to dial in anything from a delicate pastel wash to a rich solid backing.',
      },
      {
        title: 'Live Blended Preview',
        body: 'The studio stage displays the tint live behind your rendered PDF using multiply blending so you can confirm black text and charts stay crisp and readable.',
      },
      {
        title: 'Multi-Page Consistency',
        body: 'Step through pages using the top Page Bar to verify color balance across covers, tables, and body pages before exporting.',
      },
      {
        title: 'Zero-Upload Privacy',
        body: 'Color tinting runs completely locally inside your browser tab memory via pdf-lib.',
      },
      {
        title: 'Tips for Comfortable Reading',
        body: 'Warm cream tints (`#fdf6e3` at 35%–50%) reduce bright-white glare when printing handouts or reading on backlit screens.',
      },
    ],
    aToZGuide: [
      { area: 'Input & Dropzone', details: 'Single-PDF dropzone supporting click, drag-and-drop, and paste (.pdf).' },
      { area: 'Top Toolbar', details: 'Page Bar navigation (Previous/Next + Jump-to-Page) and Save PDF CTA.' },
      { area: 'Backdrop Color Picker', details: 'Full hex color selector (default soft blue `#f0f9ff`).' },
      { area: 'Opacity Slider', details: 'Range 10%–100% in 5% steps (default 60%).' },
      { area: 'Live Preview Stage', details: 'Displays tinted backdrop live behind the previewed page via multiply blend.' },
      { area: 'Output Quality', details: 'Applies background tint layer across every page via pdf-lib.' },
    ],
    features: [
      { title: 'Any Color Tint', body: 'Pick any custom brand shade, pastel wash, or warm cream reading paper tint.' },
      { title: '10%–100% Opacity Slider', body: 'Fine-tune subtle transparency cleanly with instant preview feedback.' },
      { title: 'Multiply-Blended Preview', body: 'Ensure headings, body text, and charts stay sharp over your chosen shade.' },
      { title: '100% Client-Side', body: 'Zero uploads, zero accounts, and zero watermarks.' },
    ],
    specs: [
      { label: 'Input Format', value: 'Single PDF (.pdf)' },
      { label: 'Output Format', value: 'Tinted PDF (.pdf)' },
      { label: 'Controls', value: 'Hex Color Picker · Opacity 10%–100%' },
      { label: 'Processing', value: '100% client-side (pdf-lib)' },
    ],
    useCases: [
      'Giving harsh white PDFs a softer warm cream reading backdrop',
      'Color-coding department handouts or multi-version drafts visually',
      'Adding subtle brand background tints behind proposals and menus',
      'Creating high-visibility colored flyers without redesigning source files',
    ],
    faqs: [
      { q: 'Will dark text stay readable on top of the background?', a: 'Yes — choose light pastel shades or keep Opacity between 15% and 55% for strong contrast.' },
      { q: 'Does the background color apply to all pages?', a: 'Yes. Every page receives the uniform configured color and opacity.' },
      { q: 'Can I preview multiple pages before saving?', a: 'Yes. Step through pages with the top Page Bar.' },
      { q: 'Are my PDFs uploaded?', a: 'Never. Everything runs locally in browser RAM.' },
    ],
  },

  'pdf-form-maker': {
    steps: [
      {
        title: 'Load your static PDF form',
        body: 'Drop, select, or paste any flat PDF template or intake sheet to open the interactive canvas.',
      },
      {
        title: 'Add fillable fields by clicking',
        body: 'Enter a Field name, select Text Input or Checkbox, and click directly onto the blank lines on the preview page to place real AcroForm fields.',
      },
      {
        title: 'Review field list & save PDF',
        body: 'Check the placed fields list inside the settings panel (delete any mistake), then click Save PDF to embed genuine fillable AcroForm fields.',
      },
    ],
    deepGuide: [
      {
        title: 'What PDF Form Maker Does',
        body: 'PDF Form Maker transforms flat, unfillable PDF sheets into genuine interactive AcroForm PDFs containing real fillable text inputs and clickable checkboxes that recipients can complete inside Chrome, Acrobat, Preview, or PDF Form Filler.',
      },
      {
        title: 'Click-to-Place Field Creation',
        body: 'Type a descriptive Field name in the settings panel, pick Text Input or Checkbox, and click directly on the corresponding slot on the PDF preview. Each placement auto-suffixes cleanly (`_1`, `_2`) so field names stay unique.',
      },
      {
        title: 'Live Pin Badges & Field List',
        body: 'Placed fields render as crisp badges (`text: Field_1`) directly over their exact page coordinates. The settings list tracks every field across all pages with one-click Trash deletion.',
      },
      {
        title: 'Multi-Page Support, Zoom & Undo',
        body: 'Navigate between pages with the top Page Bar and zoom between 75% and 175% to align fields cleanly with printed boxes or underlines.',
      },
      {
        title: 'Standard AcroForm Compatibility',
        body: 'Fields are generated natively via pdf-lib’s AcroForm API so they open as genuine editable controls in standard PDF readers.',
      },
      {
        title: 'Test Your New Form Immediately',
        body: 'After downloading, open your newly created PDF straight inside PDF Form Filler to test typing into inputs and checking boxes — or lock permissions afterwards.',
      },
    ],
    aToZGuide: [
      { area: 'Input & Dropzone', details: 'Single-PDF dropzone supporting click, drag-and-drop, and paste (.pdf).' },
      { area: 'Top Toolbar', details: 'Page Jump, Previous/Next arrows, Zoom (75%–175%), Fields counter, and Save PDF CTA.' },
      { area: 'Field Name & Type', details: 'Text name input + Type dropdown (Text Input or Checkbox).' },
      { area: 'Click-to-Place Canvas', details: 'Drops unique named AcroForm field pins (`kind: name_N`) directly onto clicked coordinates.' },
      { area: 'Field List Manager', details: 'Scrollable list showing every placed field name + page number (`P.N`) with Trash delete button.' },
      { area: 'Output Standard', details: 'Genuine fillable AcroForm fields written via pdf-lib.' },
    ],
    features: [
      { title: 'Real AcroForm Fields', body: 'Creates genuine fillable Text Inputs and Checkboxes recognized by major PDF viewers.' },
      { title: 'Click-to-Place Pins', body: 'Click directly onto blank lines or check boxes at up to 175% zoom.' },
      { title: 'Auto-Unique Field Names', body: 'Automatically appends numeric suffixes to prevent duplicate-field conflicts.' },
      { title: '100% Client-Side', body: 'Build internal HR, intake, and order forms strictly inside browser memory.' },
    ],
    specs: [
      { label: 'Input Format', value: 'Single flat PDF (.pdf)' },
      { label: 'Output Format', value: 'Fillable AcroForm PDF (.pdf)' },
      { label: 'Field Types', value: 'Text Input · Checkbox' },
      { label: 'Processing', value: '100% client-side (pdf-lib AcroForm)' },
    ],
    useCases: [
      'Turning scanned intake sheets or HR onboarding PDFs into fillable forms',
      'Adding interactive checkboxes to consent waivers and checklists',
      'Preparing reusable client questionnaire PDFs that anyone can fill electronically',
      'Testing custom forms before distributing via email or web download',
    ],
    faqs: [
      { q: 'Will the fields work in Adobe Acrobat and Chrome PDF Viewer?', a: 'Yes. PDF Form Maker writes genuine PDF AcroForm fields supported across all standard readers.' },
      { q: 'Can I place fields on multiple pages of the same PDF?', a: 'Yes. Switch pages via the top Page Bar and click wherever each new field belongs.' },
      { q: 'How do I fix a field I clicked in the wrong spot?', a: 'Click its Trash icon inside the settings panel field list, then click the right spot on the page preview.' },
      { q: 'Are my form templates uploaded?', a: 'Never. Everything stays inside local browser RAM.' },
    ],
  },

  'pdf-form-filler': {
    steps: [
      {
        title: 'Upload a fillable PDF form',
        body: 'Drop, select, or paste an AcroForm PDF to automatically detect all text inputs and checkboxes inside.',
      },
      {
        title: 'Fill detected form fields',
        body: 'Complete every detected text field and toggle checkboxes directly inside the clean responsive form grid above the page preview.',
      },
      {
        title: 'Flatten (optional) & save',
        body: 'Optionally check "Flatten fields after filling" so answers cannot be edited later, then click Save PDF to download.',
      },
    ],
    deepGuide: [
      {
        title: 'What PDF Form Filler Does',
        body: 'PDF Form Filler automatically inspects uploaded PDFs for interactive AcroForm fields, renders a clean accessible input grid for every text box and checkbox, and writes your completed answers right back into the PDF.',
      },
      {
        title: 'Smart Empty-Form Detection',
        body: 'If an uploaded PDF is flat and contains zero interactive AcroForm fields, a clear amber notice appears recommending PDF Form Maker so you can add fillable fields (or PDF Add Text to type directly onto lines).',
      },
      {
        title: 'Optional Flatten Toggle',
        body: 'Leave "Flatten fields after filling" unchecked if recipients may need to revise answers later. Check it to lock entered values permanently into the PDF page artwork so no one can alter them.',
      },
      {
        title: 'Live Page Preview Reference',
        body: 'Step through pages right underneath the field grid to cross-check printed instructions and field placement while completing entries.',
      },
      {
        title: 'Complete Privacy for Personal Forms',
        body: 'Tax forms, medical intake packets, employment applications, and banking forms stay strictly inside browser RAM — zero network uploads.',
      },
      {
        title: 'Sign & Lock After Filling',
        body: 'Need to add your signature after completing the form? Open the saved PDF straight inside PDF Sign, then lock it with PDF Protect.',
      },
    ],
    aToZGuide: [
      { area: 'Input & Dropzone', details: 'Single-PDF dropzone supporting click, drag-and-drop, and paste (.pdf).' },
      { area: 'Auto-Detection Grid', details: 'Lists every detected AcroForm text input and checkbox automatically in a 2-column grid.' },
      { area: 'Field Counter', details: 'Settings panel displays exact count of detected interactive fields.' },
      { area: 'Flatten Fields Checkbox', details: 'Optional toggle to permanently flatten entered answers onto the PDF pages.' },
      { area: 'No-Field Warning', details: 'Helpful prompt directing flat PDFs to PDF Form Maker when 0 fields are found.' },
      { area: 'Output Action', details: 'Save PDF writes completed (and optionally flattened) form values via pdf-lib.' },
    ],
    features: [
      { title: 'Auto-Detects AcroForm Fields', body: 'Surfaces every interactive text input and checkbox cleanly on upload.' },
      { title: 'Optional Field Flattening', body: 'Keep forms editable for revisions or flatten permanently before submission.' },
      { title: 'Clean Mobile-Friendly Inputs', body: 'Fill complex government or HR forms comfortably without zooming tiny PDF boxes.' },
      { title: 'Zero Server Uploads', body: 'Sensitive personal, tax, and HR data never leaves your browser.' },
    ],
    specs: [
      { label: 'Input Format', value: 'Fillable AcroForm PDF (.pdf)' },
      { label: 'Output Format', value: 'Completed PDF (editable or flattened)' },
      { label: 'Field Types', value: 'Text Inputs · Checkboxes' },
      { label: 'Processing', value: '100% client-side (pdf-lib AcroForm)' },
    ],
    useCases: [
      'Filling out W-9, visa, insurance, or employment onboarding PDFs safely',
      'Completing fillable school permission slips and locking answers via Flatten',
      'Rapidly checking boxes and entering names on mobile phones',
      'Preparing completed application packets ready to send straight to PDF Sign',
    ],
    faqs: [
      { q: 'What does "Flatten fields after filling" do?', a: 'Flattening merges your typed text and checkmarks permanently into the page so recipients cannot accidentally edit or erase them.' },
      { q: 'Why did my PDF say "No interactive AcroForm fields detected"?', a: 'The PDF is a flat static layout without embedded form fields. Use PDF Form Maker to add fillable fields, or PDF Add Text to type directly onto lines.' },
      { q: 'Is personal data like addresses or IDs ever uploaded?', a: 'Never. All form reading and saving run strictly in your browser memory.' },
      { q: 'Can I sign the PDF right after filling it?', a: 'Yes. Save the completed PDF and open it in PDF Sign to draw, type, or upload your signature.' },
    ],
  },

  'pdf-links': {
    steps: [
      {
        title: 'Load your PDF document',
        body: 'Drop, select, or paste your PDF file to inspect its pages in the studio stage.',
      },
      {
        title: 'Add clickable URL annotations',
        body: 'Click "Add Link Annotation" in the settings panel, enter the destination URL (e.g. `https://example.com`) and target Page number, or remove entries anytime.',
      },
      {
        title: 'Save PDF with live links',
        body: 'Click Save PDF to write real clickable external URI link annotations via pdf-lib.',
      },
    ],
    deepGuide: [
      {
        title: 'What PDF Links Does',
        body: 'PDF Links embeds real clickable external hyperlink annotations (`https://...`) onto specified pages of a PDF document right inside your browser.',
      },
      {
        title: 'Simple Link Manager Rows',
        body: 'Tap "Add Link Annotation" as many times as needed. Each row provides a URL text field, a target Page number input (bounded from 1 to total pages), and a Remove button.',
      },
      {
        title: 'Automatic Stacked Positioning',
        body: 'Each new link annotation automatically staggers vertically on its assigned page so multiple added links never overlap on top of each other.',
      },
      {
        title: 'Page Preview Reference',
        body: 'Check page layouts directly beneath the link manager using the top Page Bar to verify you are attaching links to the right page numbers.',
      },
      {
        title: 'Standard PDF URI Annotations',
        body: 'Links are created as standard clickable PDF annotations recognized by Chrome, Safari, Edge, Preview, and Adobe Acrobat.',
      },
      {
        title: 'Zero-Upload Privacy',
        body: 'Add internal portal links, booking URLs, and documentation references locally without uploading your PDF.',
      },
    ],
    aToZGuide: [
      { area: 'Input & Dropzone', details: 'Single-PDF dropzone supporting click, drag-and-drop, and paste (.pdf).' },
      { area: 'Add Link Annotation Button', details: 'Appends a new hyperlink row initialized to the active page and `https://example.com`.' },
      { area: 'Row Controls', details: 'URL text input, target Page numeric input (1 to N), and Remove button.' },
      { area: 'Page Bar Preview', details: 'Browse pages directly underneath to verify page numbers.' },
      { area: 'Output Standard', details: 'Embeds clickable external URI annotations via pdf-lib.' },
    ],
    features: [
      { title: 'Real Clickable PDF Links', body: 'Creates standard external URL annotations supported across all major PDF viewers.' },
      { title: 'Multi-Link Manager', body: 'Add, edit, assign target pages, or remove unlimited link entries cleanly.' },
      { title: 'Non-Overlapping Placement', body: 'Automatically staggers stacked link boxes down the target page.' },
      { title: '100% Client-Side', body: 'Updates PDF annotations locally with zero server uploads.' },
    ],
    specs: [
      { label: 'Input Format', value: 'Single PDF (.pdf)' },
      { label: 'Output Format', value: 'PDF with clickable URI links (.pdf)' },
      { label: 'Controls', value: 'URL · Target Page · Add / Remove' },
      { label: 'Processing', value: '100% client-side (pdf-lib)' },
    ],
    useCases: [
      'Linking portfolios, resumes, or brochures to live websites and booking pages',
      'Attaching reference documentation URLs onto technical PDFs',
      'Adding payment or support links to invoices and welcome packets',
      'Embedding clickable resource links inside distributed study guides',
    ],
    faqs: [
      { q: 'Will added links open when clicked in Adobe Acrobat or Chrome?', a: 'Yes. Standard URI link annotations open cleanly across desktop and mobile PDF viewers.' },
      { q: 'Should I include https:// in my URL?', a: 'Yes. Always use full URLs starting with `https://` for reliable click handling across all readers.' },
      { q: 'Can I attach multiple links to different pages?', a: 'Yes. Click "Add Link Annotation" for each link and set its target Page number.' },
      { q: 'Are my files uploaded?', a: 'Never. Everything stays strictly inside your browser.' },
    ],
  },

  'pdf-bookmarks': {
    steps: [
      {
        title: 'Load your PDF document',
        body: 'Drop, select, or paste a multi-page PDF to build a clickable outline/table of contents.',
      },
      {
        title: 'Add bookmark entries',
        body: 'Click "Add Bookmark Entry" in the settings panel, give each entry a clear Title (e.g. Chapter 1, Appendix), and assign its target Page number.',
      },
      {
        title: 'Save bookmarked PDF',
        body: 'Click Save PDF to embed the clickable navigation outline natively via pdf-lib.',
      },
    ],
    deepGuide: [
      {
        title: 'What PDF Bookmarks Does',
        body: 'PDF Bookmarks builds a genuine clickable PDF Outline (side-panel Table of Contents) inside any PDF document so readers can jump immediately to chapters, sections, or exhibits in Acrobat, Chrome, Preview, and mobile viewers.',
      },
      {
        title: 'Simple Outline Entry Editor',
        body: 'Click "Add Bookmark Entry" to append rows with a readable Title field, a Page number input (bounded 1 to total pages), and a Remove button.',
      },
      {
        title: 'Live Page Preview Verification',
        body: 'Use the top Page Bar and rendered preview right underneath to check exact page numbers for every chapter or heading before saving.',
      },
      {
        title: 'Lossless Structure Update',
        body: 'Outline dictionaries are written directly into the PDF catalog via `applyPdfBookmarks` without altering page pixels, fonts, or file size.',
      },
      {
        title: 'Bonus Tip for Merging',
        body: 'If you are combining multiple PDFs into one file, PDF Merger can also auto-create one bookmark per source file automatically.',
      },
      {
        title: '100% Private Local Execution',
        body: 'Long reports, theses, and legal binders are indexed completely inside browser RAM with zero uploads.',
      },
    ],
    aToZGuide: [
      { area: 'Input & Dropzone', details: 'Single-PDF dropzone supporting click, drag-and-drop, and paste (.pdf).' },
      { area: 'Add Bookmark Entry', details: 'Appends a new outline item (`Section N`) with Title input, Page input (1 to N), and Remove button.' },
      { area: 'Page Bar Preview', details: 'Jump across pages below to double-check exact target page numbers.' },
      { area: 'Output Standard', details: 'Writes standard clickable PDF Outline entries losslessly via pdf-lib.' },
    ],
    features: [
      { title: 'Real PDF Outline Panel', body: 'Creates clickable sidebar bookmarks inside Chrome, Preview, and Adobe Acrobat.' },
      { title: 'Clean Entry Manager', body: 'Add, rename, re-target, or remove unlimited outline entries effortlessly.' },
      { title: 'Lossless Save', body: 'Adds navigation metadata without rasterizing text or altering page size.' },
      { title: 'Zero Server Uploads', body: 'Runs 100% locally in browser memory.' },
    ],
    specs: [
      { label: 'Input Format', value: 'Single PDF (.pdf)' },
      { label: 'Output Format', value: 'Bookmarked PDF (.pdf)' },
      { label: 'Controls', value: 'Title · Target Page · Add / Remove' },
      { label: 'Processing', value: '100% client-side (pdf-lib)' },
    ],
    useCases: [
      'Adding chapter navigation to e-books, manuals, and theses',
      'Indexing legal exhibit packets so reviewers can jump instantly',
      'Building clickable section links inside annual financial reports',
      'Improving usability on long multi-page scanned binders',
    ],
    faqs: [
      { q: 'Where do PDF bookmarks appear when readers open the file?', a: 'They appear in the PDF reader’s left sidebar Outline / Bookmarks / Table of Contents pane.' },
      { q: 'Does adding bookmarks change page layouts or quality?', a: 'No. It updates only the PDF outline dictionary losslessly via pdf-lib.' },
      { q: 'Can I create bookmarks in any order?', a: 'Yes. Add entries pointing to whichever pages matter most and edit their titles anytime before clicking Save PDF.' },
      { q: 'Are my documents uploaded?', a: 'Never. Everything stays strictly inside your browser tab.' },
    ],
  },

  'pdf-attachments': {
    steps: [
      {
        title: 'Load your host PDF document',
        body: 'Drop, select, or paste the primary PDF file that will hold your embedded attachments.',
      },
      {
        title: 'Drop files to embed',
        body: 'Use the nested "Drop files to embed inside this PDF" zone to attach spreadsheets, images, text files, ZIPs, or extra documents (`*/*`).',
      },
      {
        title: 'Verify queue & save PDF',
        body: 'Check each attached filename and byte size (remove any mistake with the Trash icon), then click Save PDF to embed all attachments natively.',
      },
    ],
    deepGuide: [
      {
        title: 'What PDF Attachments Does',
        body: 'PDF Attachments embeds any supporting files (Excel spreadsheets, CSV data, source images, TXT notes, ZIP archives, or companion PDFs) directly inside a single host PDF package using standard pdf-lib embedded file streams.',
      },
      {
        title: 'Universal Multi-File Attachment Dropzone',
        body: 'Once your base PDF opens, a dedicated inner dropzone accepting `*/*` lets you drag or select multiple files of any type to package together.',
      },
      {
        title: 'Queue Review & Individual Removal',
        body: 'Every queued file lists its exact filename and formatted byte size with a one-click Trash icon so you can verify your package before saving.',
      },
      {
        title: 'Standard Reader Compatibility',
        body: 'Recipients can open the Attachments / Paperclip pane in Adobe Acrobat, Preview, or desktop PDF managers to extract the exact original embedded files.',
      },
      {
        title: 'Single-File Convenience',
        body: 'Instead of sending an email with five loose files, embedding keeps supporting data neatly bundled inside the primary report or invoice PDF.',
      },
      {
        title: '100% Local Packaging Privacy',
        body: 'All embedding happens inside browser memory via pdf-lib with zero uploads and zero size-gate subscriptions.',
      },
    ],
    aToZGuide: [
      { area: 'Host PDF Dropzone', details: 'Single-PDF dropzone supporting click, drag-and-drop, and paste (.pdf).' },
      { area: 'Attachment Dropzone', details: 'Nested multi-file dropzone accepting any file type (`*/*`) to embed inside the host PDF.' },
      { area: 'Attached File Queue', details: 'Displays filename, formatted byte size, and individual Trash remove button.' },
      { area: 'Embedding Pipeline', details: 'Uses native pdf-lib `attach` to store unmodified binary files inside the PDF catalog.' },
      { area: 'Output Action', details: 'Save PDF downloads the single bundled PDF containing all embedded attachments.' },
    ],
    features: [
      { title: 'Embed Any File Type', body: 'Bundle spreadsheets, CSVs, images, ZIPs, or notes cleanly inside one PDF.' },
      { title: 'Unmodified Binary Streams', body: 'Attached files retain their exact original bytes and filenames.' },
      { title: 'Simple Multi-File Queue', body: 'Drop multiple files, review sizes, or remove entries before saving.' },
      { title: '100% Client-Side', body: 'Package confidential project deliverables locally with zero uploads.' },
    ],
    specs: [
      { label: 'Host Input', value: 'Single PDF (.pdf)' },
      { label: 'Attachment Types', value: 'Any file type (`*/*`), multiple allowed' },
      { label: 'Output Format', value: 'PDF package with embedded files (.pdf)' },
      { label: 'Processing', value: '100% client-side (pdf-lib)' },
    ],
    useCases: [
      'Bundling raw Excel/CSV data inside a published executive summary PDF',
      'Attaching original high-res source logos or fonts inside a brand guideline PDF',
      'Keeping receipt ZIP archives attached inside a single monthly expense PDF',
      'Delivering signed PDFs alongside unmodified companion documents',
    ],
    faqs: [
      { q: 'Can recipients extract the original attached files?', a: 'Yes. Opening the PDF in Adobe Acrobat or another attachment-capable reader reveals all embedded files in the Attachments paperclip panel.' },
      { q: 'Are there restrictions on which file types I can attach?', a: 'No — the inner dropzone accepts any file type (`*/*`) including spreadsheets, images, text files, and archives.' },
      { q: 'Does embedding modify my original PDF pages?', a: 'No. Host pages remain visually identical and lossless.' },
      { q: 'Are attached files uploaded anywhere?', a: 'Never. Everything stays strictly inside your browser tab memory.' },
    ],
  },
};
