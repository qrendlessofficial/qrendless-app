import type { PdfToolRichContent } from './types';

/**
 * Complete, codebase-verified content for all 13 Security (5), View & Inspect (5),
 * and Create & Optimize (3) PDF tools.
 * Matches components/pdf/SecurityViewPdfTools.tsx and components/pdf/ConvertPdfTools.tsx.
 */
export const SECURITY_VIEW_CREATE_CONTENT: Record<string, PdfToolRichContent> = {
  // ── SECURITY (5) ───────────────────────────────────────────────────────────
  'pdf-protect': {
    steps: [
      {
        title: 'Load the PDF you want to lock',
        body: 'Click, drag, or paste any unencrypted PDF to inspect its page count, size, and page-1 preview.',
      },
      {
        title: 'Set & confirm your password',
        body: 'Type a matching open password with the show/hide eye toggle and non-blocking Weak/Medium/Strong meter. Expand Advanced permissions if you want an owner password or custom flags.',
      },
      {
        title: 'Verify & download protected PDF',
        body: 'Click Protect PDF. Your browser verifies the encrypted file actually requires a password before downloading — open it once to confirm.',
      },
    ],
    deepGuide: [
      {
        title: 'What PDF Protect Does',
        body: 'PDF Protect encrypts your document with a real user open password and configurable permission flags directly inside your browser. Viewers such as Chrome, Safari, Edge, Preview, and Adobe Acrobat prompt for the password before displaying any page.',
      },
      {
        title: 'Password Confirmation & Strength Hint',
        body: 'To prevent accidental typos and permanent lockouts, the Protect PDF button stays disabled until Open password and Confirm password match. A show/hide eye toggle and non-blocking Weak/Medium/Strong meter help you verify what you typed.',
      },
      {
        title: 'Default Policy & Advanced Permissions',
        body: 'By default, anyone with the password can open, read, and print, while editing and copying are locked. Open "Advanced permissions (optional)" to specify a separate Owner password and toggle Allow printing, Allow text copy, and Allow editing individually.',
      },
      {
        title: 'Automatic Pre-Download Lock Check',
        body: 'Right after generating the encrypted PDF (at 1.8× render scale, JPEG Q88%), the studio attempts to reopen the output bytes without a password via PDF.js to verify that the password prompt truly engages.',
      },
      {
        title: 'Zero-Upload Password Security',
        body: 'Your password and document never leave your device memory. There is no server log, no account, and no cloud recovery — forgotten passwords cannot be recovered.',
      },
      {
        title: 'Recommended Security Order',
        body: 'For sensitive documents, follow this order: permanently black out secrets with PDF Redact, strip metadata with PDF Sanitize, then lock with PDF Protect. To remove a known password later, use PDF Unlock.',
      },
    ],
    aToZGuide: [
      { area: 'Input & Dropzone', details: 'Single-PDF dropzone supporting click, drag-and-drop, and paste (.pdf).' },
      { area: 'Top Identity Bar', details: 'Shows filename, page count, size, Close button, and Protect PDF button (disabled until passwords match).' },
      { area: 'Open & Confirm Password', details: 'Required matching password inputs with mismatch warning and Show/Hide eye toggle.' },
      { area: 'Strength Meter', details: 'Color-coded non-blocking Weak (33%), Medium (66%), or Strong (100%) indicator.' },
      { area: 'Advanced Permissions Drawer', details: 'Optional Owner password input + checkboxes: Allow printing, Allow text copy, Allow editing.' },
      { area: 'Self-Verification Step', details: 'Checks encrypted bytes locally with PDF.js before download to confirm lock is active.' },
      { area: 'Output & Cross-Links', details: 'Saves `<original-name>-protected.pdf`; links directly to Redact, Sanitize, and Unlock.' },
    ],
    features: [
      { title: 'Real Password Encryption', body: 'Standard PDF open password protection recognized by all major browsers and Acrobat.' },
      { title: 'Local Lock Verification', body: 'Tests the output file right before download to confirm password prompting works.' },
      { title: 'Match Check & Eye Toggle', body: 'Prevents typo lockouts while keeping password strength feedback non-blocking.' },
      { title: 'Advanced Owner Flags', body: 'Optional owner password plus granular Print, Copy, and Edit toggles.' },
    ],
    specs: [
      { label: 'Input Format', value: 'Single PDF (.pdf)' },
      { label: 'Output Format', value: 'Password-protected PDF (.pdf)' },
      { label: 'Default Policy', value: 'Open/Read/Print allowed · Copy/Edit locked' },
      { label: 'Verification', value: 'Pre-download local lock check via PDF.js' },
      { label: 'Processing', value: '100% client-side (passwords never uploaded)' },
    ],
    useCases: [
      'Locking payroll slips, tax filings, and bank statements before emailing',
      'Protecting client proposals, quotes, or confidential legal agreements',
      'Restricting copying or editing on shared internal policy PDFs',
      'Adding an extra layer of privacy to files stored in shared cloud drives',
    ],
    faqs: [
      { q: 'Can you recover my password if I forget it?', a: 'No. Because encryption runs 100% locally inside your browser and passwords are never sent to any server, forgotten passwords cannot be recovered.' },
      { q: 'Why must I type the password twice?', a: 'Confirmation prevents a single typo from locking you out of your own exported PDF.' },
      { q: 'Does the protected PDF open in Chrome, Safari, and Adobe Acrobat?', a: 'Yes. Standard PDF encryption prompts for the password across all major browsers and PDF readers.' },
      { q: 'How do I remove the password later if I know it?', a: 'Open PDF Unlock, upload the locked file, and enter your password to save an unlocked copy.' },
    ],
    guide: {
      slug: 'password-protect-pdf-guide',
      title: 'Password-Protect a PDF — Lock It Before You Share',
      summary: 'Learn how PDF open passwords, owner permissions, and safe sharing work.',
    },
  },

  'pdf-unlock': {
    steps: [
      {
        title: 'Drop your password-protected PDF',
        body: 'Select or drop an encrypted PDF you own or have permission to access.',
      },
      {
        title: 'Enter the current password',
        body: 'Type the known opening password inside the right settings panel (bottom panel on mobile).',
      },
      {
        title: 'Unlock & save clean PDF',
        body: 'Click Unlock PDF to verify your password locally and download an unlocked copy without a password prompt.',
      },
    ],
    deepGuide: [
      {
        title: 'What PDF Unlock Does',
        body: 'PDF Unlock removes password prompts from authorized PDFs when you already know the current password. It does not crack or bypass unknown encryption — you must supply the valid password.',
      },
      {
        title: 'Clean Re-Export Pipeline',
        body: 'Using PDF.js to authenticate with your provided password, every page is decoded at 1.8× resolution (JPEG Q90%) and rebuilt into a fresh unencrypted pdf-lib document that opens freely in any viewer.',
      },
      {
        title: 'Helpful Error Handling',
        body: 'If a password is mistyped or encryption is unsupported, the studio displays a clear inline error prompt so you can correct the password and retry instantly.',
      },
      {
        title: 'Zero-Upload Password Privacy',
        body: 'Both your password and your decrypted document pages remain strictly inside local browser memory. Nothing is sent over the network.',
      },
      {
        title: 'Ideal Next Steps After Unlocking',
        body: 'Once unlocked, you can freely combine the PDF inside PDF Merger, rearrange pages in PDF Organizer, compress it, or add signatures in PDF Sign.',
      },
      {
        title: 'Authorized Use Only',
        body: 'Only unlock PDFs that you own or have explicit permission to modify and redistribute.',
      },
    ],
    aToZGuide: [
      { area: 'Input & Dropzone', details: 'Single-PDF dropzone accepting locked PDFs you own (.pdf).' },
      { area: 'Top Identity Bar', details: 'Shows filename, file size, Close button, and Unlock PDF CTA.' },
      { area: 'Password Input', details: 'Masked password field inside the settings panel.' },
      { area: 'Unlock Pipeline', details: 'Decrypts locally via PDF.js using supplied password and rebuilds at 1.8× scale, JPEG Q90%.' },
      { area: 'Error Feedback', details: 'Clear message if password is incorrect or encryption scheme is unsupported.' },
      { area: 'Output Filename', details: 'Saves `<original-name>-unlocked.pdf` with no password prompt.' },
    ],
    features: [
      { title: 'Authorized Password Removal', body: 'Permanently removes the open password when you enter the valid password once.' },
      { title: 'High-Clarity 1.8× Rebuild', body: 'Exports clean, bright pages at 90% JPEG quality with original page count.' },
      { title: '100% Local Decryption', body: 'Neither your password nor decrypted pages ever leave your browser tab.' },
      { title: 'Unlocks Editing Workflows', body: 'Prepares locked statements so they can be merged, rotated, or annotated.' },
    ],
    specs: [
      { label: 'Input Format', value: 'Password-protected PDF (.pdf)' },
      { label: 'Output Format', value: 'Unlocked PDF (.pdf)' },
      { label: 'Requirement', value: 'Must know current valid password' },
      { label: 'Rebuild Quality', value: '1.8× PDF.js scale · JPEG Q90%' },
      { label: 'Processing', value: '100% client-side in browser' },
    ],
    useCases: [
      'Removing repetitive password prompts from your own archived bank statements',
      'Preparing an authorized locked contract to merge into a larger packet',
      'Saving a personal unlocked copy for convenient offline mobile reading',
      'Updating or replacing a password using PDF Protect afterwards',
    ],
    faqs: [
      { q: 'Can this crack a PDF whose password I do not know?', a: 'No. PDF Unlock is strictly for authorized PDFs where you know and enter the valid current password.' },
      { q: 'Is my password uploaded to check if it matches?', a: 'Never. Password verification happens completely inside your browser tab via PDF.js.' },
      { q: 'Will the unlocked PDF ask for a password again?', a: 'No. The newly saved copy opens directly in any PDF viewer.' },
      { q: 'What happens if I type the wrong password?', a: 'An inline error appears asking you to double-check the password and retry — your original file is untouched.' },
    ],
  },

  'pdf-redact': {
    steps: [
      {
        title: 'Load your sensitive PDF',
        body: 'Drop, select, or paste your PDF document to render the interactive page stage.',
      },
      {
        title: 'Draw black redaction boxes',
        body: 'Click and drag directly across any sensitive text or area on the preview page. Navigate pages with the top Page Bar and delete any box from the settings list.',
      },
      {
        title: 'Flatten & download redacted PDF',
        body: 'Click Apply (N) to permanently burn opaque black rectangles onto flattened 2× pages so hidden text cannot be copied or selected.',
      },
    ],
    deepGuide: [
      {
        title: 'True Permanent Redaction',
        body: 'Simply placing a black rectangle over text in a standard editor leaves underlying words selectable and copyable. PDF Redact avoids that risk completely by flattening every page onto an opaque canvas at 2× resolution so covered data is physically destroyed.',
      },
      {
        title: 'Interactive Drag-to-Redact Stage',
        body: 'Use mouse or touch drag directly over the document image to draw redaction boxes of any size. A dashed live preview rectangle shows exact placement while dragging; finished boxes turn solid black with a subtle rose outline during editing.',
      },
      {
        title: 'Multi-Page Navigation & Box Manager',
        body: 'Step smoothly between pages using the top Page Bar (Previous/Next arrows plus Jump-to-Page input). Every placed box appears in the settings panel list showing its box number and page (`Box 1 · Page 2`) with a one-click Trash delete button.',
      },
      {
        title: 'Output Flattening Details',
        body: 'During export, PDF.js renders each page at 2× resolution, paints pure `#000000` opaque fills across every box matching that page, and embeds the flattened JPEG Q90% output at exact original page dimensions.',
      },
      {
        title: 'Zero-Upload Confidentiality',
        body: 'Unredacted IDs, SSNs, account numbers, and legal details never touch an external server — everything stays strictly in browser memory.',
      },
      {
        title: 'Complete Privacy Workflow',
        body: 'After redacting visible content, run PDF Sanitize to clear hidden author/title metadata, and optionally lock the final file with PDF Protect.',
      },
    ],
    aToZGuide: [
      { area: 'Input & Dropzone', details: 'Single-PDF dropzone supporting click, drag-and-drop, and paste (.pdf).' },
      { area: 'Top Identity & Page Bar', details: 'Shows filename, page count, total Redactions count, Jump-to-Page bar, and Apply (N) CTA.' },
      { area: 'Drag-to-Draw Canvas', details: 'Pointer/touch drag draws dashed preview boxes turning solid black on release (ignores tiny <1% drags).' },
      { area: 'Redaction List Panel', details: 'Lists every drawn box with page number and individual Trash remove button.' },
      { area: 'Permanent Flattening', details: 'Renders every page at 2× scale, fills opaque `#000000`, embeds JPEG Q90% so zero underlying text survives.' },
      { area: 'Output Filename', details: 'Saves `<original-name>-redacted.pdf`.' },
    ],
    features: [
      { title: 'True Flattened Redaction', body: 'Burns solid black boxes into 2× page images so hidden text can never be selected or copied.' },
      { title: 'Touch & Mouse Dragging', body: 'Draw precise rectangular boxes across sensitive lines on desktop, tablet, or phone.' },
      { title: 'Multi-Page Box Tracker', body: 'Review and remove any drawn box per page directly from the settings panel.' },
      { title: '100% Local Processing', body: 'Unredacted source documents never leave your device.' },
    ],
    specs: [
      { label: 'Input Format', value: 'Single PDF (.pdf)' },
      { label: 'Output Format', value: 'Permanently redacted PDF (.pdf)' },
      { label: 'Method', value: 'Opaque #000000 burn-in + 2× raster flatten' },
      { label: 'Quality', value: '2× PDF.js scale · JPEG Q90%' },
      { label: 'Processing', value: '100% client-side in browser' },
    ],
    useCases: [
      'Blacking out bank account numbers or routing info before sharing proof of payment',
      'Hiding Social Security numbers, addresses, or phone numbers on ID scans',
      'Redacting confidential names or pricing clauses in legal discovery PDFs',
      'Preparing sanitized case-study screenshots from real client documents',
    ],
    faqs: [
      { q: 'Can someone copy-paste text from underneath my black boxes?', a: 'No. PDF Redact permanently flattens pages into images with opaque `#000000` pixels replacing the redacted areas, so no text remains underneath.' },
      { q: 'Can I redact across multiple pages before downloading?', a: 'Yes. Switch pages with the top Page Bar, draw boxes wherever needed, and click Apply once to export all pages.' },
      { q: 'How do I remove a box I drew by mistake?', a: 'Find it in the settings panel list (e.g. Box 2 · Page 1) and click its Trash icon.' },
      { q: 'Should I also strip metadata?', a: 'Yes — running PDF Sanitize afterwards ensures author, title, and hidden annotations are cleared too.' },
    ],
  },

  'pdf-sanitize': {
    steps: [
      {
        title: 'Load your PDF document',
        body: 'Drop, select, or paste your PDF file to preview page 1 inside the studio viewport.',
      },
      {
        title: 'Choose cleaning depth',
        body: 'Leave Deep Clean unchecked for a fast lightweight metadata strip, or enable Deep Clean to flatten pages and wipe scripts, forms, links, and hidden layers.',
      },
      {
        title: 'Sanitize & download',
        body: 'Click Sanitize PDF to export a freshly cleaned `<original-name>-sanitized.pdf` locally.',
      },
    ],
    deepGuide: [
      {
        title: 'What PDF Sanitize Does',
        body: 'PDF Sanitize clears hidden identifying metadata and optionally removes interactive elements from a PDF before you publish or share it externally.',
      },
      {
        title: 'Lightweight Metadata Strip (Default)',
        body: 'With Deep Clean unchecked, pdf-lib clears Title, Author, Subject, Keywords, Creator, and Producer fields losslessly while keeping all text selectable and vector graphics untouched.',
      },
      {
        title: 'Deep Clean Flattened Rebuild',
        body: 'Checking "Deep Clean: flatten pages to remove scripts, forms, links, and hidden layers" rebuilds every page visually at 1.7× scale (JPEG Q88%), stripping embedded JavaScript, form fields, annotations, and invisible layers.',
      },
      {
        title: 'Mode Status Readout',
        body: 'Directly below the page 1 preview, a status label confirms whether you are running Lightweight metadata strip or Deep flattened rebuild before you export.',
      },
      {
        title: 'Zero-Upload Privacy',
        body: 'Document scrubbing happens inside browser RAM with zero server uploads or logging.',
      },
      {
        title: 'When to Use Metadata Editor Instead',
        body: 'If you want to inspect or replace Title/Author/Keywords with new custom values rather than wiping everything blank, switch to PDF Metadata.',
      },
    ],
    aToZGuide: [
      { area: 'Input & Dropzone', details: 'Single-PDF dropzone supporting click, drag-and-drop, and paste (.pdf).' },
      { area: 'Top Identity Bar', details: 'Shows filename, page count, size, Close button, and Sanitize PDF CTA.' },
      { area: 'Deep Clean Checkbox', details: 'Off = lossless metadata strip; On = flattened 1.7× JPEG Q88% rebuild clearing scripts, forms, links & layers.' },
      { area: 'Fields Cleared (Default)', details: 'Title, Author, Subject, Keywords, Creator, and Producer.' },
      { area: 'Preview & Output', details: 'Shows Page 1 preview + active mode label; saves `<original-name>-sanitized.pdf`.' },
    ],
    features: [
      { title: 'Two Cleaning Modes', body: 'Pick fast lossless metadata clearing or deep flattened rebuilding for maximum safety.' },
      { title: 'Wipes All 6 Core Fields', body: 'Clears Title, Author, Subject, Keywords, Creator, and Producer cleanly.' },
      { title: 'Deep Script & Layer Removal', body: 'Optional flatten rebuild removes interactive scripts, forms, links, and hidden layers.' },
      { title: '100% Client-Side', body: 'Private files never leave your device memory.' },
    ],
    specs: [
      { label: 'Input Format', value: 'Single PDF (.pdf)' },
      { label: 'Output Format', value: 'Sanitized PDF (.pdf)' },
      { label: 'Modes', value: 'Metadata Strip (lossless) · Deep Clean (1.7× flatten)' },
      { label: 'Processing', value: '100% client-side in browser' },
    ],
    useCases: [
      'Scrubbing employee names and software versions before publishing public PDFs',
      'Removing hidden scripts, form data, or comment layers from untrusted files',
      'Cleaning metadata on redacted legal or press documents before release',
      'Stripping Creator/Producer traces from final client deliverables',
    ],
    faqs: [
      { q: 'Does default mode keep text selectable?', a: 'Yes. With Deep Clean unchecked, only metadata fields are wiped while vectors and text stay lossless.' },
      { q: 'What does Deep Clean remove?', a: 'It flattens every page visually so embedded scripts, AcroForms, clickable links, and hidden layers cannot survive.' },
      { q: 'Does sanitization remove visible black-out text?', a: 'No — to cover and destroy visible sensitive text, run PDF Redact first, then PDF Sanitize.' },
      { q: 'Is there any watermark?', a: 'Never.' },
    ],
  },

  'pdf-metadata': {
    steps: [
      {
        title: 'Load your PDF document',
        body: 'Drop, select, or paste your PDF file to read its existing Title, Author, Subject, Keywords, Creator, and Producer properties.',
      },
      {
        title: 'Edit or clear any field',
        body: 'Update fields directly in the two-column form inside the main stage. Enter comma-separated values for Keywords, or leave any field blank to clear it.',
      },
      {
        title: 'Save updated metadata',
        body: 'Click Save Metadata to write the new properties losslessly (updating the modification date) and download `<original-name>-metadata.pdf`.',
      },
    ],
    deepGuide: [
      {
        title: 'What PDF Metadata Does',
        body: 'PDF Metadata lets you inspect and edit all six standard PDF Document Information properties directly inside your browser using pdf-lib without touching a single pixel of page content.',
      },
      {
        title: 'All Six Standard Properties',
        body: 'The workspace reads and populates Title, Author, Subject, Keywords (comma-separated list), Creator, and Producer directly from the loaded file.',
      },
      {
        title: 'Clean Clearing & Date Refresh',
        body: 'Leaving any input blank clears that property cleanly. Saving automatically stamps the current timestamp as the PDF ModificationDate.',
      },
      {
        title: 'Lossless Structural Update',
        body: 'Editing metadata does not rasterize or alter page layouts, fonts, embedded links, or bookmarks — file size and print quality stay virtually identical.',
      },
      {
        title: 'Private Browser Execution',
        body: 'Inspecting internal author names and editing document info runs strictly in local RAM with zero uploads.',
      },
      {
        title: 'SEO & Archiving Benefit',
        body: 'Setting clean Titles, Authors, and Keywords helps desktop search tools, browsers, and document management systems display readable titles instead of raw filenames.',
      },
    ],
    aToZGuide: [
      { area: 'Input & Dropzone', details: 'Single-PDF dropzone supporting click, drag-and-drop, and paste (.pdf).' },
      { area: 'Top Identity Bar', details: 'Shows filename, page count, file size, Close button, and Save Metadata CTA.' },
      { area: '6-Field Editor Grid', details: 'Inputs for Title, Author, Subject, Keywords (comma-separated), Creator, and Producer.' },
      { area: 'Auto-Populated Values', details: 'Reads current values directly from the loaded PDF on upload.' },
      { area: 'Modification Date', details: 'Automatically updated to the current save timestamp.' },
      { area: 'Output Quality', details: 'Lossless pdf-lib save; downloads `<original-name>-metadata.pdf`.' },
    ],
    features: [
      { title: 'Inspect & Edit 6 Fields', body: 'View and modify Title, Author, Subject, Keywords, Creator, and Producer.' },
      { title: 'Comma-Separated Keywords', body: 'Cleanly parses and writes standard PDF keyword arrays.' },
      { title: 'Lossless Save', body: 'Updates properties without altering page quality, fonts, or links.' },
      { title: 'Zero Server Uploads', body: 'Inspect and rewrite private document properties offline-safe.' },
    ],
    specs: [
      { label: 'Input Format', value: 'Single PDF (.pdf)' },
      { label: 'Output Format', value: 'Updated PDF (.pdf)' },
      { label: 'Editable Fields', value: 'Title · Author · Subject · Keywords · Creator · Producer' },
      { label: 'Quality Mode', value: 'Lossless metadata update (pdf-lib)' },
      { label: 'Processing', value: '100% client-side in browser' },
    ],
    useCases: [
      'Giving browser tabs a clean readable PDF Title before hosting online',
      'Updating author or department attribution on published reports',
      'Tagging archived PDFs with searchable comma-separated Keywords',
      'Clearing outdated Creator or Producer tags before client delivery',
    ],
    faqs: [
      { q: 'Does editing metadata affect page visuals or size?', a: 'No. Only the PDF Info dictionary changes; all pages, fonts, and vectors remain lossless.' },
      { q: 'How should I enter multiple keywords?', a: 'Separate keywords with commas (for example: `invoice, 2026, finance`).' },
      { q: 'How do I remove a property completely?', a: 'Delete the text inside that field so it is empty, then click Save Metadata.' },
      { q: 'Is the modification date updated automatically?', a: 'Yes. Saving writes the current date and time into the PDF modification date field.' },
    ],
  },

  // ── VIEW & INSPECT (5) ─────────────────────────────────────────────────────
  'pdf-viewer': {
    steps: [
      {
        title: 'Open any PDF file',
        body: 'Drop, select, or paste your PDF document to render page 1 crisply inside the viewer stage.',
      },
      {
        title: 'Navigate, zoom & search',
        body: 'Use the top Page Bar (arrows or Jump-to-Page input), zoom controls (60%–250% plus 75/100/125/150% presets), and Search inside PDF to highlight matching pages.',
      },
      {
        title: 'Jump directly to matches',
        body: 'Click any returned `P.N` badge below the search box to jump straight to that matching page.',
      },
    ],
    deepGuide: [
      {
        title: 'What PDF Viewer Does',
        body: 'PDF Viewer is a fast, distraction-free browser viewer powered by a local bundled PDF.js worker. It renders crisp page images with full-text search indexing without uploading files or cluttering your screen.',
      },
      {
        title: 'Page Navigation & Progress Bar',
        body: 'The dedicated top Page Bar provides Previous/Next buttons, a direct Jump-to-Page numeric input, total page readout, and a sleek visual reading progress bar showing how far through the document you are.',
      },
      {
        title: 'Smooth Zoom Controls',
        body: 'Adjust zoom dynamically with Zoom Out (−15%), Zoom In (+15%) between 60% and 250%, or tap instant preset chips for 75%, 100%, 125%, and 150%.',
      },
      {
        title: 'Full-Text Search Across All Pages',
        body: 'Upon upload, PDF Viewer extracts text from every page in memory so searching via "Find text..." (press Enter or click the Search icon) returns clickable `P.N` page badges immediately and auto-jumps to the first match.',
      },
      {
        title: 'Offline-Ready Local Privacy',
        body: 'View confidential contracts, statements, and internal manuals locally in browser memory — closing the tab clears everything.',
      },
      {
        title: 'Prefer Book-Style Reading?',
        body: 'For Light, Sepia, or Dark inverted reading themes and optional two-page side-by-side spreads, switch to PDF Reader.',
      },
    ],
    aToZGuide: [
      { area: 'Input & Dropzone', details: 'Single-PDF dropzone supporting click, drag-and-drop, and paste (.pdf).' },
      { area: 'Top Page Bar', details: 'Previous/Next buttons, editable Jump-to-Page input, progress bar, and live Zoom % indicator.' },
      { area: 'Zoom Controls', details: '−15% / +15% buttons (60%–250% range) plus quick chips: 75%, 100%, 125%, 150%.' },
      { area: 'Search Inside PDF', details: 'Case-insensitive text search across all extracted pages; renders clickable `P.N` result badges.' },
      { area: 'Viewport Stage', details: 'Scrollable high-contrast document mat with sharp PDF.js PNG rendering.' },
    ],
    features: [
      { title: 'Instant Full-Text Search', body: 'Find keywords across every page and jump straight to clickable `P.N` matches.' },
      { title: 'Flexible Zoom (60%–250%)', body: 'Step smoothly or jump straight to 75%, 100%, 125%, or 150% views.' },
      { title: 'Jump-to-Page & Progress', body: 'Type any page number directly in the top toolbar and track reading progress.' },
      { title: '100% Local Viewing', body: 'Bundled PDF.js worker reads private documents without network uploads.' },
    ],
    specs: [
      { label: 'Input Format', value: 'Single PDF (.pdf)' },
      { label: 'Zoom Range', value: '60%–250% (presets: 75/100/125/150%)' },
      { label: 'Search', value: 'Full-text multi-page search with jump chips' },
      { label: 'Processing', value: '100% client-side (local PDF.js worker)' },
    ],
    useCases: [
      'Inspecting confidential PDFs quickly without saving them to cloud viewers',
      'Searching long manuals, contracts, or invoices for specific terms',
      'Zooming into fine-print diagrams, schematics, or small tabular numbers',
      'Reviewing downloaded PDFs cleanly on mobile or desktop browsers',
    ],
    faqs: [
      { q: 'How do I jump straight to page 14?', a: 'Click the page number box inside the top toolbar, type `14`, and press Enter.' },
      { q: 'Does search work on scanned image PDFs?', a: 'Search works on PDFs containing embedded text layers. For scanned paper PDFs, run PDF OCR first.' },
      { q: 'Can I zoom above 150%?', a: 'Yes. Tap the Zoom In button repeatedly to scale up to 250%.' },
      { q: 'Are viewed files stored anywhere?', a: 'Never. Everything stays strictly inside your browser tab memory.' },
    ],
  },

  'pdf-reader': {
    steps: [
      {
        title: 'Load your PDF book or report',
        body: 'Drop, select, or paste your PDF document to enter the distraction-free reading stage.',
      },
      {
        title: 'Pick theme, zoom & spread',
        body: 'Switch between Light, Sepia, and Dark inverted reading themes, adjust zoom (60%–250%), and toggle Single-Page or Two-Page Book Spread.',
      },
      {
        title: 'Read comfortably page-by-page',
        body: 'Step through single pages or facing spreads using the top Page Bar while tracking progress visually.',
      },
    ],
    deepGuide: [
      {
        title: 'What PDF Reader Does',
        body: 'PDF Reader transforms dense technical papers, e-books, and long reports into a comfortable, eye-friendly reading experience with custom themes and book spreads right in your browser.',
      },
      {
        title: 'Light, Sepia & Dark Themes',
        body: 'Light offers a crisp neutral slate backdrop. Sepia warms both the stage mat and page tint (`sepia-[0.25]`) to soften eye strain. Dark switches to a dark mat and truly inverts PDF page pixels via PDF.js so white pages turn dark for night reading.',
      },
      {
        title: 'Single-Page & Two-Page Book Spread',
        body: 'Toggle "Two-Page Book Spread" in the settings panel to view facing pages side-by-side on medium/desktop screens. The top Page Bar automatically steps by 2 pages and displays `1–2 of N`.',
      },
      {
        title: 'Zoom Presets & Reading Progress',
        body: 'Jump to 75%, 100%, 125%, or 150%, or fine-tune between 60% and 250% while monitoring your reading progress bar at the top.',
      },
      {
        title: 'Zero-Upload Privacy',
        body: 'Read unpublished manuscripts, personal e-books, and confidential briefs completely locally inside browser RAM.',
      },
      {
        title: 'Need Keyword Search?',
        body: 'To search text across pages and jump directly to hits, open PDF Viewer from the Quick-switch tool links.',
      },
    ],
    aToZGuide: [
      { area: 'Input & Dropzone', details: 'Single-PDF dropzone supporting click, drag-and-drop, and paste (.pdf).' },
      { area: 'Top Page Bar', details: 'Advances by 1 (single) or 2 (spread), shows `X–Y of N` label, Jump-to-Page, and progress bar.' },
      { area: 'Reading Themes', details: 'Three buttons: Light, Sepia (warm mat + gentle sepia tint), and Dark (true page invert).' },
      { area: 'Spread Mode Toggle', details: 'Switches between Single-Page View and Two-Page Book Spread (side-by-side on md+).' },
      { area: 'Zoom Controls', details: '−15% / +15% buttons (60%–250%) plus 75%, 100%, 125%, 150% quick buttons.' },
    ],
    features: [
      { title: 'True Dark Invert Mode', body: 'Inverts white page backgrounds cleanly for comfortable nighttime reading.' },
      { title: 'Warm Sepia Filter', body: 'Reduces harsh screen glare during extended long-form reading sessions.' },
      { title: 'Two-Page Book Spread', body: 'View facing pages side-by-side on tablets and desktops with 2-page stepping.' },
      { title: 'Progress Tracking', body: 'Top bar shows exact current page/spread plus completion bar.' },
    ],
    specs: [
      { label: 'Input Format', value: 'Single PDF (.pdf)' },
      { label: 'Reading Themes', value: 'Light · Sepia · Dark (true page invert)' },
      { label: 'Layouts', value: 'Single-Page · Two-Page Book Spread' },
      { label: 'Zoom Range', value: '60%–250% (presets: 75/100/125/150%)' },
      { label: 'Processing', value: '100% client-side (local PDF.js worker)' },
    ],
    useCases: [
      'Reading long PDF e-books comfortably at night in Dark inverted mode',
      'Studying facing textbook pages or magazines in Two-Page Book Spread',
      'Proofreading lengthy reports in softer warm Sepia lighting',
      'Browsing private documents cleanly without pop-ups or accounts',
    ],
    faqs: [
      { q: 'Does Dark theme actually make white PDF pages dark?', a: 'Yes. PDF Reader passes an invert option directly to the PDF.js renderer so white backgrounds invert cleanly for night reading.' },
      { q: 'How does Two-Page Spread behave on mobile phones?', a: 'On narrow phone screens it gracefully keeps a crisp single readable page so text never becomes tiny; side-by-side spreads display automatically on md+ screens.' },
      { q: 'Can I jump to a specific chapter page?', a: 'Yes. Enter the page number inside the top Page Bar input and press Enter.' },
      { q: 'Are my e-books uploaded anywhere?', a: 'Never. Everything stays inside browser memory.' },
    ],
  },

  'pdf-compare': {
    steps: [
      {
        title: 'Upload Original PDF (A)',
        body: 'Drop or select the earlier baseline document in the left slot (Original PDF A) to inspect its page-1 preview.',
      },
      {
        title: 'Upload Revised PDF (B)',
        body: 'Drop or select the updated document in the right slot (Revised PDF B) to preview both files side-by-side.',
      },
      {
        title: 'Compare line-by-line diffs',
        body: 'Click Compare Both PDFs to highlight added text in green, removed text in red strikethrough, and view exact segment counts.',
      },
    ],
    deepGuide: [
      {
        title: 'What PDF Compare Does',
        body: 'PDF Compare inspects two versions of a document side-by-side — showing page-1 thumbnails for quick visual confirmation and computing an exact line-by-line text diff inside your browser.',
      },
      {
        title: 'Dual Upload Slots & Clear Controls',
        body: 'Original PDF (A) and Revised PDF (B) each feature dedicated dropzones, filename/page-count indicators, independent Clear buttons, and page-1 thumbnail previews.',
      },
      {
        title: 'Color-Coded Diff Report',
        body: 'Using the `diff` library, added lines render with crisp green highlighting and removed lines appear with red highlighting and strikethrough inside a scrollable monospace diff viewer, tagged by `[Page N]` headers.',
      },
      {
        title: 'Added & Removed Counters',
        body: 'Live counts for Added segments and Removed segments display in the top identity bar, the settings panel summary table, and right above the diff pane.',
      },
      {
        title: 'Private Contract Review',
        body: 'Compare NDAs, leases, pricing sheets, and legal redlines strictly inside local browser memory with zero third-party server uploads.',
      },
      {
        title: 'Scanned PDF Tip',
        body: 'Text diffs require embedded text layers. If either PDF is a flat scan, run PDF OCR first to inspect its text.',
      },
    ],
    aToZGuide: [
      { area: 'Dual Dropzones', details: 'Side-by-side slots for Original PDF (A) and Revised PDF (B) with independent Clear buttons.' },
      { area: 'Visual Thumbnails', details: 'Displays page-1 preview for both uploaded documents side-by-side.' },
      { area: 'Compare Both PDFs Button', details: 'Enabled once both PDFs are loaded (available in top bar and mobile full-width button).' },
      { area: 'Diff Engine', details: 'Uses `diffLines` over page-tagged extracted text from PDF.js.' },
      { area: 'Highlights & Counters', details: 'Green = Added segments; Red strikethrough = Removed segments; counts displayed in header, rail, and above diff.' },
      { area: 'Scrollable Report', details: 'Monospace diff output container with contained overscroll.' },
    ],
    features: [
      { title: 'Side-by-Side Visual Slots', body: 'Preview both Original (A) and Revised (B) thumbnails before comparing.' },
      { title: 'Exact Line-by-Line Diff', body: 'Clearly marks added clauses in green and deleted wording in red strikethrough.' },
      { title: 'Segment Summary Counts', body: 'Instantly see how many segments were added or removed.' },
      { title: '100% Private Comparison', body: 'Review sensitive contract revisions completely offline-safe in browser RAM.' },
    ],
    specs: [
      { label: 'Input Format', value: '2 PDF files (Original A + Revised B)' },
      { label: 'Output Format', value: 'Visual preview + color-coded diff report' },
      { label: 'Diff Engine', value: 'PDF.js text extraction + `diffLines`' },
      { label: 'Processing', value: '100% client-side in browser' },
    ],
    useCases: [
      'Spotting subtle clause edits between draft and final legal contracts',
      'Checking what changed between v1 and v2 of a vendor quote or invoice',
      'Proofreading revised academic papers or policy handbooks',
      'Verifying compliance edits in regulated documentation before sign-off',
    ],
    faqs: [
      { q: 'Does it compare visual pixels or text?', a: 'It shows page-1 thumbnails side-by-side for visual confirmation and runs an exact line-by-line text comparison across every page.' },
      { q: 'How are changes displayed?', a: 'Added text is highlighted in green, while removed text is highlighted in red with strikethrough.' },
      { q: 'Can I swap out just one PDF and re-compare?', a: 'Yes. Click Clear on either Original (A) or Revised (B), drop a replacement, and click Compare Both PDFs again.' },
      { q: 'Are my contracts uploaded anywhere?', a: 'Never. Both PDFs stay strictly inside your browser tab memory.' },
    ],
  },

  'pdf-word-count': {
    steps: [
      {
        title: 'Drop your PDF file',
        body: 'Upload or paste any text-based PDF to analyze all pages instantaneously.',
      },
      {
        title: 'Review document totals',
        body: 'Check Total words, Characters, Sentences, and estimated Reading time (~225 wpm) inside the settings panel.',
      },
      {
        title: 'Inspect per-page breakdown',
        body: 'Scroll the clean tabular breakdown table showing exact word and character counts for every single page.',
      },
    ],
    deepGuide: [
      {
        title: 'What PDF Word Count Does',
        body: 'PDF Word Count extracts every page’s text locally via PDF.js and computes exact document totals plus a clean per-page breakdown table right upon upload — no extra click required.',
      },
      {
        title: 'Four Core Metrics',
        body: 'The settings panel summarizes Total words, Characters, Sentences (estimated from sentence-ending punctuation), and Reading time calculated at a realistic 225 words per minute.',
      },
      {
        title: 'Per-Page Tabular Breakdown',
        body: 'A crisp responsive table displays each page number alongside right-aligned tabular word and character counts so you can spot dense chapters or empty pages immediately.',
      },
      {
        title: 'Instant Header Counter',
        body: 'Total words also appears right in the top studio identity bar alongside page count and file size.',
      },
      {
        title: 'Zero-Upload Privacy',
        body: 'Unpublished books, legal briefs, and academic theses are counted strictly in local RAM with zero tracking.',
      },
      {
        title: 'Scanned PDF Note',
        body: 'Image-only scans contain zero embedded text layer and will report 0 words. Use PDF OCR first if you need to count words inside a scanned PDF.',
      },
    ],
    aToZGuide: [
      { area: 'Input & Dropzone', details: 'Single-PDF dropzone supporting click, drag-and-drop, and paste (.pdf).' },
      { area: 'Top Identity Bar', details: 'Shows filename, page count, file size, live Words badge, and Close button.' },
      { area: 'Document Totals Rail', details: 'Tabular summary: Total words, Characters, Sentences, and Reading time (~225 wpm).' },
      { area: 'Per-Page Table', details: 'Columns: Page, Words, and Characters for every page in order with horizontal overflow safety.' },
      { area: 'Auto-Analysis', details: 'Runs automatically on file upload — zero extra button click needed.' },
    ],
    features: [
      { title: 'Instant Automatic Analysis', body: 'Counts words, characters, sentences, and reading time the moment a PDF opens.' },
      { title: 'Per-Page Breakdown Table', body: 'Review exact word density for every single page in tabular numeric alignment.' },
      { title: 'Realistic Reading Time', body: 'Calculated at 225 words per minute for planning talks or briefs.' },
      { title: '100% Local Processing', body: 'Never uploads unpublished manuscripts or private essays.' },
    ],
    specs: [
      { label: 'Input Format', value: 'Single text-based PDF (.pdf)' },
      { label: 'Metrics', value: 'Words · Characters · Sentences · Reading Time' },
      { label: 'Breakdown', value: 'Exact per-page word & character table' },
      { label: 'Processing', value: '100% client-side (PDF.js)' },
    ],
    useCases: [
      'Checking essay, thesis, or article length against strict submission limits',
      'Estimating translation or editing project quotes from PDF word counts',
      'Planning speaking/presentation duration using the reading time estimate',
      'Spotting unexpectedly blank or sparse pages across long documents',
    ],
    faqs: [
      { q: 'How is reading time estimated?', a: 'Reading time divides total extracted words by 225 words per minute and rounds up to the nearest minute.' },
      { q: 'Why did my PDF show 0 words?', a: 'Your PDF is likely a flat scanned image without an embedded text layer. Run PDF OCR first to extract text.' },
      { q: 'Can I see word counts per individual page?', a: 'Yes. The main stage renders a complete table listing Words and Characters for every page.' },
      { q: 'Are files uploaded to count words?', a: 'Never. Everything runs locally inside your browser tab.' },
    ],
  },

  'pdf-image-extract': {
    steps: [
      {
        title: 'Load your PDF document',
        body: 'Drop, select, or paste any PDF containing photos, logos, diagrams, or illustrations.',
      },
      {
        title: 'Scan & extract embedded assets',
        body: 'Click Scan & Extract in the top toolbar to inspect every page’s internal PDF object dictionary for embedded raster images.',
      },
      {
        title: 'Preview & save individual PNGs',
        body: 'Review each extracted asset’s pixel dimensions (`W × H px`) and click Save PNG to download any image directly.',
      },
    ],
    deepGuide: [
      {
        title: 'What PDF Image Extract Does',
        body: 'PDF Image Extract scans the internal PDF.js operator/object dictionaries across every page to pull out the actual raw embedded raster images (photos, logos, scans) stored inside the document and exports them as PNG files.',
      },
      {
        title: 'Embedded Assets vs. Full-Page Renders',
        body: 'Unlike PDF To JPG (which takes a screenshot of each full page including text and borders), Image Extract recovers standalone embedded images without page text overlay or cropping.',
      },
      {
        title: 'Dimensions & Visual Grid',
        body: 'Detected images render in a responsive preview gallery displaying the transparent-friendly thumbnail, exact native resolution (`W × H px`), and a dedicated Save PNG button.',
      },
      {
        title: 'When Zero Images Are Found',
        body: 'Vector-only PDFs (like pure text documents or Illustrator vector logos) do not contain embedded raster objects. If none are detected, an inline message directs you to PDF To JPG to rasterize full pages instead.',
      },
      {
        title: 'Private Browser Extraction',
        body: 'Brand assets, scanned portraits, and proprietary diagrams are extracted entirely inside local RAM with zero uploads.',
      },
      {
        title: 'Great Companion Workflow',
        body: 'Want to reuse an extracted logo on another PDF? Download it here as a PNG and drop it straight into PDF Add Image.',
      },
    ],
    aToZGuide: [
      { area: 'Input & Dropzone', details: 'Single-PDF dropzone supporting click, drag-and-drop, and paste (.pdf).' },
      { area: 'Top Identity Bar', details: 'Shows filename, page count, file size, Close button, and Scan & Extract CTA.' },
      { area: 'Extraction Engine', details: 'Inspects PDF.js page dictionaries to recover raw embedded raster image objects.' },
      { area: 'Preview Gallery', details: 'Displays extracted PNG thumbnails, exact pixel dimensions (`W × H px`), and Save PNG buttons.' },
      { area: 'Empty-State Guidance', details: 'Clear message explaining vector PDFs and recommending PDF To JPG when no raster objects exist.' },
    ],
    features: [
      { title: 'Original Embedded Assets', body: 'Pulls raw internal photos and logos cleanly without surrounding page text.' },
      { title: 'Native Pixel Dimensions', body: 'Displays exact width × height resolution on every extracted card.' },
      { title: 'Lossless PNG Export', body: 'Saves any individual detected image straight to disk as PNG.' },
      { title: '100% Client-Side', body: 'Scans PDF object dictionaries locally without uploading files.' },
    ],
    specs: [
      { label: 'Input Format', value: 'Single PDF (.pdf)' },
      { label: 'Output Format', value: 'Individual PNG images (.png)' },
      { label: 'Detection Method', value: 'Internal PDF raster object extraction' },
      { label: 'Processing', value: '100% client-side (PDF.js)' },
    ],
    useCases: [
      'Recovering original high-res photos embedded inside a brochure or report',
      'Pulling a company logo out of a letterhead PDF to reuse in designs',
      'Extracting scanned figures or charts separately from surrounding text',
      'Backing up image assets trapped inside archived client presentations',
    ],
    faqs: [
      { q: 'Why did my PDF return no embedded images?', a: 'Pure text or vector-drawn PDFs contain no raster image objects. Use PDF To JPG if you want full-page snapshots instead.' },
      { q: 'Are extracted images saved at original resolution?', a: 'Yes. The image gallery displays the exact native pixel dimensions and exports lossless PNGs.' },
      { q: 'Does this include text drawn on top of the image?', a: 'No. Because it reads raw PDF image objects directly, surrounding page text is excluded.' },
      { q: 'Is extraction private?', a: 'Yes. Everything runs locally inside your browser tab.' },
    ],
  },

  // ── CREATE & OPTIMIZE (3) ──────────────────────────────────────────────────
  'document-scanner': {
    steps: [
      {
        title: 'Capture or upload pages',
        body: 'Click Open Camera Scanner to shoot paper pages with your device camera, or drop existing photos (up to 50 MB each).',
      },
      {
        title: 'Enhance with scan filters',
        body: 'Pick B&W Clean (with 1.00×–2.00× contrast slider), Grayscale, or Original Color, then reorder thumbnails if needed.',
      },
      {
        title: 'Configure page size & save PDF',
        body: 'Choose A4 (default), US Letter, US Legal, or Fit to Image, set orientation/margins, and click Download PDF.',
      },
    ],
    deepGuide: [
      {
        title: 'What Document Scanner Does',
        body: 'Document Scanner turns your phone, tablet, or laptop camera — or existing photo files — into a sharp, multi-page PDF scanner completely inside your browser.',
      },
      {
        title: 'Live Camera Capture Controls',
        body: 'Click Open Camera Scanner (uses rear `environment` camera when available) to view the live feed inside the workspace, tap Capture for each page, and click Stop when finished. You can also mix captured frames with uploaded photos.',
      },
      {
        title: 'B&W, Gray & Color Scan Filters',
        body: 'B&W Clean (default) boosts brightness slightly and applies grayscale + an adjustable contrast slider (1.00×–2.00×, default 1.35×) so faded paper turns crisp and readable. Gray preserves neutral tones with 1.1× contrast. Color keeps full original colors.',
      },
      {
        title: 'Page Order, Sizing & Quality',
        body: 'Drag thumbnail cards (or tap Earlier/Later arrows) to reorder scans, remove bad shots, and choose A4, US Letter, US Legal, or Fit to Image with optional margins (0/10/24/48 pt). Scans save at high 90% JPEG quality with a 2048 px long-side cap.',
      },
      {
        title: 'Complete Browser Privacy',
        body: 'Camera frames, receipts, IDs, and handwritten notes stay strictly inside your browser tab memory — nothing is uploaded.',
      },
      {
        title: 'Turn Scans Into Text Afterwards',
        body: 'Need searchable or copyable text from your newly created PDF? Pass `scanned-document.pdf` straight into PDF OCR.',
      },
    ],
    aToZGuide: [
      { area: 'Camera & Upload Entry', details: 'Open Camera Scanner button (`facingMode: environment`) plus multi-image dropzone (up to 50 MB/photo).' },
      { area: 'Live Video Controls', details: 'Embedded live camera preview with Capture (saves scan-N.jpg) and Stop buttons.' },
      { area: 'Scan Filters', details: 'B&W (default, 1.06× brightness + 1.00–2.00× contrast slider), Gray (1.1× contrast), and Color.' },
      { area: 'Page Size & Orientation', details: 'A4 (default), US Letter, US Legal, Fit to Image + Auto/Portrait/Landscape + 0/10/24/48 pt margins.' },
      { area: 'Queue Reorder', details: 'Drag-and-drop cards plus Earlier, Later, and Remove buttons.' },
      { area: 'Output Quality', details: 'Embedded at 90% JPEG quality (capped at 2048 px long side); saves `scanned-document.pdf`.' },
    ],
    features: [
      { title: 'Built-In Camera Scanner', body: 'Uses your device rear camera to capture multi-page packets straight in the browser.' },
      { title: 'Crisp B&W Enhancement', body: 'Adjustable 1.00×–2.00× contrast slider removes dim shadows on photographed paper.' },
      { title: 'Mix Camera & Uploads', body: 'Combine live camera shots and saved gallery photos in a single ordered queue.' },
      { title: 'Zero Server Uploads', body: 'Private receipts, IDs, and forms stay entirely on your device.' },
    ],
    specs: [
      { label: 'Sources', value: 'Live Camera · JPG/PNG/WebP/BMP (50 MB max)' },
      { label: 'Output Format', value: 'Multi-page PDF (`scanned-document.pdf`)' },
      { label: 'Filters', value: 'B&W (1.0–2.0× contrast) · Gray · Color' },
      { label: 'Page Sizes', value: 'A4 · US Letter · US Legal · Fit to Image' },
      { label: 'Processing', value: '100% client-side in browser' },
    ],
    useCases: [
      'Scanning paper receipts, bills, and reimbursement forms from your phone',
      'Capturing whiteboard brainstorming notes cleanly in high-contrast B&W',
      'Creating PDF copies of signed contracts or IDs without a desktop scanner',
      'Digitizing handwritten study pages into one ordered PDF packet',
    ],
    faqs: [
      { q: 'What if my browser blocks camera access or I am on a desktop?', a: 'Simply use the upload dropzone right underneath to drop existing phone or camera photos and apply the exact same scan filters.' },
      { q: 'Which filter looks most like a real office scanner?', a: 'B&W Clean with contrast around 1.35× produces crisp dark text on clean bright paper.' },
      { q: 'Can I reorder pages after capturing?', a: 'Yes. Drag cards or tap the Earlier/Later arrows to sequence pages before clicking Download PDF.' },
      { q: 'Are my camera frames uploaded anywhere?', a: 'Never. Video frames are processed locally inside your browser tab.' },
    ],
  },

  'pdf-compressor': {
    steps: [
      {
        title: 'Upload your large PDF',
        body: 'Click, drag, or paste any PDF up to 100 MB. Your exact file size, page count, and page-1 preview appear immediately.',
      },
      {
        title: 'Pick a compression preset',
        body: 'Choose Extreme (≈90 DPI · Q60 · strips metadata), Recommended (≈120 DPI · Q75), Less (≈150 DPI · Q85), Mobile (96 DPI · Q80), or Manual sliders (Low 45 / Medium 60 / High 80).',
      },
      {
        title: 'Compare & download',
        body: 'Inspect before/after byte savings, vector text pages preserved, and download `<original-name>-compressed.pdf` with the Never-Grows Guarantee.',
      },
    ],
    deepGuide: [
      {
        title: 'Smart Hybrid Compression Engine',
        body: 'PDF Compressor inspects every page individually using `compressPdfSmart`. Pure text-only pages are copied verbatim as crisp selectable vectors, while image-heavy pages are rebuilt as optimized JPEGs at your target DPI and quality.',
      },
      {
        title: 'Five Presets & Manual Controls',
        body: 'Choose Extreme (≈90 DPI · Q60 · strips metadata), Recommended (≈120 DPI · Q75 · balanced default), Less (≈150 DPI · Q85 · quality-sensitive), Mobile (96 DPI · Q80), or Manual to unlock Low/Medium/High buttons plus JPEG quality (30%–95%) and Target DPI (~72–180 DPI) sliders.',
      },
      {
        title: 'The Never-Grows Guarantee',
        body: 'If an already-optimized PDF cannot be reduced further, the tool automatically returns your original bytes untouched so your downloaded file is never larger than what you uploaded.',
      },
      {
        title: 'Detailed Before/After Results Card',
        body: 'After running compression, a visual results bar compares Original vs. Output size, percentage reduction, count of image pages optimized, count of text-only pages preserved as vectors, and whether metadata was stripped.',
      },
      {
        title: '100 MB Limit & Zero-Upload Privacy',
        body: 'Supports PDFs up to 100 MB right inside browser memory with live per-page progress updates. Confidential statements and reports never leave your machine.',
      },
      {
        title: 'Tips for Strict Upload Portals',
        body: 'For government or university portals with strict 1–2 MB limits, start with Recommended; if still too large, switch to Extreme (which also strips metadata) or tune Manual quality down to 45–55%.',
      },
    ],
    aToZGuide: [
      { area: 'Input & Dropzone', details: 'Single-PDF dropzone supporting click, drag-and-drop, and paste (up to 100 MB).' },
      { area: 'Top Identity Bar', details: 'Shows filename, page count, original size, Close button, and Run Compressor CTA.' },
      { area: 'Preset Selector', details: 'Extreme (≈90 DPI · Q60 · strips metadata), Recommended (≈120 DPI · Q75), Less (≈150 DPI · Q85), Mobile (96 DPI · Q80), Manual.' },
      { area: 'Manual Mode Controls', details: 'Quick Low (45%) / Medium (60%) / High (80%) buttons plus JPEG quality (30–95%) & Target DPI (~72–180) sliders.' },
      { area: 'Smart Preservation', details: 'Text-only pages stay vector & selectable; Never-Grows Guarantee keeps original if output is larger.' },
      { area: 'Results Comparison Card', details: 'Shows Original vs Output bytes, % saved bar, image/vector page counts, and Download Compressed PDF CTA.' },
    ],
    features: [
      { title: 'Text Pages Stay Vector', body: 'Pure text pages remain crisp and selectable instead of being needlessly blurred.' },
      { title: 'Never-Grows Guarantee', body: 'Automatically returns original bytes if compression would make a file bigger.' },
      { title: '5 Presets + Manual Sliders', body: 'From one-click Mobile and Extreme modes to fine-grained DPI & quality controls.' },
      { title: 'Live Savings Breakdown', body: 'See exact original vs. output size, % saved, and page counts before saving.' },
    ],
    specs: [
      { label: 'Input Format', value: 'PDF (.pdf) up to 100 MB' },
      { label: 'Output Format', value: 'Compressed PDF (.pdf)' },
      { label: 'Presets', value: 'Extreme · Recommended · Less · Mobile · Manual' },
      { label: 'Manual Range', value: 'Quality 30%–95% · ~72–180 DPI' },
      { label: 'Guarantee', value: 'Text-only pages vector · Never grows larger' },
      { label: 'Processing', value: '100% client-side in browser' },
    ],
    useCases: [
      'Shrinking oversized scanned PDFs to fit strict 2 MB or 5 MB email limits',
      'Optimizing brochures and portfolios for faster mobile loading and downloads',
      'Reducing multi-page application packets for job or government upload portals',
      'Stripping hidden metadata while reducing photo weight in Extreme mode',
    ],
    faqs: [
      { q: 'Does compressing make my PDF unreadable?', a: 'Recommended (≈120 DPI · Q75) balances clarity and size for most documents. Use Less (≈150 DPI · Q85) for sharper printouts, Mobile (96 DPI · Q80) for phones, or Extreme (≈90 DPI · Q60, strips metadata) for strict email limits.' },
      { q: 'Why did a tiny text-only PDF stay the same size?', a: 'Text-only pages are preserved verbatim as crisp vectors instead of being rasterized. With the Never-Grows Guarantee, if compression cannot reduce file size, the original bytes are returned untouched.' },
      { q: 'Are my files uploaded to a compression server?', a: 'Never. All rendering and JPEG re-encoding happen locally inside your browser tab.' },
      { q: 'Is there a watermark or daily compression limit?', a: 'No. Compress as many PDFs as you need for free with zero watermarks or sign-ups.' },
    ],
    guide: {
      slug: 'compress-pdf-guide',
      title: 'Compress PDF — Make Big PDFs Small Without Ruining Them',
      summary: 'Balance visual clarity and file size for email, portals, and archiving.',
    },
  },

  'blank-pdf': {
    steps: [
      {
        title: 'Choose size & orientation',
        body: 'Pick A4, US Letter, US Legal, A5, or A3 in Portrait or Landscape inside the settings panel.',
      },
      {
        title: 'Select paper pattern',
        body: 'Choose Plain Blank, Lined Notebook, Graph Grid, or Dot Grid and inspect the live proportional sheet preview immediately.',
      },
      {
        title: 'Set page count & generate',
        body: 'Enter anywhere from 1 to 200 pages and click Generate PDF to save crisp vector pages ready to print or import into note apps.',
      },
    ],
    deepGuide: [
      {
        title: 'What Blank PDF Does',
        body: 'Blank PDF generates clean, razor-sharp vector printable PDFs directly in your browser using pdf-lib — no upload required. Pick from plain sheets, lined writing paper, graph grid, or subtle dot-grid pages.',
      },
      {
        title: 'Five Standard Paper Sizes',
        body: 'Full built-in support for A4 (210 × 297 mm), US Letter (8.5 × 11 in), US Legal (8.5 × 14 in), A5 (148 × 210 mm), and A3 (297 × 420 mm) in both Portrait and Landscape.',
      },
      {
        title: 'Four Crisp Vector Patterns',
        body: 'Plain Blank creates clean white sheets. Lined Notebook draws 24 pt ruled horizontal lines inside 40 pt margins. Graph Grid draws fine 24 pt coordinate squares. Dot Grid places subtle 24 pt dotted matrix points ideal for bullet journaling.',
      },
      {
        title: 'Live Proportional Sheet Preview',
        body: 'Every selection updates the live scaled paper sheet inside the workspace stage immediately, displaying exact aspect ratio, pattern, and page summary (`pattern · size · N pages`).',
      },
      {
        title: 'Up to 200 Pages in Milliseconds',
        body: 'Generate a single test sheet or a full 200-page printable notebook or GoodNotes/Notability template instantaneously with tiny vector file sizes.',
      },
      {
        title: 'Zero Uploads & Print Ready',
        body: 'Everything generates locally inside browser memory with clean filenames such as `lined-a4-10p.pdf` — no watermarks, no branding footers.',
      },
    ],
    aToZGuide: [
      { area: 'Workspace Entry', details: 'Opens directly into the live sheet preview studio (no upload needed).' },
      { area: 'Top Identity Bar', details: 'Shows dynamic filename (`<pattern>-<size>.pdf`), live page count, and Generate PDF CTA.' },
      { area: 'Page Size Dropdown', details: 'A4, US Letter, US Legal, A5, and A3.' },
      { area: 'Orientation Dropdown', details: 'Portrait or Landscape with instant aspect-ratio preview update.' },
      { area: 'Paper Pattern Dropdown', details: 'Plain Blank, Lined Notebook, Graph Grid, or Dot Grid.' },
      { area: 'Page Count Input', details: '1 to 200 crisp vector pages.' },
      { area: 'Output Quality', details: 'Pure vector pdf-lib lines/dots with zero raster blur and clean filename `<pattern>-<size>-<count>p.pdf`.' },
    ],
    features: [
      { title: '4 Printable Patterns', body: 'Plain Blank, Lined Notebook, Graph Grid, and Dot Grid with live preview.' },
      { title: '5 Standard Paper Sizes', body: 'Includes A4, US Letter, US Legal, A5, and A3 in Portrait or Landscape.' },
      { title: 'Pure Vector Output', body: 'Crisp lines and dots at every print DPI with ultra-small file sizes.' },
      { title: '1 to 200 Pages Instant', body: 'Create single sheets or full digital notebook templates in one click.' },
    ],
    specs: [
      { label: 'Input', value: 'Custom sheet settings (no upload)' },
      { label: 'Output Format', value: 'Vector PDF (1–200 pages)' },
      { label: 'Sizes', value: 'A4 · US Letter · US Legal · A5 · A3' },
      { label: 'Patterns', value: 'Blank · Lined · Graph Grid · Dot Grid' },
      { label: 'Processing', value: '100% client-side (pdf-lib)' },
    ],
    useCases: [
      'Printing lined writing paper, dot grids, or graph paper at home without buying pads',
      'Importing clean multi-page notebook templates into iPad note apps',
      'Inserting spacer or divider pages before merging inside PDF Merger',
      'Generating large A3 landscape blank drafting sheets instantly',
    ],
    faqs: [
      { q: 'Are the grid and dot patterns vector-sharp for printing?', a: 'Yes. Lines and dots are drawn mathematically with pdf-lib vector commands so they never blur at any printer DPI.' },
      { q: 'Can I create a 100-page dot grid notebook?', a: 'Yes. Set Page count to `100` (supports 1 to 200) and click Generate PDF.' },
      { q: 'Are there any watermarks or QREndless logos on the pages?', a: 'None. Every generated sheet is completely clean.' },
      { q: 'What filename does it save as?', a: 'Files automatically name themselves like `lined-a4-10p.pdf` or `dotted-letter-50p.pdf`.' },
    ],
  },
};
