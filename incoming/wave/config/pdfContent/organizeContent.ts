import type { PdfToolRichContent } from './types';

/**
 * Complete, codebase-verified content for all 10 Organize PDF tools.
 * Every control, limit, button label, and output matches components/pdf/OrganizePdfTools.tsx.
 */
export const ORGANIZE_PDF_CONTENT: Record<string, PdfToolRichContent> = {
  'pdf-merger': {
    steps: [
      {
        title: 'Add two or more PDFs',
        body: 'Click, drag and drop, or paste PDF files (up to 100 MB per file and 300 MB total per batch) to launch the Merge Dashboard.',
      },
      {
        title: 'Reorder, rotate & configure',
        body: 'Drag thumbnail cards (or use the Earlier/Later arrows), rotate any file in 90° steps, sort A → Z by name, reverse file order, and toggle auto-bookmarks per source file.',
      },
      {
        title: 'Merge & download cleanly',
        body: 'Click Merge & Download in the top toolbar to copy all pages losslessly into one combined PDF with selectable text preserved.',
      },
    ],
    deepGuide: [
      {
        title: 'What PDF Merger Does & How It Works',
        body: 'PDF Merger combines two or more separate PDF documents into a single unified file inside your browser using pdf-lib. Pages are copied structurally rather than re-rendered as images, so original vector graphics, fonts, hyperlinks, and selectable text remain crisp and untouched.',
      },
      {
        title: 'Card Queue, Sorting & Rotation Controls',
        body: 'Every uploaded file renders a real first-page preview card showing its filename, page count, and byte size. You can drag and drop cards directly into order, nudge them with arrow buttons, rotate an entire source PDF by 90° increments before merging, Sort A → Z by filename, Reverse File Order, or Clear Queue.',
      },
      {
        title: 'Automatic Outline Bookmarks',
        body: 'When "Auto-create bookmark per source file" is enabled in the right settings panel (bottom panel on mobile), PDF Merger inserts a clickable PDF bookmark pointing to the start page of each merged document so readers can jump between chapters or invoices effortlessly.',
      },
      {
        title: 'File Limits & Batch Performance',
        body: 'The workspace accepts up to 100 MB per individual PDF and up to 300 MB across the full merge batch. Password-protected source files must be decrypted first using PDF Unlock before they can be combined.',
      },
      {
        title: 'Zero-Upload Browser Privacy',
        body: 'All file inspection, thumbnail generation, bookmark creation, and final PDF assembly occur entirely in local browser memory. Sensitive contracts, tax returns, and medical packets never touch an external server.',
      },
      {
        title: 'Best Workflow & Next Steps',
        body: 'After merging, use the Quick-switch PDF tool links in the settings panel to compress oversized combined packets with PDF Compressor, stamp running page numbers with PDF Page Numbers, or lock the finished document with PDF Protect.',
      },
    ],
    aToZGuide: [
      { area: 'Input & Dropzone', details: 'Multi-file PDF dropzone supporting click-to-browse, drag-and-drop, and clipboard paste (.pdf).' },
      { area: 'File Size Limits', details: 'Maximum 100 MB per individual PDF and 300 MB total combined batch size.' },
      { area: 'Top Identity Bar', details: 'Displays total queued file count, total combined page count, total size, Close button, and Merge & Download CTA.' },
      { area: 'Merge & Download Button', details: 'Enabled when 2 or more PDFs are queued; exports one single combined .pdf file.' },
      { area: 'Add More PDFs', details: 'Appends additional PDF files to the active queue without clearing existing order or rotations.' },
      { area: 'Card Drag & Arrow Reorder', details: 'Reorder files visually via drag-and-drop or accessible Earlier/Later arrow buttons on every card.' },
      { area: 'Per-File 90° Rotate', details: 'Rotates every page inside that queued source PDF in 90° clockwise increments with a live angle badge.' },
      { area: 'Sort A → Z / Reverse / Clear', details: 'One-click alphabetical sort by filename, full queue reversal, or queue reset in the settings panel.' },
      { area: 'Auto-Bookmarks Toggle', details: 'Checkbox (on by default) that writes clickable outline bookmarks for each source document.' },
      { area: 'Preview Behavior', details: 'Renders real page-1 thumbnails with live CSS rotation preview before merging.' },
      { area: 'Output Preservation', details: 'Lossless structural page copy via pdf-lib; selectable text and vector sharpness stay intact.' },
      { area: 'Locked PDF Handling', details: 'Encrypted files are flagged with a direct reminder link to unlock them in PDF Unlock first.' },
    ],
    features: [
      { title: 'Lossless Structural Merging', body: 'Copies original PDF pages directly without rasterizing, keeping text searchable and crisp.' },
      { title: 'Visual Card Queue & 90° Rotate', body: 'Drag cards, use arrow controls, sort A → Z, reverse order, or rotate individual PDFs before saving.' },
      { title: 'Auto-Generated Bookmarks', body: 'Optionally inserts clickable outline entries for every source document inside the merged file.' },
      { title: 'High Batch Capacity', body: 'Supports up to 100 MB per file and 300 MB per batch directly inside browser memory.' },
    ],
    specs: [
      { label: 'Input Format', value: '2+ PDF files (.pdf)' },
      { label: 'Output Format', value: 'Single combined PDF (.pdf)' },
      { label: 'Size Limits', value: '100 MB/file · 300 MB batch' },
      { label: 'Controls', value: 'Drag/Drop · Sort A→Z · Reverse · 90° Rotate · Bookmarks' },
      { label: 'Quality Mode', value: 'Lossless vector copy (pdf-lib)' },
      { label: 'Processing', value: '100% client-side in browser' },
    ],
    useCases: [
      'Combining invoices, receipts, and expense reports into one monthly submission PDF',
      'Assembling cover letters, resumes, portfolios, and references into one job packet',
      'Merging scanned chapters or legal exhibits with automatic bookmark navigation',
      'Joining landscape and portrait attachments while fixing sideways pages inline',
    ],
    faqs: [
      { q: 'Does merging PDFs reduce text clarity or make text unselectable?', a: 'No. PDF Merger copies pages structurally with pdf-lib rather than converting them to images, so text stays sharp and selectable.' },
      { q: 'Can I rotate just one PDF before merging it with others?', a: 'Yes. Click the 90° button on any file card to rotate that file’s pages in 90° increments while leaving the rest unchanged.' },
      { q: 'What is the maximum file size for merging?', a: 'You can add PDFs up to 100 MB each, with a total batch limit of 300 MB inside browser memory.' },
      { q: 'Can I merge password-protected PDFs?', a: 'Remove the password first using PDF Unlock (with your authorized password), then add the unlocked PDFs to the merge queue.' },
    ],
    guide: {
      slug: 'merge-pdf-files-guide',
      title: 'How to Merge PDF Files Into One Document',
      summary: 'Combine reports, invoices, and scanned packets in the right sequence.',
    },
  },

  'pdf-splitter': {
    steps: [
      {
        title: 'Upload your PDF document',
        body: 'Drop, browse, or paste a PDF file to inspect its page thumbnails, page count, and file size.',
      },
      {
        title: 'Choose a split mode',
        body: 'In the settings panel, pick Every Single Page, Every N Pages (with pages-per-chunk input), or Custom Ranges (e.g. 1-2, 3, 4-5).',
      },
      {
        title: 'Split & download parts',
        body: 'Click Split PDF to generate separate PDF files losslessly, then download individual parts or click Download All.',
      },
    ],
    deepGuide: [
      {
        title: 'What PDF Splitter Does & How It Works',
        body: 'PDF Splitter divides a single multi-page PDF into multiple smaller PDF documents directly inside your browser. Using pdf-lib page copying, every output part retains original vector graphics, embedded fonts, and selectable text.',
      },
      {
        title: 'Three Flexible Split Modes',
        body: 'Select Every Single Page to turn an N-page document into N standalone PDFs, Every N Pages to slice evenly (such as 2-page or 5-page packets), or Custom Ranges to define exact comma-separated groupings like "1-2, 3, 4-5".',
      },
      {
        title: 'Split Results Panel & Batch Download',
        body: 'After clicking Split PDF, a results panel appears directly above the thumbnail grid listing every generated filename (e.g. document-p1-2.pdf), its included page numbers, and its exact byte size. Click any card to download it or click Download All to save every file sequentially.',
      },
      {
        title: 'Page Thumbnail Verification',
        body: 'Up to 48 page thumbnails render in the document stage so you can visually double-check chapter breaks, cover sheets, and section dividers before typing custom ranges.',
      },
      {
        title: 'Complete Client-Side Privacy',
        body: 'Splitting runs purely in local RAM without transmitting a single page to external servers. Closing or refreshing the browser tab immediately clears both source and generated files.',
      },
      {
        title: 'Choosing Between Split & Extract',
        body: 'Use PDF Splitter when you want multiple separate output files at once. If you only need to pull a single selection of pages into one new PDF, PDF Extract Pages is faster.',
      },
    ],
    aToZGuide: [
      { area: 'Input & Dropzone', details: 'Single-PDF dropzone supporting click, drag-and-drop, and paste (.pdf).' },
      { area: 'Top Identity Bar', details: 'Shows filename, page count, file size, document title, Close button, and Split PDF primary action.' },
      { area: 'Every Single Page Mode', details: 'Creates one standalone 1-page PDF file for every page in the source document.' },
      { area: 'Every N Pages Mode', details: 'Numeric "Pages per chunk" input bounded from 1 to the total page count.' },
      { area: 'Custom Ranges Mode', details: 'Comma-separated range input (e.g. 1-2, 3, 4-5) producing one output PDF per range group.' },
      { area: 'Split Results Panel', details: 'Lists every generated file with filename, page list, byte size, and one-click Download button.' },
      { area: 'Download All Action', details: 'Sequentially triggers browser downloads for every split PDF with a 180 ms stagger.' },
      { area: 'Thumbnail Preview Grid', details: 'Displays rendered page previews (up to 48 thumbnails) to verify exact split boundaries.' },
      { area: 'Error Validation', details: 'Reports clear inline error messages when range syntax is invalid or empty.' },
      { area: 'Output Quality', details: 'Lossless structural PDF copy via pdf-lib; zero re-compression or text degradation.' },
    ],
    features: [
      { title: 'Three Split Modes', body: 'Split every single page, every N pages, or exact comma-separated custom ranges.' },
      { title: 'Visual Boundary Preview', body: 'Review rendered page thumbnails directly in the stage before dividing your file.' },
      { title: 'Individual or Batch Download', body: 'Save one specific split part or click Download All to export every generated PDF.' },
      { title: 'Zero Quality Loss', body: 'Structural pdf-lib copy keeps fonts, vectors, and selectable text 100% intact.' },
    ],
    specs: [
      { label: 'Input Format', value: 'Single PDF (.pdf)' },
      { label: 'Output Format', value: 'Multiple PDFs (.pdf)' },
      { label: 'Split Modes', value: 'Single Page · Every N · Custom Ranges' },
      { label: 'Thumbnails', value: 'Up to 48 visual page previews' },
      { label: 'Quality Mode', value: 'Lossless vector copy (pdf-lib)' },
      { label: 'Processing', value: '100% client-side in browser' },
    ],
    useCases: [
      'Breaking a scanned batch of invoices into individual single-invoice PDFs',
      'Separating long e-books or manuals into chapter-sized documents',
      'Dividing large reports to meet strict email attachment limits',
      'Creating custom multi-page handout packets from one master deck',
    ],
    faqs: [
      { q: 'How do I format custom split ranges?', a: 'Enter comma-separated page numbers or ranges such as "1-3, 4, 5-8". Each comma-separated entry creates its own separate PDF file.' },
      { q: 'Can I download all split PDFs at once?', a: 'Yes. After splitting, click "Download All" in the results banner to save every generated file in order.' },
      { q: 'Are large documents truncated in the thumbnail view?', a: 'Thumbnails preview up to the first 48 pages for smooth memory performance, while splitting always processes every page in the entire PDF.' },
      { q: 'Does splitting affect fonts or image quality?', a: 'No. Pages are copied directly via pdf-lib without re-encoding or rasterization.' },
    ],
  },

  'pdf-extract-pages': {
    steps: [
      {
        title: 'Load your PDF document',
        body: 'Drop, select, or paste your PDF file to generate the interactive visual page grid.',
      },
      {
        title: 'Pick pages to keep',
        body: 'Click individual page thumbnails, type a range (e.g. 1-3, 5) and click Apply, or use Select All, Clear, Odd Pages, or Even Pages.',
      },
      {
        title: 'Export selected pages',
        body: 'Check the live output count on the toolbar button and click Export to download your new PDF containing only the selected pages.',
      },
    ],
    deepGuide: [
      {
        title: 'What PDF Extract Pages Does',
        body: 'PDF Extract Pages lets you pull specific pages out of a larger document and combine them into one clean, standalone PDF. Unlike PDF Splitter, which produces multiple files, Extract always outputs a single focused PDF containing only the pages you marked.',
      },
      {
        title: 'Click, Range & Quick Selection Controls',
        body: 'Click any thumbnail to toggle selection (page 1 starts selected by default). You can also type comma-separated page ranges in the "Select by range" box and click Apply, or use the one-click Select All, Clear, Odd Pages, and Even Pages buttons.',
      },
      {
        title: 'Live Selection & Output Counters',
        body: 'Both the top studio identity bar and the settings panel display live counts of marked pages and the exact number of pages that will be written to your exported PDF, preventing accidental omissions.',
      },
      {
        title: 'Handling Empty Selections Safely',
        body: 'If you try to export with zero pages selected, the tool displays a clear inline validation notice instead of creating a broken blank PDF file.',
      },
      {
        title: 'Lossless Local Processing',
        body: 'Selected pages are copied straight from your source PDF inside browser memory via pdf-lib. Nothing is uploaded, and original typography, vectors, and selectable text remain untouched.',
      },
      {
        title: 'Ideal Companion Tools',
        body: 'Want to keep almost everything and delete just a few unwanted pages instead? Switch to PDF Page Remover. Need to reorder or rotate the extracted pages too? Use PDF Organizer.',
      },
    ],
    aToZGuide: [
      { area: 'Input & Dropzone', details: 'Single-PDF dropzone supporting click, drag-and-drop, and paste (.pdf).' },
      { area: 'Top Identity Bar', details: 'Shows filename, source pages, size, live Output page count, Close button, and Export (Np) CTA.' },
      { area: 'Thumbnail Selection Grid', details: 'Interactive page cards where clicking toggles "Selected" highlight state; page 1 is pre-selected.' },
      { area: 'Select by Range Input', details: 'Accepts comma-separated pages and ranges (e.g. 1-3, 5) with an Apply button.' },
      { area: 'Quick Filter Buttons', details: 'One-click Select All, Clear, Odd Pages, and Even Pages selection helpers.' },
      { area: 'Live Counter Summary', details: 'Shows exact count of marked pages and resulting exported page count in real time.' },
      { area: 'Export Validation', details: 'Blocks empty exports with an inline error notice requiring at least 1 selected page.' },
      { area: 'Output Filename & Format', details: 'Downloads `<original-name>-extract.pdf` losslessly via pdf-lib.' },
    ],
    features: [
      { title: 'Visual Click-to-Select Grid', body: 'Click any thumbnail directly with instant highlighted feedback and live Selected badges.' },
      { title: 'Range & Odd/Even Presets', body: 'Select exact pages by typing ranges or toggle Odd Pages, Even Pages, All, or Clear in one click.' },
      { title: 'Real-Time Output Count', body: 'Verify the exact number of extracted pages on the Export button before saving.' },
      { title: 'Lossless Browser Export', body: 'Copied directly via pdf-lib in browser RAM with zero server uploads.' },
    ],
    specs: [
      { label: 'Input Format', value: 'Single PDF (.pdf)' },
      { label: 'Output Format', value: 'Extracted PDF (.pdf)' },
      { label: 'Selection Modes', value: 'Click · Range Input · All · Odd · Even' },
      { label: 'Quality Mode', value: 'Lossless vector copy (pdf-lib)' },
      { label: 'Processing', value: '100% client-side in browser' },
    ],
    useCases: [
      'Pulling only the signed signature page from a multi-page contract',
      'Sharing an executive summary or appendix without sending the full report',
      'Extracting odd-numbered or even-numbered sheets for duplex printing fixes',
      'Collecting specific receipts or statements from an annual archive PDF',
    ],
    faqs: [
      { q: 'Does extracting pages modify my original PDF file?', a: 'No. Your original file on disk is never altered; a brand-new PDF containing only your selected pages is downloaded.' },
      { q: 'Can I extract non-consecutive pages like 1, 4, and 7-9?', a: 'Yes. Either click those thumbnails directly or type "1, 4, 7-9" into the range field and click Apply.' },
      { q: 'How do Odd and Even quick buttons help?', a: 'They let you split front-and-back scanned stacks in one click without clicking every alternate page manually.' },
      { q: 'Are my pages uploaded anywhere?', a: 'Never. Everything stays inside your browser tab memory.' },
    ],
  },

  'pdf-page-remover': {
    steps: [
      {
        title: 'Upload your PDF file',
        body: 'Drop, select, or paste your PDF document to inspect every page inside the visual grid.',
      },
      {
        title: 'Mark unwanted pages',
        body: 'Click any page thumbnail to mark it as Removed (rose highlight), apply a page range, or use Odd/Even/All/Clear buttons.',
      },
      {
        title: 'Export cleaned PDF',
        body: 'Confirm the remaining page count shown on the Export button and download your cleaned document instantly.',
      },
    ],
    deepGuide: [
      {
        title: 'What PDF Page Remover Does',
        body: 'PDF Page Remover deletes blank, duplicated, outdated, or confidential pages from a PDF by exporting only the pages you leave unmarked. It leaves your original file untouched and produces a fresh cleaned copy.',
      },
      {
        title: 'Inverted Selection Workflow',
        body: 'Every page starts kept by default. Clicking a thumbnail highlights it in rose with a "Removed" badge so you can clearly distinguish deleted pages from retained pages at a glance before exporting.',
      },
      {
        title: 'Range & Bulk Mark Helpers',
        body: 'For large documents, type ranges such as "2-4, 9" and click Apply to mark them for removal instantly. You can also toggle Odd Pages, Even Pages, Select All, or Clear to reset.',
      },
      {
        title: 'Safe Remaining-Page Guard',
        body: 'A live counter tracks both removed and remaining pages. If all pages are marked for deletion, the exporter prevents saving an invalid 0-page PDF and displays an inline prompt.',
      },
      {
        title: 'Vector Fidelity & Speed',
        body: 'Retained pages are copied directly via pdf-lib with zero rasterization, keeping text selectable, links functional, and file size optimal.',
      },
      {
        title: 'Security Reminder',
        body: 'Removing pages deletes them from the exported PDF page list; for maximum privacy on sensitive documents, you can also run PDF Sanitize afterwards to clear leftover document metadata.',
      },
    ],
    aToZGuide: [
      { area: 'Input & Dropzone', details: 'Single-PDF dropzone supporting click, drag-and-drop, and paste (.pdf).' },
      { area: 'Top Identity Bar', details: 'Shows filename, original page count, file size, live remaining Output count, and Export (Np) button.' },
      { area: 'Rose Removal Highlights', details: 'Clicking a thumbnail marks it with a rose border, tinted background, and "Removed" label.' },
      { area: 'Select by Range Input', details: 'Marks comma-separated ranges (e.g. 2, 5-7) for removal upon clicking Apply.' },
      { area: 'Bulk Selection Buttons', details: 'Includes Select All, Clear, Odd Pages, and Even Pages quick toggles.' },
      { area: 'Minimum 1 Page Guard', details: 'Prevents exporting a 0-page file and shows an inline error message if every page is marked.' },
      { area: 'Output Filename & Quality', details: 'Saves `<original-name>-remove.pdf` losslessly via pdf-lib.' },
    ],
    features: [
      { title: 'Clear Visual Removal State', body: 'Marked pages display a distinct rose border and Removed label so you never delete the wrong page.' },
      { title: 'Range & Quick Buttons', body: 'Delete individual clicks, comma-separated ranges, odd pages, or even pages effortlessly.' },
      { title: 'Remaining-Page Validation', body: 'Live counter ensures at least one page stays in your exported document.' },
      { title: 'Lossless Local Export', body: 'Keeps fonts, vectors, and selectable text 100% crisp with zero server uploads.' },
    ],
    specs: [
      { label: 'Input Format', value: 'Single PDF (.pdf)' },
      { label: 'Output Format', value: 'Cleaned PDF (.pdf)' },
      { label: 'Selection Modes', value: 'Click · Range · All · Odd · Even' },
      { label: 'Quality Mode', value: 'Lossless vector copy (pdf-lib)' },
      { label: 'Processing', value: '100% client-side in browser' },
    ],
    useCases: [
      'Deleting accidental blank pages produced by duplex office scanners',
      'Stripping draft cover sheets or internal notes before emailing a client',
      'Removing outdated appendix sections from an annual PDF packet',
      'Trimming duplicate scanned receipts before uploading to accounting portals',
    ],
    faqs: [
      { q: 'Does deleting pages permanently exclude them from the downloaded PDF?', a: 'Yes. The new exported PDF copies only the kept pages and omits every page marked Removed.' },
      { q: 'Can I undo a click before exporting?', a: 'Yes. Simply click the page again (or click Clear) to unmark it before pressing Export.' },
      { q: 'What happens if I mark every single page?', a: 'The tool blocks empty exports and alerts you that at least one page must remain.' },
      { q: 'Is there any watermark on the cleaned PDF?', a: 'None. Every download is completely clean and free.' },
    ],
  },

  'pdf-page-reorder': {
    steps: [
      {
        title: 'Open your PDF document',
        body: 'Drop, select, or paste your PDF to display all page thumbnails inside the reorder grid.',
      },
      {
        title: 'Arrange the page sequence',
        body: 'Drag and drop thumbnails into their new positions, use Earlier/Later arrow buttons, click Reverse Order, or restore original order.',
      },
      {
        title: 'Export reordered PDF',
        body: 'Click Export in the top toolbar to download your document in the exact new page sequence.',
      },
    ],
    deepGuide: [
      {
        title: 'What PDF Page Reorder Does',
        body: 'PDF Page Reorder gives you a focused visual grid for rearranging the sequence of pages inside any PDF document. Every page card keeps its original page number label so you always know what moved where.',
      },
      {
        title: 'Drag-and-Drop & Accessible Arrow Controls',
        body: 'Desktop users can grab and drop any page card onto another slot with a live blue drop-target highlight. On touchscreens and keyboards, the Earlier and Later arrow buttons under each thumbnail move pages accurately one slot at a time.',
      },
      {
        title: 'Reverse Order & Reset Original Order',
        body: 'Scanned a stack upside-down from last page to first? Click Reverse Order in the settings panel to flip the entire sequence instantly. If you want to start fresh, click Reset Original Order.',
      },
      {
        title: 'Original Page Number Tracking',
        body: 'Each card continues displaying its source index (e.g. Page 4) even after you move it to slot 1, making it easy to cross-check against printed page numbers.',
      },
      {
        title: 'Lossless Reassembly',
        body: 'Export uses pdf-lib copyPages in your chosen order without re-rendering text or images, preserving full print sharpness and searchability.',
      },
      {
        title: 'Need Rotation or Duplication Too?',
        body: 'If you also need to rotate, duplicate, or delete pages while reordering, switch to PDF Organizer from the Related PDF tools menu.',
      },
    ],
    aToZGuide: [
      { area: 'Input & Dropzone', details: 'Single-PDF dropzone supporting click, drag-and-drop, and paste (.pdf).' },
      { area: 'Top Identity Bar', details: 'Shows filename, page count, file size, Close button, and Export (Np) CTA.' },
      { area: 'Drag-and-Drop Reorder', details: 'Full HTML5 drag reordering with live primary ring drop-zone highlighting.' },
      { area: 'Arrow Move Buttons', details: 'Earlier/Later nudge buttons on every card (disabled automatically at first/last position).' },
      { area: 'Reverse Order Button', details: 'Instantly reverses the full document order from last page to first.' },
      { area: 'Reset Original Order', details: 'Restores pages back to ascending original page number sequence (1, 2, 3...).' },
      { area: 'Source Number Labels', details: 'Displays original page index on each card to prevent confusion during reordering.' },
      { area: 'Output Quality', details: 'Exports `<original-name>-reorder.pdf` losslessly via pdf-lib.' },
    ],
    features: [
      { title: 'Drag-and-Drop Grid', body: 'Grab any thumbnail and drop it directly into the target position with clear visual feedback.' },
      { title: 'One-Click Reverse Order', body: 'Fix backward-scanned stacks in a single tap without dragging pages individually.' },
      { title: 'Touch & Keyboard Friendly', body: 'Earlier and Later arrow buttons make mobile and tablet reordering effortless.' },
      { title: 'Original Order Reset', body: 'Restore the initial page sequence anytime before exporting your new PDF.' },
    ],
    specs: [
      { label: 'Input Format', value: 'Single PDF (.pdf)' },
      { label: 'Output Format', value: 'Reordered PDF (.pdf)' },
      { label: 'Controls', value: 'Drag/Drop · Arrows · Reverse · Reset Order' },
      { label: 'Quality Mode', value: 'Lossless vector copy (pdf-lib)' },
      { label: 'Processing', value: '100% client-side in browser' },
    ],
    useCases: [
      'Fixing documents scanned in reverse order from an automatic document feeder',
      'Moving a table of contents or executive summary sheet to the front of a report',
      'Sequencing presentation slides or portfolio pieces before sharing',
      'Grouping appendix exhibits cleanly before printing',
    ],
    faqs: [
      { q: 'Can I reorder pages easily on a mobile phone?', a: 'Yes. Every page card includes Earlier and Later arrow buttons sized for touch so reordering works smoothly even without dragging.' },
      { q: 'Will text links and vector graphics stay crisp?', a: 'Yes. Pages are copied structurally via pdf-lib without any image re-compression.' },
      { q: 'How do I fix a reversed scan instantly?', a: 'Click "Reverse Order" in the settings panel to flip the entire page list from last-to-first in one click.' },
      { q: 'Can I undo my arrangement before saving?', a: 'Click "Reset Original Order" anytime to return every page to its starting position.' },
    ],
  },

  'pdf-organizer': {
    steps: [
      {
        title: 'Load your PDF into the grid',
        body: 'Click, drag, or paste your PDF file to generate rendered thumbnails for up to 48 pages.',
      },
      {
        title: 'Reorder, rotate, duplicate & delete',
        body: 'Drag cards (or use arrows), rotate individual or all pages +90°, duplicate copies of any page, or delete unwanted pages inline.',
      },
      {
        title: 'Export organized PDF',
        body: 'Check the updated page count on the Export button and save your polished PDF locally with zero uploads.',
      },
    ],
    deepGuide: [
      {
        title: 'All-in-One Visual Page Workspace',
        body: 'PDF Organizer combines reordering, rotating, duplicating, and deleting into a single interactive dashboard. Instead of bouncing between four separate tools, you can prepare a finished document packet in one pass.',
      },
      {
        title: 'Per-Card Action Controls',
        body: 'Every thumbnail card provides five tactile actions: drag-and-drop sorting, Rotate +90°, Move Earlier, Move Later, Duplicate Page (inserts an identical copy right beside it), and Delete Page.',
      },
      {
        title: 'Bulk Settings Actions',
        body: 'The settings panel gives you one-click Reverse Order, Reset Original Order, and Rotate All +90° commands to handle whole-document corrections quickly.',
      },
      {
        title: 'Live Rotation & Page Count Feedback',
        body: 'Rotated cards show their current degree badge (e.g. · 90°) and preview the rotated orientation immediately. Deleting or duplicating updates the Export (Np) count in real time.',
      },
      {
        title: 'Lossless Structural Output',
        body: 'When you export, pdf-lib copies only your remaining/duplicated pages in order and applies each page’s exact rotation angle without rasterizing text or graphics.',
      },
      {
        title: 'Complete Privacy & Zero Accounts',
        body: 'Everything executes strictly inside browser memory with no uploads, no sign-ups, and no watermarks. Note that thumbnails preview smoothly up to 48 pages.',
      },
    ],
    aToZGuide: [
      { area: 'Input & Dropzone', details: 'Single-PDF dropzone supporting click, drag-and-drop, and paste (.pdf).' },
      { area: 'Top Identity Bar', details: 'Shows filename, original page count, file size, Close button, and Export (Np) button.' },
      { area: 'Drag-and-Drop Grid', details: 'Responsive 2/3/4-column grid with primary ring drop highlight on hover.' },
      { area: 'Per-Page Rotate (+90°)', details: 'Applies cumulative 90° rotation per card with live preview and degree readout.' },
      { area: 'Per-Page Arrow Moves', details: 'Earlier and Later buttons for precise touch or keyboard reordering.' },
      { area: 'Per-Page Duplicate', details: 'Clones the selected page directly after itself (with its current rotation).' },
      { area: 'Per-Page Delete', details: 'Removes a page card from the output queue immediately.' },
      { area: 'Bulk Organize Panel', details: 'Reverse Order, Reset Original Order, and Rotate All +90° buttons.' },
      { area: 'Output Guard & Filename', details: 'Prevents exporting 0 pages and downloads `<original-name>-organizer.pdf`.' },
    ],
    features: [
      { title: '4 Actions in One Grid', body: 'Reorder, rotate, duplicate, and delete pages directly inside a single visual workspace.' },
      { title: 'Instant Page Duplication', body: 'Insert extra copies of forms, cover sheets, or divider pages right next to the original.' },
      { title: 'Live Rotation Preview', body: 'See exact 90°/180°/270° angles reflected on thumbnails with angle labels.' },
      { title: 'Lossless PDF Export', body: 'Structural copy via pdf-lib retains sharp vectors, fonts, and selectable text.' },
    ],
    specs: [
      { label: 'Input Format', value: 'Single PDF (.pdf)' },
      { label: 'Output Format', value: 'Organized PDF (.pdf)' },
      { label: 'Page Actions', value: 'Reorder · Rotate · Duplicate · Delete' },
      { label: 'Bulk Actions', value: 'Reverse · Reset Order · Rotate All +90°' },
      { label: 'Quality Mode', value: 'Lossless vector copy (pdf-lib)' },
      { label: 'Processing', value: '100% client-side in browser' },
    ],
    useCases: [
      'Preparing multi-page client proposals by reordering, rotating, and removing filler sheets',
      'Duplicating printable sign-in or template pages inside a single event packet',
      'Polishing scanned office bundles into a clean, correctly oriented archive',
      'Building custom handout decks before compressing or password-protecting',
    ],
    faqs: [
      { q: 'Can I duplicate a page more than once?', a: 'Yes. Click the Duplicate icon on any page card as many times as needed; each copy appears right beside the original.' },
      { q: 'Does rotating inside Organizer stay lossless?', a: 'Yes. Rotation updates the PDF page rotation dictionary directly via pdf-lib without re-encoding page content.' },
      { q: 'What if I delete all pages by mistake?', a: 'The export button prevents saving an empty PDF, and you can close/reload the file anytime.' },
      { q: 'Does it work on mobile phones?', a: 'Yes. The responsive grid and arrow/action buttons are sized for touch screens.' },
    ],
  },

  'pdf-rotator': {
    steps: [
      {
        title: 'Drop your PDF file',
        body: 'Upload or paste your PDF document to view live page thumbnails in the studio grid.',
      },
      {
        title: 'Rotate single or all pages',
        body: 'Click the 90° button on individual cards, or use Rotate All +90°, Rotate All −90°, Flip All 180°, or Reset Rotations in the settings panel.',
      },
      {
        title: 'Save rotated PDF',
        body: 'Verify every page orientation visually and click Export to download your corrected PDF.',
      },
    ],
    deepGuide: [
      {
        title: 'What PDF Rotator Does',
        body: 'PDF Rotator permanently fixes sideways or upside-down pages in a PDF by updating each page’s internal rotation metadata via pdf-lib. Viewers like Chrome, Adobe Acrobat, Preview, and mobile readers open the saved file right-side up automatically.',
      },
      {
        title: 'Per-Page vs. Bulk Rotation',
        body: 'Mix portrait and landscape documents effortlessly by clicking the Rotate icon only on the pages that need adjustment. When an entire scan batch is tilted, use Rotate All +90°, Rotate All −90°, or Flip All 180° in one click.',
      },
      {
        title: 'Cumulative Degree Tracking',
        body: 'Every thumbnail updates smoothly with a CSS rotation transition and prints its exact applied angle (e.g. · 90°, · 180°, · 270°) beside the page label so you never lose track.',
      },
      {
        title: 'Safe Non-Destructive Reset',
        body: 'Changed your mind? Click Reset Rotations in the settings panel to restore all pages back to 0° delta before saving.',
      },
      {
        title: '100% Vector & Text Preservation',
        body: 'Rotation does not rasterize or re-compress a single pixel. File size stays virtually identical, and all searchable text remains intact.',
      },
      {
        title: 'When to Use PDF Flipper Instead',
        body: 'Use PDF Rotator to turn pages clockwise/counter-clockwise. If you need a true left-to-right or top-to-bottom mirror image (for iron-on transfers or printing plates), switch to PDF Flipper.',
      },
    ],
    aToZGuide: [
      { area: 'Input & Dropzone', details: 'Single-PDF dropzone supporting click, drag-and-drop, and paste (.pdf).' },
      { area: 'Top Identity Bar', details: 'Shows filename, page count, size, Close button, and Export (Np) button.' },
      { area: 'Per-Page Rotate Button', details: 'Rotates an individual page clockwise by +90° per click with live thumbnail preview.' },
      { area: 'Rotate All +90° / −90°', details: 'Bulk clockwise and counter-clockwise 90° rotation across every page.' },
      { area: 'Flip All 180°', details: 'Inverts every page upside-down to right-side-up in one click.' },
      { area: 'Reset Rotations', details: 'Clears all pending rotation deltas back to 0° before exporting.' },
      { area: 'Degree Indicator Badge', details: 'Displays current applied rotation angle (90°, 180°, 270°) next to each page number.' },
      { area: 'Output Quality', details: 'Writes `<original-name>-rotate.pdf` losslessly by adding angle deltas via pdf-lib.' },
    ],
    features: [
      { title: 'Individual or Bulk Turns', body: 'Rotate one sideways table page or spin an entire upside-down scan in a single click.' },
      { title: 'Permanent PDF Rotation', body: 'Saves angle changes directly into the PDF standard so every viewer displays it properly.' },
      { title: 'Live Angle Readouts', body: 'Each page clearly shows 90°, 180°, or 270° right below its live rotated preview.' },
      { title: 'Zero Quality Degradation', body: 'Lossless metadata rotation preserves fonts, images, links, and selectable text.' },
    ],
    specs: [
      { label: 'Input Format', value: 'Single PDF (.pdf)' },
      { label: 'Output Format', value: 'Rotated PDF (.pdf)' },
      { label: 'Angles Supported', value: '90° · 180° · 270° (Per-Page or Bulk)' },
      { label: 'Quality Mode', value: 'Lossless metadata rotation (pdf-lib)' },
      { label: 'Processing', value: '100% client-side in browser' },
    ],
    useCases: [
      'Correcting scanned receipts or contracts fed sideways into a copier',
      'Fixing landscape spreadsheets embedded inside a portrait report PDF',
      'Turning upside-down mobile photo scans right-side up before sharing',
      'Standardizing orientation across mixed page submissions',
    ],
    faqs: [
      { q: 'Will the rotated orientation persist when I email the PDF?', a: 'Yes. The rotation angle is permanently written into each page’s PDF dictionary so recipients see it upright in any reader.' },
      { q: 'Does rotating increase the PDF file size?', a: 'No. Because pages are not re-encoded as images, the saved file stays virtually the same size.' },
      { q: 'Can I rotate only page 3 while keeping pages 1 and 2 untouched?', a: 'Yes. Click the Rotate button on page 3’s card directly.' },
      { q: 'How do I undo rotations before exporting?', a: 'Click "Reset Rotations" in the settings panel to reset every page back to 0°.' },
    ],
  },

  'pdf-flipper': {
    steps: [
      {
        title: 'Load your PDF document',
        body: 'Drop, browse, or paste your PDF file to preview all pages inside the grid.',
      },
      {
        title: 'Choose mirror direction',
        body: 'Pick Horizontal (Left ↔ Right), Vertical (Top ↕ Bottom), or Both Axes (180° Mirror) with instant visual preview on every thumbnail.',
      },
      {
        title: 'Mirror & save PDF',
        body: 'Click Mirror & Save to render and download your horizontally or vertically flipped PDF.',
      },
    ],
    deepGuide: [
      {
        title: 'What PDF Flipper Does',
        body: 'PDF Flipper creates a true mirrored reflection of every page in your PDF — left-to-right, top-to-bottom, or across both axes. Unlike standard rotation, mirroring reverses text and graphics visually, which is essential for heat-transfer printing, backlit signage, and proofing layouts.',
      },
      {
        title: 'Three Mirror Axis Modes',
        body: 'Select Horizontal (Left ↔ Right) for classic T-shirt or decal transfers, Vertical (Top ↕ Bottom) for upside-down reflections, or Both Axes (180° Mirror) for full dual-axis inversion.',
      },
      {
        title: 'Real-Time Thumbnail Mirror Preview',
        body: 'Every page thumbnail in the workspace reflects immediately using CSS scale transforms as you toggle directions, so you can confirm orientation before saving.',
      },
      {
        title: 'High-Resolution Canvas Rebuild',
        body: 'Each page is rendered at 2× scale via PDF.js, flipped cleanly on an HTML5 canvas, embedded as a quality-92 JPEG inside a matching-dimension pdf-lib page, and saved.',
      },
      {
        title: 'Privacy & Flattening Note',
        body: 'All mirroring happens strictly in local browser memory with zero uploads. Because pages are mirrored via canvas rasterization, output pages are flattened visual images sized identically to the originals.',
      },
      {
        title: 'Need Normal Upright Turning?',
        body: 'If text is merely sideways or upside-down rather than backward, use PDF Rotator instead so text stays selectable and vector-sharp.',
      },
    ],
    aToZGuide: [
      { area: 'Input & Dropzone', details: 'Single-PDF dropzone supporting click, drag-and-drop, and paste (.pdf).' },
      { area: 'Top Identity Bar', details: 'Displays filename, page count, size, Close button, and Mirror & Save action button.' },
      { area: 'Horizontal Mirror', details: 'Flips pages left ↔ right for heat transfers, iron-on vinyl, and window clings.' },
      { area: 'Vertical Mirror', details: 'Flips pages top ↕ bottom across the horizontal axis.' },
      { area: 'Both Axes Mirror', details: 'Applies both horizontal and vertical inversion (180° mirror).' },
      { area: 'Live Preview Grid', details: 'Instantly reflects every thumbnail as you switch mirror directions.' },
      { area: 'Export Pipeline', details: 'Renders each page at 2× scale, mirrors on canvas, and embeds JPEG Q92 preserving original page dimensions.' },
      { area: 'Output Filename', details: 'Downloads `<original-name>-flipped-<axis>.pdf`.' },
    ],
    features: [
      { title: 'True Optical Mirroring', body: 'Produces real left-right, top-bottom, or dual-axis reflections ready for transfer printing.' },
      { title: 'Instant Preview Updates', body: 'Toggle mirror buttons to verify every page thumbnail before exporting.' },
      { title: 'Crisp 2× Render Scale', body: 'Preserves sharp artwork and clean page dimensions matching the source PDF.' },
      { title: '100% Local Processing', body: 'Zero file uploads, zero queues, and zero watermarks.' },
    ],
    specs: [
      { label: 'Input Format', value: 'Single PDF (.pdf)' },
      { label: 'Output Format', value: 'Mirrored PDF (.pdf)' },
      { label: 'Mirror Axes', value: 'Horizontal · Vertical · Both Axes' },
      { label: 'Render Quality', value: '2× PDF.js scale · JPEG Q92' },
      { label: 'Processing', value: '100% client-side in browser' },
    ],
    useCases: [
      'Mirroring artwork before printing iron-on T-shirt or fabric heat transfers',
      'Preparing reverse-read graphics for clear acrylic signage or window clings',
      'Checking layout symmetry and design proofing in print studios',
      'Creating reflected templates for crafting, sublimation, or decal cutting',
    ],
    faqs: [
      { q: 'What is the difference between Flip and Rotate?', a: 'Rotate turns pages upright without reversing text. Flip creates a mirror image (backward text) for transfers and specialized printing.' },
      { q: 'Are original page dimensions preserved?', a: 'Yes. Each mirrored canvas is placed onto a PDF page matching the exact original width and height.' },
      { q: 'Will text remain selectable after mirroring?', a: 'No — mirroring rasterizes pages at 2× resolution so the visual reflection prints identically across all printers and viewers.' },
      { q: 'Does mirroring work on multi-page PDFs?', a: 'Yes. Every page in the document is mirrored automatically.' },
    ],
  },

  'pdf-crop': {
    steps: [
      {
        title: 'Upload your PDF document',
        body: 'Drop, select, or paste your PDF file to inspect page thumbnails inside the workspace.',
      },
      {
        title: 'Set trim margins in points',
        body: 'Enter exact Top, Right, Bottom, and Left values (0–250 pt) or tap the quick preset chips (Reset, 18pt, 36pt, 54pt) while watching the dashed crop guide.',
      },
      {
        title: 'Apply crop & download',
        body: 'Click Apply Crop to update the PDF CropBox across every page losslessly and save your trimmed document.',
      },
    ],
    deepGuide: [
      {
        title: 'What PDF Crop Does',
        body: 'PDF Crop trims excess whitespace, scanner borders, or printer marks from all four sides of every page by updating the standard PDF CropBox via pdf-lib. It keeps original vector text, fonts, and images completely intact.',
      },
      {
        title: 'Precise 4-Side Controls & Quick Presets',
        body: 'Dial in Top, Right, Bottom, and Left margin trims independently from 0 to 250 PDF points (72 pt = 1 inch / 25.4 mm). Quick preset buttons (Reset, 18pt, 36pt, 54pt) apply uniform trims in one click.',
      },
      {
        title: 'Dashed Visual Crop Overlay',
        body: 'Whenever any margin is greater than zero, every thumbnail displays a live dashed blue crop border previewing the trimmed area proportionally.',
      },
      {
        title: 'Minimum Safe Page Dimensions',
        body: 'To prevent accidentally collapsing a page to zero size, the engine enforces a minimum remaining width and height of 36 pt (0.5 inch) when computing the new CropBox.',
      },
      {
        title: 'Non-Destructive CropBox Behavior',
        body: 'Updating CropBox hides trimmed margins cleanly in PDF readers and printers without rasterizing content. Because CropBox is non-destructive, use PDF Redact if you ever need to permanently eliminate confidential text near a margin.',
      },
      {
        title: 'Unit Reference Guide',
        body: 'In PDF geometry, 18 pt equals 0.25 in (~6.35 mm), 36 pt equals 0.5 in (~12.7 mm), 54 pt equals 0.75 in (~19 mm), and 72 pt equals 1.0 in (25.4 mm).',
      },
    ],
    aToZGuide: [
      { area: 'Input & Dropzone', details: 'Single-PDF dropzone supporting click, drag-and-drop, and paste (.pdf).' },
      { area: 'Top Identity Bar', details: 'Displays filename, page count, file size, Close button, and Apply Crop CTA.' },
      { area: '4-Side Numeric Inputs', details: 'Independent Top, Right, Bottom, and Left inputs (0–250 pt) in the settings panel.' },
      { area: 'Quick Trim Presets', details: 'One-click buttons for Reset (0pt), 18pt (0.25 in), 36pt (0.5 in), and 54pt (0.75 in).' },
      { area: 'Live Crop Guide Preview', details: 'Dashed blue rectangle rendered over every page thumbnail indicating trimmed margins.' },
      { area: 'Safety Floor', details: 'Enforces minimum remaining crop dimensions of 36 × 36 pt to prevent corrupted boxes.' },
      { area: 'Export Pipeline', details: 'Applies pdf-lib `setCropBox` losslessly across every page; saves `<original-name>-cropped.pdf`.' },
    ],
    features: [
      { title: 'Independent 4-Side Trimming', body: 'Adjust Top, Right, Bottom, and Left margins separately in exact PDF points.' },
      { title: 'One-Click Presets', body: 'Test 18pt, 36pt, or 54pt uniform trims instantly or click Reset to start over.' },
      { title: 'Live Dashed Crop Frame', body: 'See proportional trim guides directly over your page thumbnails as you type.' },
      { title: 'Lossless CropBox Export', body: 'Preserves full vector clarity, embedded fonts, and selectable text.' },
    ],
    specs: [
      { label: 'Input Format', value: 'Single PDF (.pdf)' },
      { label: 'Output Format', value: 'Cropped PDF (.pdf)' },
      { label: 'Margin Range', value: '0–250 pt per side (72 pt = 1 in)' },
      { label: 'Presets', value: 'Reset · 18pt · 36pt · 54pt' },
      { label: 'Quality Mode', value: 'Lossless CropBox update (pdf-lib)' },
      { label: 'Processing', value: '100% client-side in browser' },
    ],
    useCases: [
      'Removing wide blank margins so documents look larger on tablets and e-readers',
      'Trimming dark border edges left behind by flatbed office scanners',
      'Preparing clean print-ready flyers without crop or bleed lines',
      'Focusing slide handouts or sheet music for compact viewing',
    ],
    faqs: [
      { q: 'How many PDF points equal one inch?', a: '72 points equal 1 inch (25.4 mm). So 18pt is 0.25 in, 36pt is 0.5 in, and 54pt is 0.75 in.' },
      { q: 'Does cropping lower text quality?', a: 'No. PDF Crop updates the page CropBox metadata directly without converting pages into images.' },
      { q: 'Does cropping permanently delete hidden confidential margin text?', a: 'No. CropBox hides outside content visually. For permanently removing sensitive information, use PDF Redact first.' },
      { q: 'Are all pages cropped at once?', a: 'Yes. The chosen Top/Right/Bottom/Left margins apply uniformly to every page in the PDF.' },
    ],
  },

  'pdf-booklet': {
    steps: [
      {
        title: 'Load your PDF pages',
        body: 'Drop, select, or paste your PDF document to preview its pages and calculate output sheet counts.',
      },
      {
        title: 'Pick an imposition layout',
        body: 'Choose Saddle-Stitch Booklet (folded brochure order), 2-Up Landscape Spread, or 4-Up Handout Sheet.',
      },
      {
        title: 'Build & print booklet',
        body: 'Click Build Booklet to download landscape A4 sheets ready for double-sided printing and folding.',
      },
    ],
    deepGuide: [
      {
        title: 'What PDF Booklet Does',
        body: 'PDF Booklet imposes your single-page PDF onto landscape A4 sheets (841.89 × 595.28 pt) so you can print compact booklets, brochures, zines, or multi-slide handouts directly from a standard office printer.',
      },
      {
        title: 'Three Imposition Layouts',
        body: 'Saddle-Stitch Booklet pads the total page count to a multiple of 4 and pairs outer-to-inner pages automatically so a folded stack reads sequentially. 2-Up Landscape Spread places two consecutive pages side-by-side. 4-Up Handout Sheet arranges four pages per landscape sheet in a 2×2 grid.',
      },
      {
        title: 'Automatic Sheet Calculation',
        body: 'Both the top identity bar and the settings panel display the exact estimated number of landscape A4 sheets your selected layout will produce.',
      },
      {
        title: 'Smart Scaling & Centering',
        body: 'Source pages are embedded losslessly via pdf-lib `embedPdf`, scaled proportionally to fit cleanly inside each half or quadrant cell, and centered without clipping or distorting aspect ratios.',
      },
      {
        title: 'Printing Tips for Saddle-Stitch',
        body: 'Print the resulting PDF double-sided (duplex) flipping on the short edge. Stack the printed sheets in order, fold once down the center, and staple the spine to finish your booklet.',
      },
      {
        title: 'Private Browser Imposition',
        body: 'Your event programs, zines, training guides, and manuals are imposed purely inside browser memory with zero uploads and zero watermarks.',
      },
    ],
    aToZGuide: [
      { area: 'Input & Dropzone', details: 'Single-PDF dropzone supporting click, drag-and-drop, and paste (.pdf).' },
      { area: 'Top Identity Bar', details: 'Shows filename, source page count, size, estimated output Sheets count, and Build Booklet CTA.' },
      { area: 'Saddle-Stitch Booklet Mode', details: 'Pads to multiple of 4 and pairs pages (last/first, second/second-to-last, etc.) for folding.' },
      { area: '2-Up Landscape Spread', details: 'Places 2 sequential pages side-by-side per landscape A4 sheet.' },
      { area: '4-Up Handout Sheet', details: 'Places 4 sequential pages per landscape A4 sheet in a 2×2 grid with clean padding.' },
      { area: 'Output Sheet Estimate', details: 'Updates live in both header metadata and settings rail as you change layout.' },
      { area: 'Output Quality & Format', details: 'Vector PDF embedding via pdf-lib on A4 landscape (841.89 × 595.28 pt); saves `<name>-<mode>.pdf`.' },
    ],
    features: [
      { title: 'True Saddle-Stitch Pairing', body: 'Automatically calculates fold order and pads blank trailing slots cleanly.' },
      { title: '2-Up & 4-Up Handout Modes', body: 'Save paper with clean side-by-side spreads or 2×2 lecture handout sheets.' },
      { title: 'Live Sheet Estimate', body: 'Know exactly how many landscape A4 sheets your printer will use before saving.' },
      { title: 'Vector-Sharp Embedding', body: 'Embeds original PDF pages directly without rasterizing text or graphics.' },
    ],
    specs: [
      { label: 'Input Format', value: 'Single PDF (.pdf)' },
      { label: 'Output Sheet Size', value: 'Landscape A4 (841.89 × 595.28 pt)' },
      { label: 'Imposition Modes', value: 'Saddle-Stitch · 2-Up · 4-Up' },
      { label: 'Quality Mode', value: 'Vector page embedding (pdf-lib)' },
      { label: 'Processing', value: '100% client-side in browser' },
    ],
    useCases: [
      'Printing folded church bulletins, event programs, or wedding itineraries',
      'Creating pocket zines, manuals, or study booklets on a home duplex printer',
      'Condensing 40-page slide decks onto 10 compact 4-Up handout sheets',
      'Proofing side-by-side facing spreads before sending to a print shop',
    ],
    faqs: [
      { q: 'Which duplex setting should I pick when printing a Saddle-Stitch booklet?', a: 'Choose double-sided printing and set "Flip on Short Edge" so the front and back of each folded spread align right-side up.' },
      { q: 'What happens if my PDF does not have a multiple of 4 pages?', a: 'Saddle-Stitch mode automatically pads the remaining inner slots with clean blank spaces so every fold stays in exact reading order.' },
      { q: 'Is the text kept sharp and searchable?', a: 'Yes. Original PDF pages are embedded losslessly via pdf-lib `embedPdf` rather than rasterized.' },
      { q: 'Can I preview individual pages before building?', a: 'Yes. Rendered page thumbnails display across the studio stage as soon as you load your PDF.' },
    ],
  },
};
