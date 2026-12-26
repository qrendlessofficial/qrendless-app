/**
 * PDF_DEEP_GUIDE — per-tool content for the ToolDeepGuide block.
 * ─────────────────────────────────────────────────────────────────────────────
 * Owner request (SEO / low-value-content fix): six structured sections rendered
 * ABOVE the existing "Complete A-to-Z Guide" on PDF tool landing pages only.
 *
 * Facts are sourced from each page's own schema featureList and FAQ answers
 * (limits, formats, library mechanics) so the marketing copy stays 100%
 * consistent with what the tool actually does. No content is duplicated from
 * the guide articles — this file covers capability, reasons, features, real
 * user issues, fixes and internals; the guide covers long-form how-to.
 */

import type { DeepGuideContent } from '@/components/shared/ToolDeepGuide';

export const PDF_DEEP_GUIDE: Record<string, DeepGuideContent> = {
  /* ── /pdf-merger/ ─────────────────────────────────────────────────────── */
  '/pdf-merger/': {
    slug: '/pdf-merger/',
    toolName: 'PDF Merger',
    taskNoun: 'Merging PDF Files',
    whatIs: [
      'The PDF Merger is a free browser tool that combines two or more PDF files into one single PDF. You add every file you want to join, check the numbered order of the file cards, and click one button — the tool copies every page from every file into a fresh combined PDF in that exact order and hands you one download.',
      'The merged PDF keeps the full page count of all sources added together, and every page is copied as-is: same text, same fonts, same images. It runs on any device with a browser — phone, tablet, or desktop — and because the whole job happens locally with pdf-lib, your files never touch a server.',
    ],
    whyUse: [
      { title: 'Numbered merge order.', desc: 'Each file card shows its position, so you always know which file lands first, second, and last before you merge.' },
      { title: 'No quality loss.', desc: 'Pages are copied as-is — no re-render, no recompression — so text, fonts, and images come out exactly as they went in.' },
      { title: 'Handles big batches.', desc: 'Drop 2, 10, or 50 PDFs in one go; each file can be up to 100 MB with a 300 MB combined batch guard that protects your browser from memory crashes.' },
      { title: 'Private by design.', desc: 'Nothing is uploaded. The merge runs inside your browser with pdf-lib, so contracts and client work never leave your device.' },
      { title: 'Free and unlimited.', desc: 'No signup, no watermark, no daily cap. Merge as many times as you want, forever.' },
    ],
    features: [
      { title: 'Multi-file drop zone', desc: 'Add many PDFs at once by drag-drop, file picker, or paste from clipboard with Ctrl/Cmd + V.' },
      { title: 'Numbered file cards', desc: 'Every file shows a thumbnail, filename, page count, and its merge position in the list.' },
      { title: 'Reorder and remove', desc: 'Move files up or down, or delete any file with the X button — the numbering updates instantly.' },
      { title: 'Live page and size totals', desc: 'See the combined page count and file size before you commit to the merge.' },
      { title: 'One-click combine', desc: 'A single Merge button builds the combined PDF, with a progress indicator during the job.' },
      { title: 'Instant download', desc: 'Review the result size and page count on the result card, then download the merged PDF or start over.' },
    ],
    issues: [
      { issue: 'Files merge in the wrong order', detail: 'Most online mergers combine files in the order you happen to pick them, which is rarely the order you need — covers end up last and signature pages in the middle.', fix: 'files merge in the order shown on the numbered cards, and you can reorder or remove files until the sequence is exactly right before you click Merge.' },
      { issue: 'Privacy fears with sensitive documents', detail: 'Typical merger sites upload your PDFs to a server for processing. Contracts, medical records, and financial statements should never be handed to a stranger’s server.', fix: 'everything runs locally with pdf-lib — there is no upload step at all, so sensitive files stay on your device from start to finish.' },
      { issue: 'Quality drop after merging', detail: 'Some tools re-render or recompress pages while merging, leaving you with blurry scans and fuzzy text in the combined file.', fix: 'the merger copies pages as-is into the new PDF, so there is no recompression and zero visible quality loss.' },
      { issue: 'Batch limits and paywalls', detail: 'Free tiers often cap you at two or three files per merge, stamp a watermark on the result, or demand an account for anything bigger.', fix: 'there are no file-count caps, no watermarks, and no signup — the real limit is your device memory, guarded by a clear 100 MB per file / 300 MB per batch rule.' },
      { issue: 'Clunky desktop software', detail: 'Installing a PDF suite for one merge means installers, trial popups, and updates for a job that takes ten seconds.', fix: 'the tool opens in any browser on any device — add files, click Merge, download. Nothing to install, nothing to update.' },
    ],
    behindScenes: [
      'When you click Merge, the tool creates a brand-new empty PDF document in memory with pdf-lib, then loops through your file cards in the numbered order. For each file it loads the source PDF, walks through every page, and copies that page object into the new document with copyPages() — an operation that clones the page as-is instead of re-rendering it, which is why quality never drops.',
      'Once every page is copied, pdf-lib saves the combined document as a single PDF bytes buffer and the tool offers it as a download. The original files are never modified, and because every step is JavaScript running in your tab, no byte of your data ever crosses the network.',
    ],
  },

  /* ── /pdf-to-html/ ────────────────────────────────────────────────────── */
  '/pdf-to-html/': {
    slug: '/pdf-to-html/',
    toolName: 'PDF to HTML Converter',
    taskNoun: 'Converting PDFs to HTML',
    whatIs: [
      'The PDF to HTML Converter extracts the text from every page of a PDF and rebuilds each page as a clean HTML section, delivered as one .html file with all pages in order. It is the fastest way to take a fixed-layout PDF and get web-ready text you can paste into a CMS, an email, or an editor.',
      'Before you download anything, the tool shows a preview of the extracted text so you can confirm the conversion quality. The whole extraction runs in your browser with pdf.js — the PDF is never uploaded anywhere.',
    ],
    whyUse: [
      { title: 'Web-ready output.', desc: 'Every page becomes a clean HTML section with paragraph and line breaks preserved where the PDF has them.' },
      { title: 'Preview before download.', desc: 'Check the extracted text on screen first — no blind downloads and no re-runs.' },
      { title: 'One file, all pages.', desc: 'The output is a single HTML file containing every page in reading order, ready to open or paste.' },
      { title: 'No size games.', desc: 'Works on any PDF size without artificial free-tier caps.' },
      { title: 'Private extraction.', desc: 'Runs with pdf.js in your browser — confidential PDFs never leave your device.' },
    ],
    features: [
      { title: 'Full-document text extraction', desc: 'Reads the text layer of every page, including multi-page reports and scanned text layers.' },
      { title: 'Per-page HTML sections', desc: 'Rebuilds each PDF page as its own HTML section so the web version follows the document structure.' },
      { title: 'Text preview panel', desc: 'Shows the extracted content before download so you can spot issues instantly.' },
      { title: 'Break preservation', desc: 'Keeps paragraph and line breaks wherever the PDF text layer provides them.' },
      { title: 'Single-file output', desc: 'Produces one .html file in reading order — no page-by-page downloads to stitch together.' },
      { title: 'Browser-only pipeline', desc: 'Uses pdf.js entirely client-side; no server upload, no signup, no watermark.' },
    ],
    issues: [
      { issue: 'Copy-paste from a PDF produces garbage', detail: 'Selecting text in a PDF viewer often returns broken lines, lost paragraphs, and scrambled reading order — especially in multi-column layouts.', fix: 'the converter reads the structured text layer page by page with pdf.js and rebuilds paragraphs and line breaks, giving you clean HTML instead of shredded clipboard text.' },
      { issue: 'Converters demand uploads of confidential files', detail: 'Most online converters push your PDF to a server, which is a non-starter for internal documents and contracts.', fix: 'conversion runs fully in your browser with pdf.js; the file never leaves your device.' },
      { issue: 'Free converters cap pages or add watermarks', detail: 'Paywalled page limits and stamped watermarks make free converters useless for real documents.', fix: 'no page caps, no watermarks, no signup — every page of any size PDF converts free.' },
      { issue: 'Output loses reading order', detail: 'Some tools jumble the extracted text so headings and paragraphs land out of sequence.', fix: 'pages are processed in document order and each page becomes one HTML section, preserving the reading flow.' },
      { issue: 'No way to check quality before committing', detail: 'Blind downloads force you to convert, open, find defects, and convert again.', fix: 'the built-in preview shows the extracted text before you download, so you verify quality in one pass.' },
    ],
    behindScenes: [
      'The tool loads your PDF with pdf.js and calls getTextContent() on every page, which returns each text item with its position on the page. It then groups items into lines, joins lines into paragraphs where the layout suggests it, and wraps each page’s content in a clean HTML section.',
      'All sections are assembled in page order into one HTML document shown in the preview panel. When you click download, the same string is saved as a .html file. The PDF itself is only read — never modified, never transmitted.',
    ],
  },

  /* ── /pdf-to-jpg/ ─────────────────────────────────────────────────────── */
  '/pdf-to-jpg/': {
    slug: '/pdf-to-jpg/',
    toolName: 'PDF to JPG Converter',
    taskNoun: 'Converting PDFs to JPG Images',
    whatIs: [
      'The PDF to JPG Converter renders every page of your PDF as a JPG or PNG image, with control over image quality (50% to 100%) and render scale (1x to 3x) for sharper output. All converted images come back as live thumbnails and download as one bundled ZIP, so a 40-page PDF becomes 40 ready-to-use images in one click.',
      'Rendering uses pdf.js and HTML Canvas entirely inside your browser — the PDF never leaves your device, and there are no page caps, watermarks, or signups.',
    ],
    whyUse: [
      { title: 'JPG or PNG output.', desc: 'Pick the right format per job — JPG for photos and sharing, PNG for crisp text and screenshots.' },
      { title: 'Quality and scale controls.', desc: 'Dial quality from 50% to 100% and render at 1x to 3x scale for extra-sharp images.' },
      { title: 'One ZIP for everything.', desc: 'Every page lands in a single ZIP archive — no saving 40 images by hand.' },
      { title: 'Live thumbnails.', desc: 'See each converted page immediately to confirm the render before downloading.' },
      { title: 'Local rendering.', desc: 'pdf.js + Canvas run in your tab, so confidential pages are never uploaded.' },
    ],
    features: [
      { title: 'Every page converted', desc: 'Renders all pages of the PDF — no page limits on any document size.' },
      { title: 'JPG / PNG toggle', desc: 'Choose the image format that fits the job before converting.' },
      { title: 'Quality slider (50–100%)', desc: 'Trade file size against compression artifacts with one control.' },
      { title: 'Render scale 1x–3x', desc: 'Upscale the render resolution for sharper text and finer detail.' },
      { title: 'ZIP bundle download', desc: 'All images download as one archive with pages named in order.' },
      { title: 'Instant thumbnails', desc: 'Preview every rendered page right in the results grid.' },
    ],
    issues: [
      { issue: 'Blurry page images', detail: 'Converters that render at screen resolution produce fuzzy, unreadable text when you zoom or print the image.', fix: 'the render scale control goes up to 3x, producing high-resolution images where small text stays sharp.' },
      { issue: 'Huge JPEG artifacts', detail: 'Aggressive default compression ruins scanned documents with blocking artifacts around text.', fix: 'the quality slider runs from 50% to 100%, so you choose exactly how clean the output looks.' },
      { issue: 'Saving dozens of images by hand', detail: 'Tools that make you download each page image one at a time turn a 30-page job into 30 clicks.', fix: 'every page is bundled into one ZIP download, named in page order.' },
      { issue: 'Upload requirements for private PDFs', detail: 'Server-side converters mean confidential pages sit on someone else’s machine.', fix: 'rendering happens in your browser with Canvas — nothing is uploaded, ever.' },
      { issue: 'Watermarked or capped free tiers', detail: 'Popular converters stamp watermarks or stop at 3 free pages.', fix: 'every page of any PDF converts free, with no watermark and no signup.' },
    ],
    behindScenes: [
      'pdf.js parses the PDF and, for each page, renders the vector content into an HTML Canvas at your chosen scale. The canvas is then encoded to your selected format — JPG at the chosen quality level, or lossless PNG — with toDataURL()/toBlob() at the chosen quality level.',
      'Each encoded image is kept in memory as a thumbnail and accumulated into a ZIP archive with JSZip. When you download, you receive one ZIP containing every page image in document order. The source PDF is only read locally and never transmitted.',
    ],
  },

  /* ── /pdf-reader/ ─────────────────────────────────────────────────────── */
  '/pdf-reader/': {
    slug: '/pdf-reader/',
    toolName: 'PDF Reader',
    taskNoun: 'Reading Long PDFs',
    whatIs: [
      'The PDF Reader is a comfortable, distraction-free reading environment for PDFs in your browser. It supports continuous scroll for flowing documents, single-page mode for form-like files, and a book-style two-page spread for double-page layouts — plus four reading themes (light, sepia, dark, and night) tuned for long sessions.',
      'Beyond reading, it adds the tools readers actually need: a clickable table of contents built from the PDF outline, hands-free auto-scroll with speed control, a reading progress bar, fit-width zoom, keyboard navigation, and printing through your browser’s print dialog.',
    ],
    whyUse: [
      { title: 'Built for long sessions.', desc: 'Sepia and night themes plus smooth continuous scroll keep 200-page documents easy on the eyes.' },
      { title: 'Auto-scroll reading.', desc: 'Hands-free scrolling with speed control lets you read long documents without touching the mouse.' },
      { title: 'Navigate by outline.', desc: 'The clickable table of contents jumps straight to any chapter in PDFs that have bookmarks.' },
      { title: 'Track your progress.', desc: 'A progress bar shows exactly how far you are through the document at all times.' },
      { title: 'Private reading.', desc: 'The PDF opens locally with pdf.js — nothing is uploaded, so confidential documents stay on your device.' },
    ],
    features: [
      { title: 'Three reading layouts', desc: 'Continuous scroll, single page, and two-page book spread — switch anytime.' },
      { title: 'Four themes', desc: 'Light, sepia, dark, and night modes for daytime and late-night reading.' },
      { title: 'Clickable table of contents', desc: 'Opens the PDF outline and jumps to any section with one click.' },
      { title: 'Auto-scroll with speed control', desc: 'Hands-free reading at the pace you set, adjustable on the fly.' },
      { title: 'Progress bar and zoom', desc: 'See reading progress and zoom to fit-width or step in and out.' },
      { title: 'Keyboard navigation and print', desc: 'Arrow-key page turns plus browser print support for hard copies.' },
    ],
    issues: [
      { issue: 'Eye strain in default viewers', detail: 'Desktop PDF viewers open documents on harsh white backgrounds that tire your eyes during long reads.', fix: 'four reading themes — light, sepia, dark, and night — let you match the page to your environment instantly.' },
      { issue: 'Losing your place in long documents', detail: 'Scrolling through a 200-page report means constantly losing track of where you stopped.', fix: 'the reading progress bar and continuous scroll layout keep your position visible and stable at all times.' },
      { issue: 'No chapter navigation', detail: 'Many viewers bury or ignore the PDF outline, forcing you to scroll-hunt for sections.', fix: 'the reader builds a clickable table of contents from the PDF outline — one click jumps to any chapter.' },
      { issue: 'Tiring page-by-page clicking', detail: 'Reading hands-free is impossible in viewers that require a click or key press per page.', fix: 'auto-scroll moves the document at your chosen speed so you can read without touching a control.' },
      { issue: 'Upload requirements from web readers', detail: 'Some online readers proxy your file through their servers to stream it back.', fix: 'this reader loads the PDF locally with pdf.js — the document never leaves your browser.' },
    ],
    behindScenes: [
      'The reader uses pdf.js to parse the document and render each page to canvas. Continuous scroll keeps a virtual window of rendered pages above and below the viewport so even 500-page files scroll smoothly; single-page and book-spread modes reuse the same renderer with different layout containers.',
      'The table of contents is read from the PDF outline (getOutline()), and each entry maps to its destination page. Auto-scroll applies requestAnimationFrame-based scrolling at your chosen speed, and the progress bar is computed from scroll position against total rendered height — all locally, with no network calls after the file is opened.',
    ],
  },

  /* ── /pdf-unlock/ ─────────────────────────────────────────────────────── */
  '/pdf-unlock/': {
    slug: '/pdf-unlock/',
    toolName: 'PDF Unlocker',
    taskNoun: 'Unlocking PDF Files',
    whatIs: [
      'The PDF Unlocker removes password restrictions from a PDF you own so you can edit, copy, and print it freely. It is built for the common case where a PDF opens fine but blocks editing, copying, or printing with an owner password — the tool re-saves the file without the encryption dictionary, producing a clean unrestricted copy.',
      'It loads the document with pdf-lib’s ignoreEncryption option and re-saves it without the /Encrypt dictionary, entirely inside your browser. Files you cannot open without typing a password first (user-password protected) are out of scope — remove that password in your reader, then process the copy here.',
    ],
    whyUse: [
      { title: 'Frees editing, copying, and printing.', desc: 'Removes owner-password restrictions that block you from working with your own document.' },
      { title: 'One-step re-save.', desc: 'The tool rewrites the PDF without its encryption dictionary — no quality loss, no re-render.' },
      { title: 'Private and local.', desc: 'Runs with pdf-lib in your browser; the file never touches a server.' },
      { title: 'No install needed.', desc: 'No desktop cracking tools or command-line utilities — one drop, one download.' },
      { title: 'Free forever.', desc: 'No signup, no watermark, no per-file charges.' },
    ],
    features: [
      { title: 'Password removal', desc: 'Strips the /Encrypt dictionary from the PDF structure so viewers stop treating it as locked.' },
      { title: 'Owner-restriction removal', desc: 'Clears print, copy, and edit restrictions set by an owner password.' },
      { title: 'ignoreEncryption loading', desc: 'Opens previously encrypted PDFs that would fail in ordinary editors.' },
      { title: 'As-is content preservation', desc: 'Pages are re-saved unchanged — text, fonts, and images stay identical.' },
      { title: 'Browser-only processing', desc: 'Everything happens locally with pdf-lib; no upload, no server.' },
      { title: 'Instant download', desc: 'The unlocked copy is ready the moment processing finishes.' },
    ],
    issues: [
      { issue: 'Cannot edit a PDF you own', detail: 'Documents you created or received legitimately often carry owner restrictions that grey out editing and copying in every tool you try.', fix: 'the unlocker re-saves the file without its encryption dictionary, so all restrictions are gone in the downloaded copy.' },
      { issue: 'Copy-paste blocked', detail: 'Owner-locked PDFs refuse to let you select or copy text for quoting or reuse.', fix: 'after unlocking, the text layer behaves like any normal PDF — select, copy, and quote freely.' },
      { issue: 'Printing disabled', detail: 'Some distributed PDFs forbid printing even for legitimate owners.', fix: 'the unlocked file prints normally from any viewer because the restriction flags are removed at the file level.' },
      { issue: 'Desktop unlock tools are heavy or shady', detail: 'Typical unlockers mean installing questionable software or uploading the file to an unknown server.', fix: 'the tool runs in your browser with pdf-lib — nothing is installed and nothing is uploaded.' },
      { issue: 'Unclear limits', detail: 'Many services promise "unlock" but fail silently on encrypted files.', fix: 'the tool is explicit about scope: owner-password restrictions are removed; files that need a password just to open should first be re-saved without that password in your reader.' },
    ],
    behindScenes: [
      'pdf-lib opens the document with the ignoreEncryption flag, which skips the encryption check that would normally reject the file. The tool then serializes the document fresh — writing the page tree, content streams, and metadata back out without the /Encrypt dictionary.',
      'The result is a standard, restriction-free PDF whose page content is byte-for-byte the same material as the original; nothing is re-rendered or recompressed. Because both steps are pure JavaScript in your tab, the document never leaves your device.',
    ],
  },

  /* ── /html-to-pdf/ ────────────────────────────────────────────────────── */
  '/html-to-pdf/': {
    slug: '/html-to-pdf/',
    toolName: 'HTML to PDF Converter',
    taskNoun: 'Converting HTML to PDF',
    whatIs: [
      'The HTML to PDF Converter turns HTML markup — or a live web page fetched by URL — into a downloadable PDF. Paste your own HTML code or enter a URL, choose page size (A4, Letter, Legal), orientation (portrait or landscape), and margin (none, small, or big), and the tool produces a paginated PDF with automatic page breaks for long content.',
      'The conversion runs in your browser with jsPDF, so no code or page content is sent to a server. It is the quickest path from markup, notes, or a web article to a clean, shareable PDF document.',
    ],
    whyUse: [
      { title: 'Two input modes.', desc: 'Paste raw HTML for full control, or fetch a URL to convert a live web page.' },
      { title: 'Real page setup.', desc: 'A4, Letter, or Legal paper in portrait or landscape with none, small, or big margins.' },
      { title: 'Automatic page breaks.', desc: 'Long content flows across pages cleanly — no manual slicing.' },
      { title: 'Local conversion.', desc: 'jsPDF builds the PDF in your browser; your HTML and URLs stay on your device.' },
      { title: 'Free and instant.', desc: 'No signup, no watermark, no conversion limits.' },
    ],
    features: [
      { title: 'HTML paste mode', desc: 'Convert any HTML snippet or full document you type or paste into the editor.' },
      { title: 'URL fetch mode', desc: 'Enter a web page address and the tool fetches the page for conversion.' },
      { title: 'Page size picker', desc: 'A4, Letter, or Legal — matching standard office paper.' },
      { title: 'Orientation control', desc: 'Portrait or landscape to fit wide tables or tall articles.' },
      { title: 'Margin presets', desc: 'None, small, or big margins to control the printable area.' },
      { title: 'Auto pagination', desc: 'Content longer than one page breaks automatically at page boundaries.' },
    ],
    issues: [
      { issue: 'Browser print-to-PDF ruins layout', detail: 'Using the browser’s print dialog gives you headers, footers, and unpredictable margins you cannot fully control.', fix: 'the converter exposes explicit page size, orientation, and margin presets, so the output geometry is decided by you — not the print engine.' },
      { issue: 'Long content cuts off mid-page', detail: 'Naive converters screenshot a single viewport and chop the rest of the content away.', fix: 'automatic page breaks flow long content across as many pages as needed.' },
      { issue: 'Server-side converters leak your content', detail: 'Web services that render HTML on their servers see everything you paste — including internal or draft material.', fix: 'jsPDF builds the document locally; your markup and fetched pages never leave the browser.' },
      { issue: 'Wrong paper size for the job', detail: 'Tools locked to one page size force awkward scaling when you need Letter or Legal.', fix: 'choose A4, Letter, or Legal plus portrait or landscape before converting.' },
      { issue: 'Watermarks and signup walls', detail: 'Free tiers of popular converters stamp branding or gate downloads behind accounts.', fix: 'clean PDFs every time — no watermark, no account, no limits.' },
    ],
    behindScenes: [
      'For paste mode, the tool hands your markup to jsPDF’s html renderer, which lays the content out on a virtual page canvas at the chosen size, orientation, and margins, inserting page breaks as content overflows each page. For URL mode, the target page is fetched first and the same pipeline renders it.',
      'jsPDF then serializes the laid-out pages into a PDF byte stream which the tool offers as a download. Every stage — fetch, layout, serialization — happens in browser JavaScript, so nothing is transmitted to a conversion server.',
    ],
  },

  /* ── /pdf-compare/ ────────────────────────────────────────────────────── */
  '/pdf-compare/': {
    slug: '/pdf-compare/',
    toolName: 'PDF Compare Tool',
    taskNoun: 'Comparing PDF Files',
    whatIs: [
      'The PDF Compare Tool takes two PDFs, extracts the text of every page from each, and shows a page-by-page line-level diff. Added lines are green, removed lines are red, and unchanged lines stay gray — with a live count of added, removed, and unchanged lines so you can gauge the change at a glance.',
      'The comparison runs in your browser using pdf.js for extraction and an LCS (longest common subsequence) diff for clean results, and you can download the full comparison as an HTML report. Nothing is uploaded to any server.',
    ],
    whyUse: [
      { title: 'True line-level diffing.', desc: 'An LCS algorithm aligns matching lines, so the diff shows real edits — not noise.' },
      { title: 'Color-coded results.', desc: 'Green for added, red for removed, gray for unchanged — readable at a glance.' },
      { title: 'Page-by-page structure.', desc: 'Differences are grouped per page so you know exactly where each change lives.' },
      { title: 'Downloadable report.', desc: 'Export the full comparison as an HTML file for records and reviews.' },
      { title: 'Confidential-safe.', desc: 'Both documents are parsed locally — contracts never leave your device.' },
    ],
    features: [
      { title: 'Two-PDF side-by-side compare', desc: 'Drop two versions of a document and diff them in one pass.' },
      { title: 'Full-text extraction', desc: 'pdf.js reads the text layer of every page in both documents.' },
      { title: 'Line-level LCS diff', desc: 'Aligns common lines and isolates the true insertions and deletions.' },
      { title: 'Change counters', desc: 'Live totals for added, removed, and unchanged lines.' },
      { title: 'HTML report export', desc: 'Download the color-coded comparison as a standalone report file.' },
      { title: 'Local-only processing', desc: 'No signup, no upload — both PDFs stay in your browser.' },
    ],
    issues: [
      { issue: 'Eyeballing two versions misses edits', detail: 'Reading two contracts side by side by eye reliably misses single-word changes that carry legal weight.', fix: 'the line-level diff flags every insertion and deletion automatically, down to individual lines.' },
      { issue: 'Word processors choke on PDFs', detail: 'Word and Docs cannot open two PDFs for a tracked-changes comparison at all.', fix: 'both PDFs are extracted with pdf.js and diffed directly — no intermediate conversion needed.' },
      { issue: 'Naive diffs drown you in noise', detail: 'Simple text tools show every line as changed because they cannot align the two documents.', fix: 'the LCS algorithm aligns matching content first, so only genuine edits are highlighted.' },
      { issue: 'You cannot prove what changed', detail: 'Reviewers often need a shareable record of the differences for sign-off.', fix: 'download the comparison as an HTML report with the full color-coded diff for your records.' },
      { issue: 'Uploading sensitive contracts to diff sites', detail: 'Online diff tools require sending both documents to a server — unacceptable for legal work.', fix: 'extraction and diffing run entirely in your browser; neither PDF is ever uploaded.' },
    ],
    behindScenes: [
      'The tool opens both PDFs with pdf.js and calls getTextContent() on every page of each, rebuilding line structure from the text items and their positions. The two line arrays are then aligned with a longest-common-subsequence pass, which marks lines that exist only in the second document as additions (green) and lines only in the first as removals (red).',
      'Results are grouped page by page with running counters, and the whole diff is serialized into a self-contained HTML report you can download. All of this is local JavaScript — no document content ever touches the network.',
    ],
  },

  /* ── /pdf-page-remover/ ───────────────────────────────────────────────── */
  '/pdf-page-remover/': {
    slug: '/pdf-page-remover/',
    toolName: 'PDF Page Remover',
    taskNoun: 'Deleting PDF Pages',
    whatIs: [
      'The PDF Page Remover deletes one or many pages from a PDF while keeping the rest in perfect order. Every page shows as a thumbnail; click the pages you want gone, mark them, and the tool rebuilds the PDF without them using pdf-lib — page content, fonts, and images untouched.',
      'It runs entirely in your browser on any PDF size, with no signup, no watermark, and no server upload — the quickest way to strip blank pages, scans, or confidential sections from a document.',
    ],
    whyUse: [
      { title: 'Visual page selection.', desc: 'Thumbnails let you see each page before deleting — no guessing by page number.' },
      { title: 'Delete many at once.', desc: 'Mark one page or fifty; the tool rebuilds the document without them in one pass.' },
      { title: 'Order preserved.', desc: 'Remaining pages keep their original sequence — nothing shifts or reflows.' },
      { title: 'Content untouched.', desc: 'pdf-lib copies surviving pages as-is, so text and images stay identical.' },
      { title: 'Local and free.', desc: 'Browser-only processing with no caps, watermarks, or signup.' },
    ],
    features: [
      { title: 'Thumbnail page grid', desc: 'Every page renders as a thumbnail so you delete by sight, not by number.' },
      { title: 'Click-to-mark removal', desc: 'Click pages to mark them for deletion; click again to unmark.' },
      { title: 'Multi-page delete', desc: 'Remove any number of pages in a single operation.' },
      { title: 'Order-safe rebuild', desc: 'Remaining pages keep their exact original order in the new PDF.' },
      { title: 'Any-size support', desc: 'Works on any PDF size without artificial limits.' },
      { title: 'Instant result download', desc: 'The rebuilt PDF downloads the moment processing completes.' },
    ],
    issues: [
      { issue: 'Viewer "delete page" features are locked', detail: 'Many free PDF viewers hide page deletion behind paid tiers or cannot delete ranges at all.', fix: 'the tool deletes any number of pages free, with no account or upgrade prompts.' },
      { issue: 'Deleting by page number deletes the wrong page', detail: 'Typing page numbers blind into a tool frequently removes the page next to the one you meant.', fix: 'thumbnail previews show every page, so you mark the exact pages you can see.' },
      { issue: 'Remaining pages get reordered or re-encoded', detail: 'Some tools rebuild the whole document and shift content or degrade quality.', fix: 'pdf-lib copies surviving pages as-is, preserving order and quality exactly.' },
      { issue: 'Sensitive pages must never be uploaded', detail: 'Uploading a document to delete pages from it defeats the purpose of removing sensitive content.', fix: 'everything is local — the PDF is parsed and rebuilt in your browser.' },
      { issue: 'Scanning software adds junk pages', detail: 'Scanners append blank or misfeed pages that need stripping before sharing.', fix: 'spot the junk pages in the thumbnail grid and remove them in one click.' },
    ],
    behindScenes: [
      'The tool renders each page to a thumbnail with pdf.js so you can see what you are deleting. When you confirm, pdf-lib loads the document and builds a new PDF that copies every page except the marked ones, in their original order, using copyPages().',
      'The rebuilt document is saved to a new byte buffer and offered for download. The original file remains untouched on your device, and no data is transmitted at any point.',
    ],
  },

  /* ── /pdf-rotator/ ────────────────────────────────────────────────────── */
  '/pdf-rotator/': {
    slug: '/pdf-rotator/',
    toolName: 'PDF Rotator',
    taskNoun: 'Rotating PDF Pages',
    whatIs: [
      'The PDF Rotator turns pages permanently — rotate every page with one click, or target specific pages like 1, 3, 5-7, with 90° clockwise, 90° counterclockwise, or 180° options. Thumbnails let you preview each page before rotating, and the rotation is saved into the PDF structure itself, so every viewer shows it correctly afterwards.',
      'Powered by pdf-lib entirely in your browser: no signup, no watermark, no upload, and no page-count limits on any PDF size.',
    ],
    whyUse: [
      { title: 'Permanent rotation.', desc: 'Rotation is written into the PDF — it survives every viewer, printer, and re-share.' },
      { title: 'All pages or a range.', desc: 'Rotate everything at once or target pages like 1, 3, 5-7 with the range picker.' },
      { title: 'Three angles.', desc: '90° clockwise, 90° counterclockwise, or a full 180° flip.' },
      { title: 'Visual preview.', desc: 'Thumbnails show each page before and after so you rotate with confidence.' },
      { title: 'Local and unlimited.', desc: 'Browser-only pdf-lib processing — free, private, no caps.' },
    ],
    features: [
      { title: 'Rotate-all button', desc: 'One click turns every page in the document.' },
      { title: 'Per-page range picker', desc: 'Target exact pages, e.g. 1, 3, 5-7, leaving the rest untouched.' },
      { title: '90° / 180° / 270° support', desc: 'Clockwise, counterclockwise, or upside-down correction.' },
      { title: 'Thumbnail preview', desc: 'See pages before rotating to confirm the targets.' },
      { title: 'Saved-in-file rotation', desc: 'Rotation persists in the PDF page tree, not just the current view.' },
      { title: 'No re-render', desc: 'Content streams are untouched — rotation is metadata-level, so quality is identical.' },
    ],
    issues: [
      { issue: 'Scans come in sideways', detail: 'Scanners and phone cameras produce landscape pages inside a portrait document that every reader shows sideways.', fix: 'rotate all pages 90° in one click — or just the affected pages by range — and the fix is permanent.' },
      { issue: 'Viewer rotation is not real rotation', detail: 'Rotating in a viewer only changes the display; the saved file still opens sideways for everyone else.', fix: 'the rotator writes the rotation into the PDF page tree, so every viewer and printer sees the corrected orientation.' },
      { issue: 'Mixed orientation in one document', detail: 'Some pages need turning while others are already correct — bulk tools fix all or nothing.', fix: 'the per-page range picker rotates exactly the pages you list, like 1, 3, 5-7.' },
      { issue: 'Rotation tools reduce quality', detail: 'Tools that re-render pages to rotate them introduce blur and recompression artifacts.', fix: 'rotation is applied at the page-structure level with pdf-lib — content streams are untouched, so quality is bit-identical.' },
      { issue: 'Uploading scans to fix orientation', detail: 'Online rotators demand an upload for a one-flag change.', fix: 'the whole job runs in your browser; the file never leaves your device.' },
    ],
    behindScenes: [
      'Each PDF page carries a /Rotate attribute in the page dictionary that tells viewers how to display it. pdf-lib reads the page tree, and for every target page the tool updates that attribute by the chosen angle (90, 180, or 270 degrees), wrapping modulo 360.',
      'Because rotation is a dictionary value rather than a pixel operation, the process is instant and lossless even on huge scans. The updated document is saved to a new buffer for download while the original stays unmodified on your device.',
    ],
  },

  /* ── /pdf-watermark/ ──────────────────────────────────────────────────── */
  '/pdf-watermark/': {
    slug: '/pdf-watermark/',
    toolName: 'PDF Watermark Tool',
    taskNoun: 'Watermarking PDFs',
    whatIs: [
      'The PDF Watermark Tool stamps text or a logo image onto every page of a PDF — or any custom page range you pick. Control the text, font size, and color, set opacity from 10% to 100%, choose a preset position (center, corner, or edge) or drag the watermark anywhere in the live preview, and rotate it by any angle.',
      'It accepts PNG, JPG, WebP, GIF, BMP, and SVG logo watermarks (PNG keeps its transparency), and previews any page before you commit. Everything runs with pdf-lib in your browser — no signup, no watermark from us, no upload.',
    ],
    whyUse: [
      { title: 'Text or logo watermarks.', desc: 'Stamp a name, status, or brand mark — PNG logos keep their transparency.' },
      { title: 'Live drag placement.', desc: 'Drag the watermark anywhere in the page preview, or snap to center, corner, and edge presets.' },
      { title: 'Fine opacity control.', desc: '10% to 100% opacity so marks stay visible without drowning the content.' },
      { title: 'Any angle.', desc: 'Rotate the watermark by any degree for diagonal stamps or vertical marks.' },
      { title: 'Page-range targeting.', desc: 'Apply to all pages or just the range you choose — skip the cover, mark the body.' },
    ],
    features: [
      { title: 'Text watermark engine', desc: 'Custom text with font size and color controls.' },
      { title: 'Image watermark support', desc: 'PNG, JPG, WebP, GIF, BMP, and SVG logos — PNG transparency preserved.' },
      { title: 'Drag-in-preview positioning', desc: 'Move the watermark freely on a live page preview.' },
      { title: 'Position presets', desc: 'Center, corner, and edge snap points for one-click placement.' },
      { title: 'Opacity and rotation', desc: '10–100% opacity plus any rotation angle.' },
      { title: 'Per-page preview', desc: 'Check any page before applying the stamp to the range.' },
    ],
    issues: [
      { issue: 'Desktop suites overcharge for stamping', detail: 'Commercial PDF suites gate watermarking behind subscriptions for what is a simple overlay operation.', fix: 'the tool applies text or logo watermarks free, with no signup and no watermarks from us.' },
      { issue: 'Watermarks cover the content', detail: 'Opaque default stamps obscure the text underneath and make documents unreadable.', fix: 'opacity control from 10% to 100% lets you lay a subtle mark that stays legible underneath.' },
      { issue: 'Logo transparency is lost', detail: 'Tools that flatten logos onto white boxes ruin brand marks.', fix: 'PNG watermarks keep their alpha channel, so logos composite cleanly onto the page.' },
      { issue: 'Every page gets stamped, including the cover', detail: 'All-pages-only tools force marks onto covers and signature pages where they do not belong.', fix: 'apply to all pages or a custom range — number only the pages you want.' },
      { issue: 'Blind placement', detail: 'Coordinate-only tools force guesswork about where the mark actually lands.', fix: 'the live preview shows the watermark on the real page — drag it into place before you stamp.' },
    ],
    behindScenes: [
      'For text watermarks, pdf-lib embeds the chosen font and calls drawText() on each target page with your size, color, opacity, and computed position and rotation. For image watermarks, the logo is embedded and drawn with drawImage() at the chosen coordinates, scale, and opacity.',
      'The live preview renders a real page with pdf.js and overlays the same drawing parameters, so what you see is exactly what gets stamped. The watermarked document is saved to a fresh buffer for download, and the original file stays untouched on your device.',
    ],
  },

  /* ── /pdf-page-numbers/ ──────────────────────────────────────────────── */
  '/pdf-page-numbers/': {
    slug: '/pdf-page-numbers/',
    toolName: 'PDF Page Number Tool',
    taskNoun: 'Numbering PDF Pages',
    whatIs: [
      'The PDF Page Number Tool stamps page numbers onto a PDF with precise control: nine positions in a 3×3 grid, free drag placement, or Mosaic all-over tiling; margin presets from the page edge; nine numbering formats (1, Page 1, 1 of N, 1/N, Page 1 of N, roman numerals, letters); font sizes from 8 to 144 points; and custom page ranges so you can skip the cover.',
      'It uses pdf-lib entirely in your browser — drop, place, stamp, download. No signup, no watermark, no upload.',
    ],
    whyUse: [
      { title: 'Nine formats.', desc: 'From a bare "1" to "Page 1 of N", roman numerals, and letters — pick the convention your document needs.' },
      { title: 'Flexible placement.', desc: '3×3 grid positions, free drag placement, or Mosaic tiling across the whole page.' },
      { title: 'Range targeting.', desc: 'Number only the pages you pick — skip covers, appendices, or divider sheets.' },
      { title: 'Any text size.', desc: 'Font size from 8 to 144 points, from footnote-subtle to poster-bold.' },
      { title: 'Local stamping.', desc: 'pdf-lib runs in your browser — the document never leaves your device.' },
    ],
    features: [
      { title: '3×3 position grid', desc: 'Nine snap positions for corners, edges, and center.' },
      { title: 'Free drag placement', desc: 'Drag the number anywhere on the live page preview.' },
      { title: 'Mosaic tiling mode', desc: 'Tile the number across the entire page for draft and copy protection.' },
      { title: 'Edge-margin presets', desc: 'None, small, medium, or large distance from the page edge.' },
      { title: 'Nine numbering formats', desc: '1 · Page 1 · 1 of N · 1/N · Page 1 of N · roman numerals · letters.' },
      { title: 'Custom page ranges', desc: 'Stamp only chosen pages — e.g. start numbering from page 2.' },
    ],
    issues: [
      { issue: 'Printers number pages, but the file does not', detail: 'Relying on print settings means the shared digital file still has no page numbers.', fix: 'the numbers are stamped permanently into the PDF itself, so every viewer and printout shows them.' },
      { issue: 'Cover pages get numbered too', detail: 'All-pages tools stamp "1" onto the cover, which looks unprofessional.', fix: 'custom page ranges skip the cover and number only the pages you choose.' },
      { issue: 'Wrong numbering convention', detail: 'Documents often require "Page 1 of N" or roman-numeral front matter — most tools offer just "1".', fix: 'nine formats cover bare numbers, "of N" styles, romans, and letters.' },
      { issue: 'Numbers land in the wrong spot', detail: 'Fixed-position tools place numbers where they collide with footers or binding margins.', fix: 'the 3×3 grid, drag placement, and margin presets put the number exactly where your layout needs it.' },
      { issue: 'Upload requirements for confidential documents', detail: 'Online numbering services require uploading the document to a server.', fix: 'stamping runs locally with pdf-lib — nothing is uploaded.' },
    ],
    behindScenes: [
      'pdf-lib loads the document and, for every target page, calls drawText() with the formatted number for that page index in your chosen font size at the computed coordinates — grid position, dragged position, or mosaic tiles are all converted to X/Y coordinates relative to the page size and margin preset.',
      'Formatting ("Page 3 of 12", roman numerals, letters) is computed per page before drawing, so ranges and skipped covers number correctly. The stamped document is saved to a new buffer for download; the original file is never modified or uploaded.',
    ],
  },

  /* ── /jpg-to-pdf/ ─────────────────────────────────────────────────────── */
  '/jpg-to-pdf/': {
    slug: '/jpg-to-pdf/',
    toolName: 'JPG to PDF Converter',
    taskNoun: 'Turning Images Into a PDF',
    whatIs: [
      'The JPG to PDF Converter combines many JPG, PNG, and WebP images into one PDF. Drag to reorder the images, remove any with one click, and choose the page setup — A4, Letter, or fit-to-image page size, auto/portrait/landscape orientation, and none, small, or big margins. Every image is embedded at its native resolution, so photos stay sharp.',
      'It is the standard tool for turning photo sets, scans, and screenshots into one shareable document, built with pdf-lib entirely in your browser — no signup, no watermark, no upload.',
    ],
    whyUse: [
      { title: 'One PDF from many images.', desc: 'Combine a whole folder of JPG, PNG, and WebP files into a single document.' },
      { title: 'Drag-and-drop ordering.', desc: 'Arrange the page sequence by dragging thumbnails; remove any image with one click.' },
      { title: 'Real page control.', desc: 'A4 or Letter pages, fit-to-image sizing, orientation, and margin presets.' },
      { title: 'Native sharpness.', desc: 'Images embed at full resolution — no downsampling or recompression artifacts.' },
      { title: 'Local conversion.', desc: 'pdf-lib builds the PDF in your browser; photos stay on your device.' },
    ],
    features: [
      { title: 'Multi-format input', desc: 'Accepts JPG, PNG, and WebP images in one batch.' },
      { title: 'Drag reorder', desc: 'Rearrange thumbnails to set the exact page order.' },
      { title: 'One-click remove', desc: 'Delete any image from the list before building the PDF.' },
      { title: 'Page size presets', desc: 'A4, Letter, or fit-to-image pages.' },
      { title: 'Orientation and margins', desc: 'Auto, portrait, or landscape with none, small, or big margins.' },
      { title: 'Lossless embedding', desc: 'Each image stays sharp at its native size inside the PDF.' },
    ],
    issues: [
      { issue: 'Email photo limits', detail: 'Email clients choke on 30 separate photo attachments — and recipients lose the order.', fix: 'combine the whole set into one ordered PDF that attaches and opens as a single file.' },
      { issue: 'Converters shrink your photos', detail: 'Server-based converters often downsample images to save their storage, delivering blurry PDFs.', fix: 'every image embeds at native resolution — the PDF keeps the sharpness of the originals.' },
      { issue: 'Wrong page order', detail: 'Tools that sort by filename scramble photos that were named inconsistently.', fix: 'drag thumbnails into the exact order you want before converting.' },
      { issue: 'Fixed page sizes crop images', detail: 'Forcing every photo onto A4 crops or letterboxes them awkwardly.', fix: 'choose fit-to-image pages to keep each photo full-bleed, or pick A4/Letter with the margins you prefer.' },
      { issue: 'Privacy with personal photos', detail: 'Uploading personal photos to a conversion server is a privacy risk most people should not take.', fix: 'the PDF is built locally with pdf-lib — images never leave your device.' },
    ],
    behindScenes: [
      'pdf-lib creates a new empty document, and for each image in your ordered list it embeds the file with embedJpg()/embedPng()/embedWebp-style embedding at its native pixel dimensions. For fit-to-image mode each page takes the image’s own dimensions; for A4/Letter mode the image is placed inside the page with your margin preset and orientation.',
      'The finished document is serialized to a byte buffer and offered for download. All embedding is local JavaScript — no image is ever transmitted, and your source photos remain untouched.',
    ],
  },

  /* ── /pdf-splitter/ ───────────────────────────────────────────────────── */
  '/pdf-splitter/': {
    slug: '/pdf-splitter/',
    toolName: 'PDF Splitter',
    taskNoun: 'Splitting PDF Files',
    whatIs: [
      'The PDF Splitter breaks one PDF into many smaller PDFs three ways: by page ranges (e.g. 1-3, 5-7, 10), into individual pages (one PDF per page), or every N pages (fixed-size chunks). All splits download bundled as a single ZIP archive, built with pdf-lib and JSZip entirely in your browser.',
      'No signup, no watermark, no server upload — the fastest way to break a big document into chapters, per-client files, or single pages.',
    ],
    whyUse: [
      { title: 'Three split modes.', desc: 'Custom ranges, single-page output, or fixed N-page chunks — whatever the job needs.' },
      { title: 'One ZIP download.', desc: 'Every split file lands in one archive, named in order.' },
      { title: 'Lossless splits.', desc: 'Pages are copied as-is into each new file — no re-render, no quality loss.' },
      { title: 'Unlimited use.', desc: 'No page caps, no signup, no watermarks on any output.' },
      { title: 'Private processing.', desc: 'Runs locally with pdf-lib; the source PDF never leaves your device.' },
    ],
    features: [
      { title: 'Range-based splitting', desc: 'Type ranges like 1-3, 5-7, 10 to cut the document where you decide.' },
      { title: 'Single-page mode', desc: 'Produce one standalone PDF per page — ideal for per-page distribution.' },
      { title: 'Every-N-pages chunks', desc: 'Automatically chunk a 100-page file into fixed-size parts.' },
      { title: 'ZIP bundling', desc: 'JSZip packs every output PDF into one download.' },
      { title: 'As-is page copying', desc: 'Each split keeps original fonts, images, and layout untouched.' },
      { title: 'Any-size documents', desc: 'Works on any PDF size with no artificial caps.' },
    ],
    issues: [
      { issue: 'Big PDFs bounce from email', detail: 'A 80 MB combined document exceeds attachment limits and even cloud links feel clumsy for per-chapter sharing.', fix: 'split by ranges or N-page chunks and send only the part each recipient needs.' },
      { issue: 'Viewer "extract page" is limited', detail: 'Free viewers typically export one page at a time — a 30-part job becomes 30 manual exports.', fix: 'define all ranges at once and receive every split PDF in a single ZIP.' },
      { issue: 'Split tools degrade quality', detail: 'Tools that re-render pages on split produce blurry copies of the original.', fix: 'pdf-lib copies pages as-is into each split file — content is identical to the source.' },
      { issue: 'Privacy blocks online splitters', detail: 'Confidential documents should not be uploaded to split them.', fix: 'splitting runs in your browser; no byte of the document is transmitted.' },
      { issue: 'No fixed-chunk option', detail: 'Many tools only do single pages, leaving you to re-merge chunks by hand.', fix: 'the every-N-pages mode cuts fixed-size chunks automatically — one setting, done.' },
    ],
    behindScenes: [
      'pdf-lib loads the source document once. For each output file — whether from a typed range, single pages, or N-page chunking — the tool creates a new PDF and copies the relevant pages over with copyPages(), preserving them exactly as they are.',
      'Each new PDF is serialized to bytes, named by its page span, and added to a JSZip archive. When everything is processed you download one ZIP containing all split files. Every step is local JavaScript; the source PDF is only read, never uploaded or modified.',
    ],
  },

  /* ── /pdf-extract-pages/ ──────────────────────────────────────────────── */
  '/pdf-extract-pages/': {
    slug: '/pdf-extract-pages/',
    toolName: 'PDF Page Extractor',
    taskNoun: 'Extracting PDF Pages',
    whatIs: [
      'The PDF Page Extractor builds one new PDF containing only the pages you pick — single pages or ranges like 1, 3, 5-7, assembled in exactly the order you type them. The tool shows the source page count and the new PDF’s page count before download, and pages keep their original content, fonts, and images because they are copied as-is with pdf-lib.',
      'Runs in your browser on any PDF size — no signup, no watermark, no upload.',
    ],
    whyUse: [
      { title: 'Pick pages, any order.', desc: 'Type singles and ranges like 1, 3, 5-7 — the output follows your typed order exactly.' },
      { title: 'One clean output.', desc: 'All selected pages land in a single new PDF, not a pile of files.' },
      { title: 'Lossless extraction.', desc: 'Copied pages keep original fonts, images, and layout — bit-identical content.' },
      { title: 'Count confirmation.', desc: 'See the source and result page counts before you download.' },
      { title: 'Local and unlimited.', desc: 'Browser-only pdf-lib processing on any PDF size, free forever.' },
    ],
    features: [
      { title: 'Flexible page picker', desc: 'Single pages and ranges in one expression — 1, 3, 5-7.' },
      { title: 'Order-as-typed output', desc: 'Pages appear in the new PDF in exactly the order you entered them.' },
      { title: 'Source page counter', desc: 'Shows how many pages the original document has.' },
      { title: 'Result page counter', desc: 'Confirms the new PDF’s page count before download.' },
      { title: 'As-is page copying', desc: 'pdf-lib copies pages without re-rendering — zero quality loss.' },
      { title: 'Any-size support', desc: 'No page or file-size caps on the source document.' },
    ],
    issues: [
      { issue: 'Only need 3 pages of a 60-page file', detail: 'Sending a whole report when the recipient needs one section is wasteful and leaks the rest of the content.', fix: 'extract just the pages you need into one tight PDF and share only that.' },
      { issue: 'Viewer export is one page at a time', detail: 'Most free viewers export single pages, forcing you to merge exports afterwards.', fix: 'type all pages and ranges once — one PDF comes out with everything in order.' },
      { issue: 'Extraction reorders pages', detail: 'Some tools output pages in document order, ignoring the sequence you actually wanted.', fix: 'the output follows your typed order — 7, 2, 5 comes out as 7, 2, 5.' },
      { issue: 'Quality drops after extraction', detail: 'Re-rendering extractors produce fuzzy copies of the selected pages.', fix: 'pages are copied as-is with pdf-lib, preserving fonts and images exactly.' },
      { issue: 'Sensitive documents cannot be uploaded', detail: 'Extracting pages from a private document on an online service exposes the whole file.', fix: 'extraction is local — the document is parsed and rebuilt inside your browser.' },
    ],
    behindScenes: [
      'The tool parses your page expression into an ordered list, then loads the source with pdf-lib and creates a fresh PDF. It copies each requested page into the new document with copyPages(), in your typed order, without touching the content streams.',
      'The result is saved to a new byte buffer with a page count shown for confirmation before download. Everything runs locally — the source file is read, never uploaded, and stays unmodified on your device.',
    ],
  },

  /* ── /pdf-compressor/ ─────────────────────────────────────────────────── */
  '/pdf-compressor/': {
    slug: '/pdf-compressor/',
    toolName: 'PDF Compressor',
    taskNoun: 'Shrinking PDF File Size',
    whatIs: [
      'The PDF Compressor reduces PDF file size in your browser with three compression levels — Extreme, Recommended, and Less — so you choose the balance between size and quality per document. It re-saves the PDF with compressed object streams and a compact cross-reference table, shows the original and compressed sizes side by side, and hands you the smaller file.',
      'It runs with pdf-lib entirely in your browser: no upload, no signup, no watermark — just drop, compress, compare sizes, download.',
    ],
    whyUse: [
      { title: 'Three levels of control.', desc: 'Extreme for maximum savings, Recommended for balance, Less when quality matters most.' },
      { title: 'Before/after sizes.', desc: 'See the original and compressed file sizes so the saving is never a guess.' },
      { title: 'Email-ready output.', desc: 'Shrink attachments under strict mailbox limits without changing the page count.' },
      { title: 'Structure-level compression.', desc: 'Object streams and compact xref tables cut real bytes — not visible quality.' },
      { title: 'Local processing.', desc: 'The document is re-saved in your browser and never uploaded anywhere.' },
    ],
    features: [
      { title: 'Extreme mode', desc: 'Aggressive object-stream packing for the smallest possible file.' },
      { title: 'Recommended mode', desc: 'The balanced default for everyday documents.' },
      { title: 'Less mode', desc: 'Light-touch compression when the content is sensitive to changes.' },
      { title: 'Compressed object streams', desc: 'Redundant PDF objects are packed into streams to cut file size.' },
      { title: 'Compact cross-reference table', desc: 'A slimmer xref shrinks the file structure overhead.' },
      { title: 'Size comparison panel', desc: 'Original vs compressed size, shown before download.' },
    ],
    issues: [
      { issue: 'PDF too big to email', detail: 'Scanned contracts and image-heavy reports routinely blow past 10–25 MB attachment limits.', fix: 'compress with the Recommended level and watch the size drop before you download — no page removed, no content touched.' },
      { issue: 'Online compressors upload your files', detail: 'Most compression sites require sending the document to their servers for processing.', fix: 'compression is local — pdf-lib re-saves the file inside your browser.' },
      { issue: 'Compressed output looks ruined', detail: 'Image-downsampling compressors visibly destroy scan and photo quality.', fix: 'this tool compresses the PDF structure (object streams, xref), not the page pixels — the visible content stays as-is.' },
      { issue: 'No control over the tradeoff', detail: 'One-button compressors give you one result with no say in the quality/size balance.', fix: 'three levels — Extreme, Recommended, Less — let you pick the right tradeoff per document.' },
      { issue: 'Signup walls and size caps', detail: 'Free tiers cap file size or demand accounts for larger documents.', fix: 'no signup, no watermark, no artificial caps — drop the file and compress.' },
    ],
    behindScenes: [
      'pdf-lib loads the document and re-serializes it with useObjectStreams enabled: smaller, repeated PDF objects are grouped into compressed object streams, and the cross-reference table is written in the compact xref-stream form. Redundant structure overhead is what gets removed — page content streams are not recompressed.',
      'The tool reports both sizes from the actual byte buffers, so the numbers you see are real. Because the whole pass is browser JavaScript, the document never leaves your device and the original file stays untouched.',
    ],
  },

  /* ── /pdf-organizer/ ──────────────────────────────────────────────────── */
  '/pdf-organizer/': {
    slug: '/pdf-organizer/',
    toolName: 'PDF Organizer',
    taskNoun: 'Organizing PDF Pages',
    whatIs: [
      'The PDF Organizer gives you a visual control room for a PDF: drag page thumbnails to reorder, rotate individual pages 90° clockwise, and delete pages you do not need — all against a thumbnail view of the whole document. When you are done, the tool saves a new PDF with your layout using pdf-lib and pdfjs-dist, entirely in your browser.',
      'No signup, no watermark, no server upload — one tool replaces the reorder, rotate, and delete round-trip.',
    ],
    whyUse: [
      { title: 'See the whole document.', desc: 'Thumbnail view shows every page at once, so organizing is visual, not numeric.' },
      { title: 'Three fixes in one pass.', desc: 'Reorder, rotate, and delete pages without switching between three tools.' },
      { title: 'Drag-and-drop simplicity.', desc: 'Grab a thumbnail and drop it where it belongs — the new order is what you see.' },
      { title: 'As-is page quality.', desc: 'The saved PDF copies pages unchanged — no re-render, no quality loss.' },
      { title: 'Local and free.', desc: 'Runs in your browser with no caps, accounts, or uploads.' },
    ],
    features: [
      { title: 'Drag-to-reorder thumbnails', desc: 'Rearrange the entire page sequence by dragging.' },
      { title: 'Per-page rotate', desc: 'Turn any page 90° clockwise with one click.' },
      { title: 'One-click delete', desc: 'Remove pages you do not need from the visual grid.' },
      { title: 'Full-document thumbnails', desc: 'Every page rendered so you organize by sight.' },
      { title: 'Clean re-save', desc: 'pdf-lib rebuilds the document to match your layout exactly.' },
      { title: 'Private processing', desc: 'pdfjs-dist + pdf-lib run locally — nothing is uploaded.' },
    ],
    issues: [
      { issue: 'Pages are out of order after a scan', detail: 'Scanned batches and combined documents regularly arrive with sections jumbled.', fix: 'drag thumbnails into the correct sequence and save — the new order is written into the PDF.' },
      { issue: 'Some pages are sideways', detail: 'Mixed-up scans include rotated pages that bulk tools would force into one direction.', fix: 'rotate individual pages 90° clockwise right in the organizer.' },
      { issue: 'Junk pages hide in the middle', detail: 'Blank and misfeed pages need deleting alongside the reordering.', fix: 'delete unwanted pages in the same pass — no separate tool round-trip.' },
      { issue: 'Numeric reordering tools are error-prone', detail: 'Typing page orders like 5,2,9,1 into text tools is slow and easy to get wrong.', fix: 'visual thumbnails make the order obvious and dragging makes it instant.' },
      { issue: 'Privacy rules out online organizers', detail: 'Uploading internal documents to reorganize them exposes the full content to a third party.', fix: 'everything is local — thumbnails render and the document rebuilds inside your browser.' },
    ],
    behindScenes: [
      'pdfjs-dist renders each page to a thumbnail so the grid shows the real content. Your drag, rotate, and delete actions build an operation list; when you save, pdf-lib constructs a new document that copies the pages in the final order and applies the per-page rotations.',
      'The organized document is serialized to a fresh buffer for download. The original file is only read — never transmitted — and your source stays untouched on disk.',
    ],
  },

  /* ── /pdf-add-text/ ───────────────────────────────────────────────────── */
  '/pdf-add-text/': {
    slug: '/pdf-add-text/',
    toolName: 'PDF Add Text Tool',
    taskNoun: 'Adding Text to PDFs',
    whatIs: [
      'The PDF Add Text Tool places text on any single page or every page of a PDF with precise controls: font size from 8 to 72 points, any color, opacity from 0% to 100%, rotation from 0 to 360 degrees, and exact X/Y placement — either typed as coordinates or set by clicking directly on the page preview.',
      'It writes the text permanently into the PDF with pdf-lib’s drawText(), running entirely in your browser — no signup, no watermark, no upload.',
    ],
    whyUse: [
      { title: 'Pixel-precise placement.', desc: 'Type exact X/Y coordinates or click the preview to position text exactly where it belongs.' },
      { title: 'Full styling control.', desc: 'Size 8–72 pt, any color, 0–100% opacity, and any rotation angle.' },
      { title: 'One page or all pages.', desc: 'Stamp a note on a single page or label every page of the document.' },
      { title: 'Permanent output.', desc: 'Text is written into the PDF content stream — it survives every viewer and printer.' },
      { title: 'Local processing.', desc: 'pdf-lib runs in your browser; the document never leaves your device.' },
    ],
    features: [
      { title: 'Click-to-place preview', desc: 'Click anywhere on the rendered page to set the text position.' },
      { title: 'Exact X/Y entry', desc: 'Type coordinates for repeatable, pixel-precise placement.' },
      { title: 'Font size 8–72 pt', desc: 'From footnote-fine to headline-large.' },
      { title: 'Full color picker', desc: 'Any color for the text, matching brand or annotation needs.' },
      { title: 'Opacity and rotation', desc: '0–100% opacity and 0–360° rotation for subtle or angled stamps.' },
      { title: 'Single-page or all-page apply', desc: 'Choose exactly which pages receive the text.' },
    ],
    issues: [
      { issue: 'Flat PDFs cannot be typed into', detail: 'Most PDFs are not forms — a viewer’s text tool does nothing, so notes have nowhere to go.', fix: 'the tool writes text onto any page of any PDF, form or not, permanently.' },
      { issue: 'Annotations are removable or viewer-dependent', detail: 'Comment-layer notes may not print, may not show in some viewers, and can be stripped.', fix: 'the text becomes real page content, rendered identically everywhere.' },
      { issue: 'Placing text by trial and error', detail: 'Tools without a visual preview force guess-coordinates, save, check, redo loops.', fix: 'click the page preview to place the text, or type exact X/Y values — what you see is where it lands.' },
      { issue: 'Desktop suites overkill for one label', detail: 'Installing a full PDF editor to add one line of text is absurd overhead.', fix: 'open the browser tool, drop the PDF, type, stamp, download — under a minute.' },
      { issue: 'Confidential forms cannot be uploaded', detail: 'Adding a note to a private document on an online service exposes the whole file.', fix: 'everything runs locally with pdf-lib — no upload happens at all.' },
    ],
    behindScenes: [
      'The page preview is rendered with pdf.js so clicking maps your cursor to real PDF coordinates. When you apply, pdf-lib loads the document, embeds the font, and calls page.drawText() with your string, size, color, opacity, rotation, and coordinates on the chosen page — or in a loop across every page.',
      'The stamped document is serialized to a new buffer for download. The original file is never modified, and since the whole pipeline is local JavaScript, nothing is transmitted to any server.',
    ],
  },

  /* ── /pdf-metadata/ ───────────────────────────────────────────────────── */
  '/pdf-metadata/': {
    slug: '/pdf-metadata/',
    toolName: 'PDF Metadata Editor',
    taskNoun: 'Managing PDF Metadata',
    whatIs: [
      'The PDF Metadata Editor shows and edits a PDF’s document information: title, author, subject, keywords, creator, producer, and creation date — plus a fact panel with page count, file size, PDF version, and encryption status. Edit the fields, download the PDF with updated metadata, and the visible content stays byte-identical.',
      'It runs with pdf-lib entirely in your browser — no signup, no watermark, no upload — the clean way to fix "Untitled document" in search results and document systems.',
    ],
    whyUse: [
      { title: 'Fix document identity.', desc: 'Set a real title and author so search engines, readers, and DMS systems show proper names.' },
      { title: 'Full field access.', desc: 'Title, author, subject, keywords, creator, producer, and creation date — all editable.' },
      { title: 'Instant document facts.', desc: 'Page count, file size, PDF version, and encrypted status on load.' },
      { title: 'Content untouched.', desc: 'Only the info dictionary changes — pages stay exactly as they were.' },
      { title: 'Local editing.', desc: 'pdf-lib works in your browser; confidential files are never uploaded.' },
    ],
    features: [
      { title: 'Title and author editing', desc: 'Set the identity fields readers and search engines display.' },
      { title: 'Subject and keywords', desc: 'Add classification terms for document management systems.' },
      { title: 'Creator and producer fields', desc: 'Correct the application provenance metadata.' },
      { title: 'Creation date control', desc: 'Set or correct the document creation date.' },
      { title: 'Document fact panel', desc: 'Page count, file size, PDF version, and encryption status at a glance.' },
      { title: 'One-click re-save', desc: 'Download the PDF with the updated info dictionary.' },
    ],
    issues: [
      { issue: 'Search results show "Untitled"', detail: 'PDFs without a title metadata field appear as "Untitled" in Google results and browser tabs.', fix: 'set a proper title and re-save — search engines and viewers read the new value.' },
      { issue: 'Wrong author and provenance', detail: 'Documents carry leftover tool names or the wrong author, which looks careless in professional settings.', fix: 'edit author, creator, and producer fields to the correct values before distribution.' },
      { issue: 'Document systems cannot classify files', detail: 'DMS platforms rely on subject and keyword metadata to file documents automatically.', fix: 'fill in subject and keywords so automation can classify the document correctly.' },
      { issue: 'Desktop editors require paid suites', detail: 'Commercial PDF suites gate metadata editing behind licenses.', fix: 'the tool edits every standard info field free, with no signup.' },
      { issue: 'Metadata edits leak file contents', detail: 'Online metadata editors require uploading the document to read and change its fields.', fix: 'the info dictionary is read and rewritten locally with pdf-lib — no upload.' },
    ],
    behindScenes: [
      'On load, pdf-lib reads the document’s info dictionary and trailer — exposing title, author, subject, keywords, creator, producer, dates — plus structural facts (page count, byte size, PDF version, encryption flag) shown in the fact panel.',
      'When you save, the tool writes your edited values back into the info dictionary and re-serializes the document. Page content streams are not touched, so the visible document is identical; only the identity metadata changes. Everything happens in your browser.',
    ],
  },

  /* ── /pdf-flipper/ ────────────────────────────────────────────────────── */
  '/pdf-flipper/': {
    slug: '/pdf-flipper/',
    toolName: 'PDF Flipper',
    taskNoun: 'Mirroring PDF Pages',
    whatIs: [
      'The PDF Flipper mirrors PDF pages — horizontally or vertically — for all pages with one click, or only the specific pages you pick. You can combine both flips on the same page, preview thumbnails before flipping, and the result keeps text and drawings as sharp vector content because the flip is a transformation, not a re-render.',
      'Built with pdf-lib and pdf.js in your browser: no server upload, no signup, no watermark — designed for iron-on transfers, mirrored layouts, and print-prep work.',
    ],
    whyUse: [
      { title: 'Made for print transfer jobs.', desc: 'Iron-on transfers and transfer paper require mirrored output — this flips pages losslessly.' },
      { title: 'Horizontal and vertical.', desc: 'Mirror left-right or top-bottom, and combine both on the same page.' },
      { title: 'All pages or a selection.', desc: 'Flip everything at once or target specific pages.' },
      { title: 'Vector-sharp results.', desc: 'Text and drawings stay vector — no blur from re-rendering.' },
      { title: 'Visual confirmation.', desc: 'Thumbnails show every page before you commit the flip.' },
    ],
    features: [
      { title: 'Flip-all button', desc: 'Mirror every page in the document in one click.' },
      { title: 'Per-page targeting', desc: 'Flip only the pages you choose.' },
      { title: 'Horizontal + vertical flips', desc: 'Either axis, or both combined on one page.' },
      { title: 'Thumbnail preview', desc: 'See pages before flipping to confirm targets.' },
      { title: 'Lossless transform', desc: 'Flips apply as matrix transformations — content stays vector-sharp.' },
      { title: 'Any-size documents', desc: 'Works on any PDF size with no caps.' },
    ],
    issues: [
      { issue: 'Iron-on transfers print backwards', detail: 'Transfer paper instructions require mirrored output, but viewers only offer rotation — not mirroring.', fix: 'the flipper mirrors pages horizontally (or vertically) permanently, ready for transfer printing.' },
      { issue: 'Mirroring in image editors destroys text', detail: 'Rasterizing a PDF to flip it turns sharp text into blurry pixels.', fix: 'the flip is applied as a transformation on the page — text and drawings remain vector content.' },
      { issue: 'Only some pages need flipping', detail: 'Mixed documents need targeted mirroring, not all-or-nothing tools.', fix: 'flip all pages with one click or only the specific pages you select.' },
      { issue: 'No vertical flip anywhere', detail: 'Most tools only offer horizontal mirroring, leaving top-bottom flips impossible.', fix: 'both axes are supported, and they can combine on the same page.' },
      { issue: 'Upload requirements for print files', detail: 'Print shops’ internal files should not be sent to random online converters.', fix: 'flipping runs locally with pdf-lib — the file never leaves your device.' },
    ],
    behindScenes: [
      'Each page’s content is wrapped in a transformation that mirrors it around the page’s vertical or horizontal axis — pdf-lib applies the flip as a coordinate transform on the page, so the original vector operators render mirrored without being rewritten.',
      'pdf.js renders preview thumbnails so you confirm the mirror before saving, and the flipped document is serialized to a new buffer for download. The transformation preserves all original content — nothing is rasterized or recompressed.',
    ],
  },

  /* ── /pdf-to-markdown/ ────────────────────────────────────────────────── */
  '/pdf-to-markdown/': {
    slug: '/pdf-to-markdown/',
    toolName: 'PDF to Markdown Converter',
    taskNoun: 'Converting PDFs to Markdown',
    whatIs: [
      'The PDF to Markdown Converter extracts the text of every page and produces one .md file with Markdown structure: headings detected from larger text sizes, bullet list items detected from bullet characters, and paragraph breaks kept where the PDF has them. Preview the result, copy it straight to your clipboard, or download the .md file.',
      'The extraction runs with pdf.js entirely in your browser — no signup, no watermark, no upload — built for feeding documents into wikis, Notion, static sites, and LLM pipelines.',
    ],
    whyUse: [
      { title: 'Real Markdown structure.', desc: 'Headings and bullets are detected and emitted as # and — not flattened text.' },
      { title: 'Preview and copy.', desc: 'Check the conversion on screen, copy to clipboard instantly, or download the .md file.' },
      { title: 'One file, in order.', desc: 'All pages land in one .md file in reading order.' },
      { title: 'LLM-ready output.', desc: 'Clean Markdown is the ideal input format for AI pipelines and docs-as-code repos.' },
      { title: 'Private conversion.', desc: 'pdf.js runs locally — confidential documents never leave your device.' },
    ],
    features: [
      { title: 'Heading detection', desc: 'Larger text items become Markdown headings with the right # levels.' },
      { title: 'Bullet detection', desc: 'Bullet-character items convert to proper Markdown list items.' },
      { title: 'Paragraph preservation', desc: 'Paragraph breaks are kept wherever the PDF text layer has them.' },
      { title: 'Live preview', desc: 'Review the generated Markdown before downloading.' },
      { title: 'Copy-to-clipboard', desc: 'Grab the whole Markdown output with one click.' },
      { title: 'Single .md output', desc: 'One file containing every page in order.' },
    ],
    issues: [
      { issue: 'Copy-paste strips all structure', detail: 'Copying PDF text into a wiki or editor flattens headings and lists into walls of text.', fix: 'the converter detects headings and bullets and emits real Markdown syntax.' },
      { issue: 'Manual re-formatting costs hours', detail: 'Rebuilding heading levels and list markers by hand is the real cost of PDF-to-wiki jobs.', fix: 'structure detection does the formatting automatically — review, tweak, ship.' },
      { issue: 'Converters upload sensitive documents', detail: 'Server-based converters are off-limits for internal documents.', fix: 'extraction is local with pdf.js — the document never leaves your browser.' },
      { issue: 'No quality check before download', detail: 'Blind conversions force convert-open-fix cycles.', fix: 'the preview panel shows the Markdown before you copy or download.' },
      { issue: 'Output not LLM-friendly', detail: 'Plain text dumps lose the structure AI tools need to understand documents.', fix: 'clean Markdown headings and lists make the output ideal for AI and docs-as-code workflows.' },
    ],
    behindScenes: [
      'pdf.js reads the text layer of every page with getTextContent(), returning items with font size and position. The tool classifies items — larger sizes map to heading levels, bullet-glyph items map to list entries — and assembles lines into paragraphs using the layout information.',
      'The classified structure is serialized into Markdown syntax (# headings, - lists, blank-line paragraph breaks) in page order, shown in the preview and available for clipboard copy or .md download. The PDF is only read locally and never transmitted.',
    ],
  },

  /* ── /pdf-redact/ ─────────────────────────────────────────────────────── */
  '/pdf-redact/': {
    slug: '/pdf-redact/',
    toolName: 'PDF Redaction Tool',
    taskNoun: 'Redacting PDF Content',
    whatIs: [
      'The PDF Redaction Tool finds every occurrence of a word or phrase across the whole PDF and blacks out each match with a solid rectangle. Matching is case-insensitive by default, with optional case-sensitive and whole-word modes, and the tool shows the count of redactions before you download so you know exactly how many marks were placed.',
      'It combines pdf.js (to locate text and its position) with pdf-lib (to draw the black rectangles), running entirely in your browser — no signup, no watermark, no upload.',
    ],
    whyUse: [
      { title: 'Search-driven redaction.', desc: 'Find every match of a name, ID, or account number across all pages automatically.' },
      { title: 'Match control.', desc: 'Case-insensitive by default; case-sensitive and whole-word modes when precision matters.' },
      { title: 'Count before download.', desc: 'See exactly how many redactions were applied before you save.' },
      { title: 'Solid blackout output.', desc: 'Each match is covered with an opaque black rectangle on the page.' },
      { title: 'Local processing.', desc: 'pdf.js + pdf-lib run in your browser — sensitive documents are never uploaded.' },
    ],
    features: [
      { title: 'Whole-document search', desc: 'Finds matches on every page, not just the current view.' },
      { title: 'Case-insensitive default', desc: 'Catches "Smith", "smith", and "SMITH" in one pass.' },
      { title: 'Case-sensitive mode', desc: 'Optional exact-case matching for identifiers like product codes.' },
      { title: 'Whole-word mode', desc: 'Prevents partial matches inside longer words.' },
      { title: 'Position-accurate blackout', desc: 'Rectangles cover each match’s exact position and size.' },
      { title: 'Redaction counter', desc: 'Confirms the number of marks before download.' },
    ],
    issues: [
      { issue: 'Black boxes drawn in viewers are removable', detail: 'Annotation-style black boxes sit on top of the text — anyone can delete the box and read the content underneath.', fix: 'the tool draws opaque rectangles directly onto the page content as real page content, not removable annotations.' },
      { issue: 'Manual redaction misses matches', detail: 'Hunting for every occurrence of a term across 100 pages by eye is a recipe for a leak.', fix: 'the search finds every match on every page automatically — the counter confirms the total.' },
      { issue: 'Partial-word mistakes', detail: 'Searching "Ann" blacks out "Annual", "ANNex", and "JoAnn" with naive tools.', fix: 'whole-word and case-sensitive modes constrain matches to exactly what you intend.' },
      { issue: 'Compliance deadlines with zero budget', detail: 'FOIA responses and GDPR requests need redaction now, without paid software.', fix: 'the tool is free with no signup — drop the PDF, enter the term, download the redacted file.' },
      { issue: 'Sensitive files cannot be uploaded', detail: 'Uploading a document to redact it defeats the entire purpose.', fix: 'both the search and the drawing phases run locally in your browser.' },
    ],
    behindScenes: [
      'Pass one: pdf.js reads every page’s text layer with getTextContent(), returning each text item with its bounding box, and matches your term under the selected mode (case-insensitive, case-sensitive, whole-word).',
      'Pass two: pdf-lib loads the same document and draws a solid black rectangle over every matched bounding box, then saves the new PDF for download. The marks are real page content in the output file, and the entire two-pass pipeline is local JavaScript — no document bytes ever leave your device.',
    ],
  },

  /* ── /pdf-edit/ ───────────────────────────────────────────────────────── */
  '/pdf-edit/': {
    slug: '/pdf-edit/',
    toolName: 'PDF Editor',
    taskNoun: 'Editing PDF Files',
    whatIs: [
      'The PDF Editor is a full visual editing workspace for PDFs: add text anywhere on any page, insert images and logos, draw rectangles, ellipses, and lines, sketch with a freehand pen, lay semi-transparent highlight boxes, cover content with whiteout boxes, then move and resize everything with color, stroke width, and font size controls — backed by full undo/redo history and filmstrip page navigation.',
      'When you save, pdf-lib writes a clean PDF with your edits baked in, entirely in your browser — no server upload, no signup, no watermark.',
    ],
    whyUse: [
      { title: 'True visual editing.', desc: 'Objects are placed and resized directly on the page — not by coordinate guessing.' },
      { title: 'Full shape and drawing kit.', desc: 'Rectangles, ellipses, lines, freehand pen, highlights, and whiteout in one toolbar.' },
      { title: 'Images and logos.', desc: 'Drop images onto any page and resize them visually.' },
      { title: 'Undo/redo safety net.', desc: 'Full history lets you experiment and step back freely.' },
      { title: 'Local editing.', desc: 'Everything runs in your browser — confidential documents are never uploaded.' },
    ],
    features: [
      { title: 'Text tool', desc: 'Add text anywhere on any page with font size and color controls.' },
      { title: 'Image insertion', desc: 'Place logos and photos on the page and resize them visually.' },
      { title: 'Shape toolkit', desc: 'Rectangles, ellipses, and lines with color and stroke width settings.' },
      { title: 'Freehand pen and highlighter', desc: 'Draw naturally; lay semi-transparent highlight boxes over content.' },
      { title: 'Whiteout boxes', desc: 'Cover unwanted content with opaque boxes.' },
      { title: 'Move/resize + undo/redo', desc: 'Select and transform any object with full history, plus filmstrip page navigation.' },
    ],
    issues: [
      { issue: 'PDFs resist every edit', detail: 'PDF is a fixed-layout format — viewers offer no way to add text, shapes, or images to a flat document.', fix: 'the editor gives any PDF a full object layer: text, images, shapes, pen strokes, highlights, and whiteout.' },
      { issue: 'Desktop editors are expensive and heavy', detail: 'Commercial PDF suites cost subscriptions and gigabytes for occasional edits.', fix: 'the browser editor is free and instant — no install, no account.' },
      { issue: 'Coordinate-based tools are unusable', detail: 'Tools that place objects by typed X/Y numbers make visual editing impossible.', fix: 'every object is placed, moved, and resized directly on the rendered page.' },
      { issue: 'Mistakes are irreversible', detail: 'Editors without undo turn one bad placement into a full redo-from-scratch.', fix: 'complete undo/redo history backs every action you take.' },
      { issue: 'Upload exposure for private documents', detail: 'Web editors that process on a server see every page you edit.', fix: 'all editing and saving happens locally — the document never leaves your browser.' },
    ],
    behindScenes: [
      'The workspace renders the current page with pdf.js and maintains an object layer (text, image, shape, pen, highlight, whiteout) above it. Every object carries its geometry and style; selection handles read and mutate that geometry, and undo/redo snapshots the object list on each change.',
      'On save, pdf-lib writes the objects into the page content stream — drawText, drawImage, and drawRectangle/drawLine calls with your styles — and serializes a clean PDF. Nothing is rasterized, nothing is uploaded, and the source file stays untouched.',
    ],
  },

  /* ── /pdf-crop/ ───────────────────────────────────────────────────────── */
  '/pdf-crop/': {
    slug: '/pdf-crop/',
    toolName: 'PDF Crop Tool',
    taskNoun: 'Cropping PDF Pages',
    whatIs: [
      'The PDF Crop Tool lets you crop pages visually: drag 8 handles on the live page preview to draw the crop box, give each page its own crop with the 1-by-1 page slider, or type exact width and height in points, or snap to aspect-ratio presets like 1:1, 16:9, A4, and Letter. You choose which PDF box receives the rectangle — CropBox, TrimBox, BleedBox, or ArtBox, alongside MediaBox — and crop all pages or specific ones like 1, 3, 5-7.',
      'The tool shows dimensions before and after, verifies every box inside the saved PDF, and writes the crop permanently with pdf-lib — all local, no signup, no upload.',
    ],
    whyUse: [
      { title: 'Visual 8-handle cropping.', desc: 'Draw the crop box directly on the page preview instead of typing blind numbers.' },
      { title: 'Per-page crops.', desc: 'The 1-by-1 page slider gives each page its own crop window.' },
      { title: 'Professional box control.', desc: 'Target CropBox, TrimBox, BleedBox, ArtBox, or MediaBox — real print-production boxes.' },
      { title: 'Exact and preset sizing.', desc: 'Type point-perfect dimensions or snap to 1:1, 16:9, A4, Letter presets.' },
      { title: 'Verified output.', desc: 'The tool re-opens the saved file and confirms every box landed exactly where you drew it.' },
    ],
    features: [
      { title: '8-handle crop box', desc: 'Drag corners and edges to crop visually on the rendered page.' },
      { title: '1-by-1 page slider', desc: 'Step through pages and give each one a distinct crop.' },
      { title: 'Five PDF boxes', desc: 'CropBox, TrimBox, BleedBox, ArtBox, or MediaBox targeting.' },
      { title: 'Exact point entry', desc: 'Type width and height in points for repeatable crops.' },
      { title: 'Aspect-ratio presets', desc: '1:1, 16:9, A4, Letter, and more in one click.' },
      { title: 'Range cropping + verification', desc: 'Crop all or pages like 1, 3, 5-7 — every box is verified inside the saved PDF.' },
    ],
    issues: [
      { issue: 'Scans carry huge white margins', detail: 'Scanned documents and slides come with ragged borders that look terrible on screen and waste print area.', fix: 'drag the crop box tight to the content and apply it to all pages — or a range — permanently.' },
      { issue: 'Numeric crop tools are guesswork', detail: 'Entering margin numbers without seeing the page makes cropping trial-and-error.', fix: 'the 8-handle box works on the live page preview — you see exactly what is kept.' },
      { issue: 'Every page needs a different crop', detail: 'Mixed documents (portrait text + landscape foldouts) break all-pages-equal tools.', fix: 'the 1-by-1 page slider sets an individual crop per page.' },
      { issue: 'Print crops ignore production boxes', detail: 'Printers rely on TrimBox/BleedBox, not just the visible CropBox — naive tools set only one.', fix: 'choose which of the five PDF boxes receives your rectangle, per print-production standards.' },
      { issue: 'Crops silently fail in output', detail: 'Some tools claim to crop but the saved file shows wrong or unverified boxes.', fix: 'the tool re-opens the saved PDF and verifies every box before offering the download.' },
    ],
    behindScenes: [
      'pdf.js renders the live page preview while pdf-lib loads the document underneath. Your handle drags, typed dimensions, and ratio presets resolve into a rectangle in PDF points; on save, the tool writes the rectangle into the chosen page box (CropBox, TrimBox, BleedBox, ArtBox, or MediaBox) for every target page.',
      'The tool then re-opens the saved file and re-reads the boxes to verify each one matches what you drew, before offering the download. Everything is local JavaScript — the document is processed and verified without a single upload.',
    ],
  },

  /* ── /pdf-protect/ ────────────────────────────────────────────────────── */
  '/pdf-protect/': {
    slug: '/pdf-protect/',
    toolName: 'PDF Protect Tool',
    taskNoun: 'Password-Protecting PDFs',
    whatIs: [
      'The PDF Protect Tool adds password protection to a PDF in your browser. Set a user password (required to open the file) and an owner password (required to change permissions), and optionally restrict printing, copying, and editing. The tool re-saves the PDF with the encryption flag set, so viewers honor the protection.',
      'It runs with pdf-lib entirely in your browser — no signup, no watermark, no upload. For the strongest 256-bit AES encryption, a desktop tool like Adobe Acrobat or qpdf remains the recommendation; for standard protection, this tool covers the everyday case.',
    ],
    whyUse: [
      { title: 'Two-layer passwords.', desc: 'A user password gates opening; an owner password gates permission changes.' },
      { title: 'Permission restrictions.', desc: 'Block printing, copying, and editing on top of the password.' },
      { title: 'Standard security handler.', desc: 'Re-saves the PDF with the encryption flag so mainstream viewers honor it.' },
      { title: 'Local protection.', desc: 'Your file and your password never leave the browser — nothing is sent to a server.' },
      { title: 'Free and instant.', desc: 'No signup, no watermark, no per-file charges.' },
    ],
    features: [
      { title: 'User password (open)', desc: 'Require a password before the document opens at all.' },
      { title: 'Owner password (permissions)', desc: 'Separate password controlling permission changes.' },
      { title: 'Print restriction', desc: 'Prevent recipients from printing the document.' },
      { title: 'Copy restriction', desc: 'Block text selection and copying.' },
      { title: 'Edit restriction', desc: 'Disallow content modification in compliant viewers.' },
      { title: 'One-step encrypt + download', desc: 'Set passwords, re-save, download — in one pass.' },
    ],
    issues: [
      { issue: 'Confidential PDFs circulate freely', detail: 'Invoices, reports, and ID scans get forwarded with nothing stopping the next recipient from opening them.', fix: 'add a user password so only the people you told can open the file at all.' },
      { issue: 'Recipients reprint or copy your work', detail: 'Distributed price lists and templates get copied and reprinted without control.', fix: 'permission restrictions block printing, copying, and editing in compliant viewers.' },
      { issue: 'Desktop encryption means paid software', detail: 'Adding real password protection normally requires a licensed PDF suite.', fix: 'the tool applies standard password protection free, right in the browser.' },
      { issue: 'Passwords shared with online tools', detail: 'Typing your chosen password into a web form sends both the password and the file to a server.', fix: 'the password and file stay in your browser — nothing is transmitted.' },
      { issue: 'Unclear protection strength', detail: 'Tools rarely say what encryption they actually apply.', fix: 'the tool is explicit: standard security handler via pdf-lib; for 256-bit AES, use a desktop tool like Acrobat or qpdf.' },
    ],
    behindScenes: [
      'pdf-lib loads your document and re-serializes it with an /Encrypt dictionary written into the PDF structure, carrying the user password, the owner password, and the permission flags you set (print, copy, edit). Compliant viewers check this dictionary and enforce both the open requirement and the restrictions.',
      'The encrypted file is saved to a new buffer for download. The whole operation is browser-local JavaScript — the document and your passwords are never transmitted to any server.',
    ],
  },

  /* ── /pdf-page-reorder/ ──────────────────────────────────────────────── */
  '/pdf-page-reorder/': {
    slug: '/pdf-page-reorder/',
    toolName: 'PDF Page Reorder Tool',
    taskNoun: 'Reordering PDF Pages',
    whatIs: [
      'The PDF Page Reorder Tool rearranges the pages of a PDF visually: drag and drop page thumbnails into the order you want, fine-tune with up/down buttons for precise control, or reverse the whole document in one click. You see every page before saving, and the new order is written into a fresh PDF with pdf-lib — pages copied as-is, quality untouched.',
      'Runs entirely in your browser — no signup, no watermark, no upload.',
    ],
    whyUse: [
      { title: 'Drag-and-drop ordering.', desc: 'Grab a thumbnail, drop it in place — the sequence is exactly what you see.' },
      { title: 'Button-precise nudges.', desc: 'Up/down buttons move pages one step at a time for exact placement.' },
      { title: 'One-click reverse.', desc: 'Flip the entire page order instantly for reversed-bound documents.' },
      { title: 'Full preview.', desc: 'Every page is visible before you save — no blind reorders.' },
      { title: 'Lossless result.', desc: 'Pages are copied as-is into the reordered PDF — fonts and images identical.' },
    ],
    features: [
      { title: 'Thumbnail drag grid', desc: 'Reorder pages visually by dragging their previews.' },
      { title: 'Up/down move buttons', desc: 'Nudge any page one position at a time.' },
      { title: 'Reverse-all button', desc: 'Invert the whole document order in one click.' },
      { title: 'Full-page preview', desc: 'See every page before committing the new order.' },
      { title: 'As-is page copying', desc: 'pdf-lib rebuilds the PDF without re-rendering any content.' },
      { title: 'Instant save + download', desc: 'The reordered PDF is ready the moment you confirm.' },
    ],
    issues: [
      { issue: 'Scanner batches come out backwards', detail: 'Some scanners feed bottom-page-first, producing documents in reverse order.', fix: 'the reverse button flips the whole document in one click — no manual re-dragging.' },
      { issue: 'Sections land in the wrong sequence', detail: 'Merged or scanned documents routinely have chapters out of place.', fix: 'drag thumbnails until the order is right; up/down buttons handle the final nudges.' },
      { issue: 'Numeric reorder tools are error-prone', detail: 'Typing sequences like 12,1,3,7 into text fields is slow and easy to botch.', fix: 'visual thumbnails make the order obvious — what you arrange is what you get.' },
      { issue: 'Reordered files lose quality', detail: 'Tools that re-render pages during reordering introduce blur.', fix: 'pages are copied as-is into the new PDF — zero quality change.' },
      { issue: 'Private documents cannot be uploaded', detail: 'Reordering on a server-based site exposes every page.', fix: 'reordering happens locally in your browser; nothing is transmitted.' },
    ],
    behindScenes: [
      'pdf.js renders each page as a thumbnail so the grid shows real content. Your drags, button moves, and reversals build a page-order array; on save, pdf-lib loads the source and copies pages into a new document following that array with copyPages().',
      'The reordered document is serialized to a fresh byte buffer and offered for download. The original file is never modified, and no page content ever leaves your device.',
    ],
  },

  /* ── /pdf-viewer/ ──────────────────────────────────────────────────────── */
  '/pdf-viewer/': {
    slug: '/pdf-viewer/',
    toolName: 'PDF Viewer',
    taskNoun: 'Viewing PDF Files',
    whatIs: [
      'The PDF Viewer is a free online reader that opens any PDF directly in your browser tab. Drop in a contract, lecture notes, or a 400-page manual and the pages appear instantly, rendered by the pdf.js engine — the same open-source renderer built into Firefox. There is no signup, no watermark, and no upload step: the file never leaves your device.',
      'Beyond plain reading, the viewer packs the features people actually need day to day: search-as-you-type across every page with clickable matches, zoom from 50% to 300%, page thumbnails, an outline panel, single-page, continuous, and two-page spread layouts, and reading modes that recolor pages for comfortable viewing. When you are done, the Download button saves an untouched copy of the original file.',
    ],
    whyUse: [
      { title: 'Nothing to install or upload.', desc: 'The viewer runs entirely in the browser, so a locked-down work laptop or an old phone can open PDFs without installing anything or sending files anywhere.' },
      { title: 'Search that reads every page.', desc: 'Type a word and matches appear live across the whole document, with snippets, on-page highlights, and a clickable list that jumps to the right page.' },
      { title: 'Comfortable reading layouts.', desc: 'Switch between single pages, continuous scrolling, and a two-page spread, fit pages to width or whole page, and zoom from 50% to 300% with crisp re-rendering.' },
      { title: 'Reading modes for tired eyes.', desc: 'Recolor any document to white-on-black, yellow-on-black, green-on-black, or custom shades — a small feature that makes long night sessions far easier on the eyes.' },
      { title: 'Completely free and private.', desc: 'No signup, no watermark, no daily limit, and no server — rendering and search happen inside your browser with pdf.js, so confidential files stay local.' },
    ],
    features: [
      { title: 'Search as you type', desc: 'Matches stream in from every page live, capped at 500 results with short snippets, on-page highlight boxes, and Enter to step through each hit.' },
      { title: 'Outline and thumbnails', desc: 'The sidebar lists the document’s embedded bookmarks with page numbers and renders thumbnail previews in batches, so a 300-page manual is two clicks deep.' },
      { title: 'Zoom from 50% to 300%', desc: 'Every zoom level re-renders the page sharper instead of stretching pixels, with fit-to-width and fit-to-page modes for comfortable reading.' },
      { title: 'Three reading layouts', desc: 'Read single pages, scroll continuously like a web page, or flip a two-page spread the way a printed book opens — plus a hand tool for panning.' },
      { title: 'Reading color modes', desc: 'Remap text and background to black-on-white, white-on-black, yellow-on-black, green-on-black, or custom colors — display only, never written into the file.' },
      { title: 'Print and download', desc: 'Send the document straight to your printer, or save an exact untouched copy of the original file — the viewer itself never modifies a byte.' },
    ],
    issues: [
      { issue: 'Search finds nothing in a scanned PDF', detail: 'Scanned documents are photographs of paper, not text. Without a text layer there is nothing for search to match, so the counter stays at zero no matter what you type.', fix: 'run the pages through the PDF OCR tool first — once the invisible text layer exists, search, selection, and highlights all work in this viewer.' },
      { issue: 'Blank page when zooming deep on a phone', detail: 'Very large pages zoomed far in can exceed the canvas memory limit on mobile browsers — iOS Safari refuses to allocate the huge buffer and simply shows nothing.', fix: 'the viewer caps each render at about 16 million canvas pixels, so deep zooms soften instead of crashing — step back one zoom level if a page looks blurry.' },
      { issue: 'Outline panel is empty for my document', detail: 'The outline panel reads the bookmark tree embedded in the PDF. Exports, scans, and printouts saved to PDF rarely carry bookmarks, so there is no tree to display.', fix: 'use the thumbnail sidebar and the go-to-page box instead — thumbnails render in small batches and jump you anywhere, even in files without an outline.' },
      { issue: 'Text looks blurry at high zoom', detail: 'The viewer renders pages onto a raster canvas and re-renders sharper as you zoom, but every canvas has a ceiling where pixels get interpolated instead of redrawn.', fix: 'zoom in smaller steps so each level triggers a fresh, sharper render, and stay near fit-to-width for text — vector pages stay crisp well past 200%.' },
      { issue: 'I need to edit or annotate pages', detail: 'This tool is deliberately read-only — it renders, searches, and zooms but never modifies your file, which is also why the Download button returns the original bytes.', fix: 'open the dedicated QREndless tools for changes — merge, split, rotate, sign, add text, or watermark — then come back here to review the edited result.' },
    ],
    behindScenes: [
      'Everything runs on Mozilla’s pdf.js, the open-source engine that also powers Firefox’s built-in viewer. When you drop in a file, the browser reads it locally, pdf.js parses the document structure, and each page is painted onto an HTML canvas at your current zoom level. Thumbnails render in batches of twenty so a hundred-page document never blocks the main thread.',
      'Search walks the text layer of every page and collects up to 500 matches with roughly 36 characters of context each, highlighting occurrences on the page you are viewing. Reading modes remap solid text and line-art colors during rendering, echoing Acrobat’s Replace Document Colors. A hard cap of about 16.7 million canvas pixels protects memory-limited devices, and nothing ever touches a network.',
    ],
  },

  /* ── /pdf-sign/ ────────────────────────────────────────────────────────── */
  '/pdf-sign/': {
    slug: '/pdf-sign/',
    toolName: 'PDF Sign',
    taskNoun: 'Signing PDF Documents',
    whatIs: [
      'PDF Sign is a free browser tool for adding a signature to any PDF without printing it. Type your name in an italic script font, draw it with a mouse, finger, or stylus, or upload a photo of your handwritten signature — then click the page preview to place it exactly on the signature line. Everything happens locally in your browser with pdf-lib.',
      'You are not limited to a signature. Stamp the date with today’s value pre-filled, add typed or drawn initials, and drop check or cross marks drawn as real lines. Anything you place appears on every page at the same relative spot automatically, and style controls cover 17 fonts, bold, italic, underline, color, size, opacity, rotation, background boxes, and borders.',
    ],
    whyUse: [
      { title: 'Skip the print-sign-scan loop.', desc: 'Sign contracts, NDAs, school forms, and permission slips in the browser and email the signed copy back the same minute, with no printer or scanner involved.' },
      { title: 'Choose how your signature looks.', desc: 'Pick typed script, a freehand drawing, or a photo of your real signature, then fine-tune ink color, size, opacity, rotation, background box, and border until it looks right.' },
      { title: 'Sign multi-page documents in one move.', desc: 'Whatever you place lands on every page of the PDF at the same relative position, so a four-page agreement needs a single placement instead of four.' },
      { title: 'Works in every PDF reader.', desc: 'On save the signature is flattened into the page content with pdf-lib, so the signed file looks identical in Acrobat, browser viewers, and phone apps everywhere.' },
      { title: 'Private by design.', desc: 'Your document and signature never leave the device — signing happens entirely in the browser, which matters for medical, legal, and financial paperwork you cannot upload anywhere.' },
    ],
    features: [
      { title: 'Three signature styles', desc: 'Type in italic script, draw on the pad with a mouse, finger, or stylus, or upload a PNG or JPG photo of your handwritten signature.' },
      { title: 'Dates, initials, and marks', desc: 'Stamp a date with today’s value pre-filled, add typed or drawn initials, and place check or cross marks rendered as real vector lines.' },
      { title: '17-font typography', desc: 'A seventeen-font picker with true bold, italic, and underline, letter spacing, size, ink color, opacity, rotation, plus a background box with border controls.' },
      { title: 'Multi-page placement', desc: 'Whatever you place appears on every page of the document at the same relative spot — move it once and all pages update together.' },
      { title: 'Mosaic tiling', desc: 'Mosaic mode repeats your signature across the whole page in a tiled grid, capped at 200 tiles — handy for marking drafts as signed or confidential.' },
      { title: 'Flattened, universal output', desc: 'Signatures, dates, and marks are flattened into the page content on save with pdf-lib, so the signed file opens identically in every PDF reader.' },
    ],
    issues: [
      { issue: 'Signature misses the signature line', detail: 'Freehand placement on a long contract is easy to miss by a few points, especially when the signature line sits at a different height on every page.', fix: 'place once, then drag the item or tap a 3×3 zone button — every page updates together, and the placed-items list removes any mark you want to redo.' },
      { issue: 'Is a typed signature legally binding?', detail: 'A visible signature drawn into the page is not a cryptographic certificate, and some institutions only accept files signed with certificate-based software and an audit trail.', fix: 'use it like a pen signature for everyday forms, waivers, and approvals, and switch to certificate-based e-signature software when a contract explicitly demands that standard.' },
      { issue: 'Hard to aim on scanned pages', detail: 'Scans are flat images with no form fields, so nothing highlights where to sign — you are aiming at pixels, and it is easy to land slightly off the printed line.', fix: 'zoom into the blank area, place the signature, then drag or resize until it sits naturally — scanned pages render in the preview just like any other page.' },
      { issue: 'Signature repeats on pages that don’t need it', detail: 'Repetition across every page is automatic and usually welcome, but cover pages and annexes can end up signed when only the agreement’s final page needed your name.', fix: 'open the placed-items list, check each entry’s page indicator, and remove the unwanted copies there before clicking Apply Signature & Download.' },
      { issue: 'Background box looks wrong around script fonts', detail: 'Script fonts tower far above the baseline, so a background box sized with generic ratios looks loose around Dancing Script or Great Vibes and tight around plain text.', fix: 'the tool measures each glyph’s real ascent and descent when you place an item, so boxes and borders hug the ink — re-place it after switching fonts.' },
    ],
    behindScenes: [
      'Signing runs on pdf-lib, the same pure-JavaScript PDF library used across the suite, and nothing is uploaded. Placed items are written directly into each page’s content stream at your chosen coordinates, with typed text drawn through real embedded fonts and uploaded images embedded as pictures. Because the result is flattened ink rather than an annotation layer, every reader shows exactly the same signed page.',
      'The editor keeps a style snapshot for every placement, so changing fonts or colors later never rewrites marks already on the page. Script fonts get real measured ascent and descent ratios so background boxes hug the ink, Mosaic tiling is capped at 200 tiles to protect performance, and check and cross marks are drawn as genuine line pairs — not font glyphs that could render differently elsewhere.',
    ],
  },

  /* ── /pdf-ocr/ ─────────────────────────────────────────────────────────── */
  '/pdf-ocr/': {
    slug: '/pdf-ocr/',
    toolName: 'PDF OCR',
    taskNoun: 'Running OCR on Scanned PDFs',
    whatIs: [
      'PDF OCR turns scanned PDFs — pages that are really photographs of paper — into searchable documents. The tool runs Tesseract.js, the browser port of the Tesseract engine, entirely on your device: each page is rendered, read character by character, and given an invisible text layer that sits underneath the untouched page image. Afterward the pages look identical but search, select, and copy like any digital PDF.',
      'You choose the printed language — English, Spanish, French, German, Portuguese, or Italian — and whether to process every page or a range like 1-5, 8. Pages that already carry text are detected and copied unchanged. Output options cover a searchable PDF, a plain .txt file, both packed into one ZIP, or an editable text-only PDF, and a confidence score flags weak spots.',
    ],
    whyUse: [
      { title: 'Make archives searchable.', desc: 'Old contracts, deeds, and manuals stored as scans finally get a text layer, so desktop search and document systems can find phrases across decades of files.' },
      { title: 'Keep confidential scans at home.', desc: 'Recognition runs inside your browser and the only download is a language file, so medical or legal scans are never uploaded to a server.' },
      { title: 'Skip what is already digital.', desc: 'Pages with an existing text layer are detected automatically and copied unchanged, so only genuine scans spend time in recognition.' },
      { title: 'Pick the output you need.', desc: 'Save a searchable PDF, a plain text file, both in one ZIP, or an editable text-only PDF — one tool covers four formats.' },
      { title: 'Know how well it worked.', desc: 'An average confidence score and low-confidence word count come with the results, so you know which pages deserve a rescan before trusting the text.' },
    ],
    features: [
      { title: 'Invisible text layer', desc: 'Recognized words sit under the untouched page image, so the scan looks identical while Ctrl+F, selection, and copy-paste all start working.' },
      { title: 'Six-language recognition', desc: 'English, Spanish, French, German, Portuguese, and Italian language packs match the printed text — choosing the right one is the biggest accuracy lever.' },
      { title: 'Whole file or a range', desc: 'Process every page or type pages like 1-5, 8 — ideal for re-running a weak chapter without redoing a 300-page archive.' },
      { title: 'Scan-detail control', desc: 'Choose 150, 200, 300, or 400 DPI for the recognition pass, trading speed against accuracy on faint print or tiny text.' },
      { title: 'Confidence reporting', desc: 'The results panel shows an average confidence score and counts low-confidence words, so weak pages surface before you trust the text.' },
      { title: 'Four output formats', desc: 'Download a searchable PDF, a page-separated .txt file, both packed into one ZIP, or an editable text-only PDF with the page images removed.' },
    ],
    issues: [
      { issue: 'OCR misses words or garbles names', detail: 'Recognition accuracy drops hard on tilted pages, shadows, blur, and wrong-language settings — Tesseract can only read what a clean, straight scan actually shows.', fix: 'rescan at around 300 DPI with the pages straight and shadow-free, and double-check that the selected language matches the printed text before re-running.' },
      { issue: 'First run needs an internet connection', detail: 'The OCR engine itself ships with the page, but each language pack is a 10–15 MB data file fetched from the official tesseract.js CDN on first use.', fix: 'let one run finish while connected — your browser caches the language file, and later sessions recognize documents with no re-download at all.' },
      { issue: 'Digital pages come out unchanged', detail: 'Pages born from Word or exported digitally already contain real text, so OCR would add nothing — the tool detects them and treats them as already searchable.', fix: 'keep the skip-pages-with-text option on — those pages are copied into the result unchanged, and only genuine scans spend time in recognition.' },
      { issue: 'Low-confidence warnings everywhere', detail: 'Words scoring under 60 confidence are counted as low-confidence, and a page full of them usually means faint toner, tiny fonts, or a photo taken instead of a proper scan.', fix: 'raise the scan-detail setting to 300 or 400 DPI and re-run just the weak page range — the results panel shows whether confidence actually improved.' },
      { issue: 'Huge scans take a while', detail: 'Recognition is genuinely compute-heavy: every page is rendered, upscaled, and read word by word on your own CPU, so a hundred-page archive is a long job on older hardware.', fix: 'test your settings on a small page range first, keep the 200 DPI default for drafts, and use the progress bar — cancelling a run mid-job is supported.' },
    ],
    behindScenes: [
      'The pipeline chains three open-source libraries without any server. pdf.js renders each page to a canvas at your chosen scan detail — 150 to 400 DPI, with 200 as the default — then Tesseract.js v6 reads that image in a Web Worker, returning words with bounding boxes and per-word confidence values. Words scoring below 60 are tallied as low-confidence so weak pages surface immediately.',
      'Building the searchable PDF uses pdf-lib: the original page image is copied unchanged into a new document, and recognized text is painted invisibly on top at each word’s bounding box, sized near 12 points so selection behaves naturally. The editable mode goes further, producing a text-only PDF with no page images at all — ideal when you want clean, reflowable content instead of a picture of paper.',
    ],
  },

  /* ── /text-to-pdf/ ─────────────────────────────────────────────────────── */
  '/text-to-pdf/': {
    slug: '/text-to-pdf/',
    toolName: 'Text to PDF Converter',
    taskNoun: 'Converting Text to PDF',
    whatIs: [
      'The Text to PDF Converter turns typed or pasted text — or a loaded .txt file — into a real PDF with selectable, searchable words rather than a screenshot of text. Pick a page size, orientation, font, margins, and line spacing, then click Create PDF: a Word-style editor opens over the generated document so you can refine anything visually before saving.',
      'Formatting works the way office software does: select any passage and make it bold, italic, or underlined, recolor it, highlight it with marker colors, change its font, or insert images anywhere in the flow. Optional page numbers and a bold first-page title round out the layout, and the finished file is built entirely in your browser with pdf-lib — your text never touches a server.',
    ],
    whyUse: [
      { title: 'Real text, not an image.', desc: 'The PDF uses real fonts and true word wrap, so recipients can select, search, and copy every sentence — image-based converters cannot offer that.' },
      { title: 'Edit before you save.', desc: 'The generated document opens in a Word-style editor with formatting and image insertion, so small fixes need no separate word processor.' },
      { title: 'Layout control that matters.', desc: 'Choose A4, Letter, Legal, or A5 in either orientation, set margins and line spacing, and add page numbers or a first-page title.' },
      { title: 'Fonts that travel with the file.', desc: 'Premium Google fonts are embedded into the saved PDF and a Unicode fallback catches exotic symbols, so your text looks right on every device.' },
      { title: 'Private and instant.', desc: 'Paste meeting notes, logs, or manuscripts and get a tidy PDF in seconds — built in the browser with pdf-lib, with no uploads or watermarks.' },
    ],
    features: [
      { title: 'Type, paste, or load .txt', desc: 'Type directly, paste from the clipboard, or load a plain text file — blank lines stay blank lines so structure survives conversion.' },
      { title: 'Word-style formatting', desc: 'Select any passage and apply bold, italic, underline, text color, six marker-highlight colors, or a different font — all drawn into the PDF as shown.' },
      { title: 'Inline images', desc: 'Insert pictures anywhere in the text flow, placing them between paragraphs or beside sentences before the document is rendered onto the page.' },
      { title: 'Full page setup', desc: 'A4, Letter, Legal, or A5 in portrait or landscape, narrow, normal, or wide margins, line spacing of 1.0, 1.15, or 1.5, and font sizes from 8 to 24 pt.' },
      { title: 'Page numbers and title', desc: 'One checkbox draws 1, 2, 3 at the bottom center of every page, and another adds a big bold centered title above the first page.' },
      { title: 'Unicode-safe fonts', desc: 'Helvetica, Times, and Courier handle European text; math symbols like √ and ∑, arrows, and regional scripts are drawn with an embedded DejaVu Sans fallback.' },
    ],
    issues: [
      { issue: 'Layout reflows from my original text', detail: 'The PDF re-wraps every line to fit your chosen font, size, margins, and spacing, so soft line breaks from a notes app or chat window do not survive.', fix: 'expect reflow — that is what makes the text selectable and searchable — and press Enter only where you want a hard break; blank lines stay as paragraph gaps.' },
      { issue: 'Special characters turn into question marks', detail: 'The built-in PDF fonts only draw the WinAnsi European set, and older converters silently replace everything outside it with “?” during export.', fix: 'this converter draws unsupported characters with an embedded DejaVu Sans Unicode fallback, so math symbols, arrows, and scripts like Hindi or Bengali survive into the saved PDF.' },
      { issue: 'The font list looks stuck in the past', detail: 'Helvetica, Times Roman, and Courier are the workhorse defaults, and users who stop there never find the styles that would suit a cover page or personal letter better.', fix: 'open the font picker — the same 16-font catalog as PDF Edit is available, with premium fonts like Roboto, Inter, and Playfair Display embedded into the saved file.' },
      { issue: 'On-screen text size looks off', detail: 'The editor displays points at a fixed 1.15 pixels-per-point factor for comfortable typing, so the screen is not a pixel-exact preview of the printed page.', fix: 'trust the saved file — font sizes from 8 to 24 pt are written to the PDF exactly as chosen, and word wrap matches the real page geometry.' },
      { issue: 'Paragraph breaks vanish after conversion', detail: 'Many text sources collapse blank lines or use single line breaks between paragraphs, so naive converters produce one dense block of text with no structure.', fix: 'this tool preserves blank lines as real gaps in the PDF, and the Word-style editor that opens after Create lets you adjust spacing before saving.' },
    ],
    behindScenes: [
      'The PDF is assembled with pdf-lib and real font programs, not screenshots. Standard text runs through the WinAnsi-compatible built-in fonts, premium Google fonts are fetched from the same origin and embedded via fontkit so they display on any device, and characters the primary font cannot draw fall back to an embedded DejaVu Sans Unicode file. Links are restricted to http, https, mailto, and tel schemes.',
      'Word wrap is calculated per page from the chosen size — A4 through A5 — margins of 36, 54, or 72 points, and spacing of 1.0, 1.15, or 1.5, which is why the output reflows instead of copying your editor’s line breaks. Premium TTFs are cached per session so repeated Create clicks never refetch, and the entire build happens locally — nothing is uploaded.',
    ],
  },

  /* ── /blank-pdf/ ───────────────────────────────────────────────────────── */
  '/blank-pdf/': {
    slug: '/blank-pdf/',
    toolName: 'Blank PDF Maker',
    taskNoun: 'Creating Blank PDF Pages',
    whatIs: [
      'The Blank PDF Maker creates empty PDF pages on demand — 1 to 10,000 of them in a single file, at exactly the size you pick. Choose A4, Letter, Legal, A5, or A3, flip to landscape, or define a custom size in points, millimeters, or inches. A live preview shows the layout as you type, and the whole file is built in your browser with pdf-lib.',
      'Blank is not the only style. Switch the pages to ruled, grid, or dotted paper for instant notebooks and sketching canvases, pick from several paper colors, and tick one box to print small gray page numbers at the bottom center of every page. Because empty pages weigh almost nothing, a hundred-page A4 file downloads in a fraction of a second.',
    ],
    whyUse: [
      { title: 'Exact sizes, no surprises.', desc: 'A4 exports at precisely 595.28 × 841.89 points and custom sizes keep two-decimal precision, so print shops get the dimensions they expect.' },
      { title: 'Pad documents the easy way.', desc: 'Add spare pages for signatures or stamps, or extend a booklet to the next multiple of four so it folds and binds correctly.' },
      { title: 'Test printers without waste.', desc: 'Run a quick blank job to check alignment, margins, and duplex behavior before committing expensive paper to the real print run.' },
      { title: 'Instant notebooks and canvases.', desc: 'Ruled, grid, and dotted pages become printable journal paper or sketching canvases you can import into digital note-taking apps.' },
      { title: 'Free, fast, and private.', desc: 'No signup or watermark, and the PDF is generated locally with pdf-lib — even 10,000 pages build in seconds because empty pages are tiny.' },
    ],
    features: [
      { title: 'Any page count', desc: 'Type any whole number from 1 to 10,000 for plain blank pages — the live preview updates as you type.' },
      { title: 'Six size options', desc: 'A4, Letter, Legal, A5, and A3 ship as presets, plus a custom mode accepting any size from 3 to 14,400 points per side.' },
      { title: 'pt, mm, and inch units', desc: 'Enter custom dimensions in points, millimeters, or inches — 210 × 297 mm converts to exactly 595.28 × 841.89 points with two-decimal accuracy.' },
      { title: 'Four paper patterns', desc: 'Switch between blank, ruled, grid, and dotted backgrounds for journals, sketches, and note templates — patterned paper is capped at 500 pages per file.' },
      { title: 'Paper color palette', desc: 'Pick from several paper shades; pattern lines and page numbers adapt their color automatically so dark paper stays readable.' },
      { title: 'Optional page numbers', desc: 'One checkbox prints a small gray 1, 2, 3 at the bottom center of every page, in portrait or landscape orientation.' },
    ],
    issues: [
      { issue: 'Page count capped when using patterns', detail: 'Plain blank pages go up to 10,000, but choosing ruled, grid, or dotted paper lowers the ceiling to 500 — every patterned page carries real vector drawings.', fix: 'create patterned paper in 500-page batches and combine the files with the PDF merger tool if you need a longer notebook.' },
      { issue: 'Custom size input rejected', detail: 'Custom dimensions are validated against a 3 to 14,400 point range per side, and non-numeric or out-of-range values block the Create button until corrected.', fix: 'switch the unit selector to millimeters or inches if that matches your ruler, and keep each side inside the 14,400-point ceiling.' },
      { issue: 'A4 export off by a fraction', detail: 'Tools that round page geometry to whole numbers shift standard metric sizes slightly, which matters for print workflows expecting true ISO dimensions.', fix: 'the maker keeps two-decimal precision, so 210 × 297 mm exports at exactly 595.28 × 841.89 points — enter metric sizes in the mm unit and the math holds.' },
      { issue: 'File seems too small to be right', detail: 'Users double-check a 100-page PDF weighing a few kilobytes, assuming the download failed — but truly empty pages contain no content worth bytes.', fix: 'open the file and check the page count in any reader — empty pages are legitimately tiny, and the live preview confirms every page exists before you download.' },
      { issue: 'Numbers vanish on colored paper', detail: 'A gray page number tuned for white paper nearly disappears on dark backgrounds, leaving printed journals with invisible pagination on colored sheets.', fix: 'the maker measures paper luminance automatically and flips the number color — and the pattern line color — for dark sheets, so pagination stays legible on any shade.' },
    ],
    behindScenes: [
      'Generation is a pure pdf-lib job: the chosen page size is converted to PDF points, a loop creates that many blank pages, and the document is serialized to bytes in memory. Ruled and grid patterns are drawn as 0.5-point lines on a 24-point grid with a 36-point margin, dotted paper as 0.75-point-radius circles, all as vector geometry rather than images.',
      'That vector approach explains both the speed and the size: an empty A4 page adds almost nothing to the file, so even a 10,000-page document builds in seconds and stays a few kilobytes. The preview reuses the same geometry calculations, paper luminance drives line and number colors, and the download never touches a server — the PDF is created, offered to you, and forgotten.',
    ],
  },

  /* ── /pdf-word-count/ ──────────────────────────────────────────────────── */
  '/pdf-word-count/': {
    slug: '/pdf-word-count/',
    toolName: 'PDF Word Counter',
    taskNoun: 'Counting Words in PDFs',
    whatIs: [
      'The PDF Word Counter measures any PDF’s text without uploading it: drop a file in and pdf.js extracts each page’s text inside your browser, returning words, characters with and without spaces, sentences, paragraphs, and an estimated reading time. A per-page table shows every page’s numbers next to document totals, and pages with no extractable text are flagged as image-only or empty.',
      'Writers check essays against word targets, translators price jobs per word, and editors spot which chapters run long — all without installing anything or creating an account. Limit the count to a range like 1-3, 5, exclude standalone numbers, filter stop words from the keyword list, then copy the totals or download a TXT or CSV report for your records.',
    ],
    whyUse: [
      { title: 'Per-page visibility.', desc: 'A clean table breaks every page down by words and characters, so long chapters and thin pages stand out immediately instead of hiding inside one total.' },
      { title: 'Translator-ready numbers.', desc: 'Price work per word with exact per-page and document totals for words, characters with spaces, and characters without spaces — no estimate, no manual tallying.' },
      { title: 'Scope it to a section.', desc: 'Type a range like 1-3, 5 to count just a chapter or clause instead of trawling through a whole report.' },
      { title: 'More than word counts.', desc: 'Sentences, paragraphs, estimated reading time at your own words-per-minute, and top keywords turn raw counts into a quick content profile.' },
      { title: 'Private counting.', desc: 'Extraction runs in your browser with pdf.js, so NDAs and client manuscripts never leave the device — free, no signup, no watermark.' },
    ],
    features: [
      { title: 'Words and characters per page', desc: 'Every page reports words, characters without spaces, and characters with spaces, with a totals row rolling the whole document up.' },
      { title: 'Per-page table', desc: 'A clean table lists every page with its counts so thin, dense, or empty pages stand out at a glance in long documents.' },
      { title: 'Page ranges', desc: 'Limit the count to pages like 1-3, 5 for chapters, contracts, or a single section of a long report.' },
      { title: 'Reading-time estimate', desc: 'Set your own reading speed from 50 to 1,000 words per minute and the estimated reading time updates instantly.' },
      { title: 'Top keywords', desc: 'A collapsible keyword panel ranks the most frequent words with counts and percentages, with a stop-word toggle and an ignore-numbers switch.' },
      { title: 'TXT and CSV reports', desc: 'Copy totals with one click or download a TXT or CSV report — including the full extracted text — for records and content audits.' },
    ],
    issues: [
      { issue: 'Counts differ from Microsoft Word', detail: 'Every tool tokenizes differently. This counter splits the extracted text layer on spaces and line breaks after rejoining hyphenated breaks, so compound words and footers can shift the number either way.', fix: 'use it as a consistent baseline — the same method runs on every page, and the per-page table shows exactly where the words come from.' },
      { issue: 'Pages flagged “Image-only or empty”', detail: 'Scanned pages are photographs of text with no extractable layer, so the counter honestly reports zero instead of inventing numbers it cannot see.', fix: 'run the pages through the PDF OCR tool first — the added invisible text layer gives the counter real words to measure on the next pass.' },
      { issue: 'Only one chapter needs counting', detail: 'Counting a 400-page report when you need the numbers for a single clause buries the relevant pages in totals you do not care about.', fix: 'type a range like 1-3, 5 before counting — the table, totals, and reports then cover only the pages you listed.' },
      { issue: 'Numbers inflate the word count', detail: 'Dates, page numbers, prices, and years scattered through a document quietly add “words” that distort per-page comparisons and keyword rankings.', fix: 'tick the ignore-standalone-numbers option and the recount excludes them from both the word totals and the top-keyword list.' },
      { issue: 'Online counters demand uploads', detail: 'Translation quotes and content audits often involve confidential manuscripts, and most free counters post the whole file to a server before showing a number.', fix: 'counting here runs entirely in your browser with pdf.js — no upload, no signup, no watermark — so client files stay on your device.' },
    ],
    behindScenes: [
      'Counting runs on pdf.js text extraction inside your browser. Each page’s text is normalized — unicode spaces collapsed, zero-width characters removed, and hyphenated line breaks like docu-ment rejoined — then split on whitespace into words. Paragraph detection splits on blank lines, falling back to sentence-ending newlines when the PDF has none, and standalone numbers can be excluded from the word total.',
      'Reading time divides the total by your custom speed — any value from 50 to 1,000 words per minute, defaulting to 225 — and recalculates instantly when you change it. Top keywords are rebuilt live with an optional stop-word filter, and exports use RFC-4180 CSV escaping with a formula-injection guard so spreadsheet reports open safely. Nothing is uploaded; extraction and counting happen entirely on your device.',
    ],
  },

  /* ── /pdf-links/ ────────────────────────────────────────────────────────── */
  '/pdf-links/': {
    slug: '/pdf-links/',
    toolName: 'PDF Link Editor',
    taskNoun: 'Editing PDF Links',
    whatIs: [
      'The PDF Link Editor lets you add clickable links anywhere in a PDF without touching the page content. Choose whether the link opens a web address or jumps to a page inside the document, then click a word or drag a rectangle on the live preview and type the target — like adding links in Word.',
      'The editor also repairs existing files: it scans every page, counts the link annotations it finds, and lets you strip them all at once or only on the pages you pick. Any link box can be moved, resized, retargeted, or restyled before saving. Standard annotations are written with pdf-lib, so links work in Acrobat, Preview, and browsers.',
    ],
    whyUse: [
      { title: 'Click-to-link simplicity.', desc: 'Click any word on the page and type the address — no coordinate math needed, though exact Left, Top, Right, and Bottom values in PDF points are there when you want them.' },
      { title: 'Two link types.', desc: 'Links can open a web URL in the reader’s browser or jump to a page in the same PDF, with zoom targets like fit-page, fit-width, or a custom percent.' },
      { title: 'Bulk link cleanup.', desc: 'The scanner walks every page, counts the link annotations it finds, and strips all of them — or just the ones on pages you select — in one pass.' },
      { title: 'Fully editable links.', desc: 'Click any link box to move it, resize it, change its target, or restyle its border — nothing is locked until you save.' },
      { title: 'Private and free.', desc: 'pdf.js renders the preview and pdf-lib writes the annotations in your browser. No upload, no signup, no watermark, no daily limit.' },
    ],
    features: [
      { title: 'Text-click linking', desc: 'Click any word to link it, or drag across a phrase to link the whole line — just like adding hyperlinks in a word processor.' },
      { title: 'Rectangle link areas', desc: 'Drag an empty box anywhere on the page to turn a whole region, such as a cover graphic, into one big clickable button.' },
      { title: 'Web and page links', desc: 'Each link opens a web address or jumps to a chosen page, and page links accept zoom presets or a custom percent.' },
      { title: 'Border styling', desc: 'Toggle a visible border and set its color, width, dashed or underline style, and highlight mode so links match your design.' },
      { title: 'Link scanner and remover', desc: 'Scan all pages for link annotations, see the per-page counts, then remove every link or only those on chosen pages.' },
      { title: 'Exact position fields', desc: 'Type precise Left, Top, Right, and Bottom values in PDF points when a click-and-drag placement is not accurate enough.' },
    ],
    issues: [
      { issue: 'Links dead after export', detail: 'Design tools and “flattened” exports often bake in dozens of dead or tracking-heavy links, or lose links entirely when a file passes through another converter.', fix: 'the scanner counts every link annotation on every page, and one click removes all of them so you can re-add clean links.' },
      { issue: 'Print copies still clickable', detail: 'Links are useless on paper, yet PDFs sent to a print shop keep their invisible hot zones, which can look unprofessional or confuse the print operator.', fix: 'strip every link annotation before printing — removal touches only the link objects, so the visible pages stay pixel-identical.' },
      { issue: 'Manuals with no jump links', detail: 'Long manuals and board packs say “see page 12”, but readers must scroll there themselves because nobody added a GoTo link when the file was made.', fix: 'place a page-jump link box over the text and pick the target page — readers click and land on page 12 instantly.' },
      { issue: 'Cover not clickable in email', detail: 'PDFs shared by email open straight to the cover, and a static cover wastes the best spot for a call to action.', fix: 'drag a link rectangle over the whole cover artwork and give it a URL, so the entire first page works like a button.' },
      { issue: 'Coordinate math on other tools', detail: 'Many editors force you to compute link rectangles in cryptic PDF units, and one mistyped number sends the hot zone off the page.', fix: 'click the spot on the rendered preview instead — or type exact Left, Top, Right, and Bottom values in points when precision matters.' },
    ],
    behindScenes: [
      'pdf.js renders the page preview, and when you click or drag, the tool converts your screen coordinates into PDF user-space points measured from the bottom-left of the page. Adding a link writes a /Link annotation into the page’s /Annots array — for a web link it stores a URI action, and for a page jump it stores a destination pointing at the target page with your chosen zoom.',
      'Removal works by walking each page’s /Annots array with pdf-lib and dropping the entries whose subtype is /Link, so text, images, and layout are never re-rendered or recompressed. Imported links keep a reference to their original annotation index, which is how a single link can be deleted while its neighbors survive. Saving produces a standard PDF that every reader opens with clickable links intact.',
    ],
  },

  /* ── /pdf-attachments/ ──────────────────────────────────────────────────── */
  '/pdf-attachments/': {
    slug: '/pdf-attachments/',
    toolName: 'PDF Attachments Manager',
    taskNoun: 'Managing PDF Attachments',
    whatIs: [
      'PDF attachments are complete files that ride along inside a PDF, like email attachments. The PDF Attachments Manager lists every embedded file your document carries — name and size included — whether it lives in the document-level embedded-files tree or sits on a page as a FileAttachment annotation, so you finally know what is hiding inside the file.',
      'From the same screen you can download any attachment back to your device, queue new files of any type to embed, or strip every embedded file in one click. pdf.js reads the file list and pdf-lib writes the changes inside your browser, and the visible pages, text, and layout stay exactly as they were.',
    ],
    whyUse: [
      { title: 'Send data with the document.', desc: 'Attach the spreadsheet behind a report so reviewers can open the numbers without a second email thread.' },
      { title: 'Recover lost originals.', desc: 'Lost the source documents? If they were embedded, one click downloads them straight back out of the PDF.' },
      { title: 'Any file type embeds.', desc: 'Spreadsheets, CSVs, XML data, images, or ZIPs — the PDF standard allows any file, and each gets a sensible MIME type from its extension.' },
      { title: 'Clean before sharing.', desc: 'PDFs can carry forgotten embedded files. Strip them all before publishing or sending the document to a client.' },
      { title: 'Pages stay untouched.', desc: 'Adding or removing attachments only touches the embedded-file entries — the pages, text, images, links, and form fields never change.' },
    ],
    features: [
      { title: 'Full attachment inventory', desc: 'Lists every embedded file with its name and size, covering both document-level entries and per-page FileAttachment comments.' },
      { title: 'One-click extraction', desc: 'Download any attachment to your device — useful when the original file is lost and only lives inside the PDF.' },
      { title: 'Attach any file type', desc: 'Queue spreadsheets, CSVs, XML, images, or ZIPs; the tool embeds the raw bytes with a MIME type guessed from the extension.' },
      { title: 'Custom names and descriptions', desc: 'Give an embedded file its own display name and description, following the same convention PDF readers show in the attachments panel.' },
      { title: 'Remove-all cleanup', desc: 'One click marks every embedded file for removal so you can share a clean copy of the document.' },
      { title: 'Fully local processing', desc: 'pdf.js reads the attachment tree and pdf-lib writes the new one inside your browser — no uploads, no tracking, no copies.' },
    ],
    issues: [
      { issue: 'Hidden files inside a shared PDF', detail: 'Colleagues may have embedded drafts, data exports, or personal documents in a PDF years ago, and nobody remembers what the file carries before it goes out the door.', fix: 'the tool lists every embedded file with its name and size first, so you can review — and strip — the whole payload before sharing.' },
      { issue: 'Lost source documents', detail: 'The report survived but the spreadsheet, XML export, or scanned original behind it was deleted, and rebuilding it from scratch is expensive.', fix: 'if the file was embedded in the PDF, click it in the list and download it straight back to your device.' },
      { issue: 'Handover scattered across emails', detail: 'Contracts, invoices, and drawings split across three different emails get separated, and the recipient ends up assembling the wrong versions of each.', fix: 'embed the contracts, invoices, and drawings into one master PDF so the entire handover travels as a single file.' },
      { issue: 'Attachments invisible in some readers', detail: 'You attached files, but the recipient’s minimal mobile viewer shows no attachments panel, so they assume nothing came along and ask for the files again.', fix: 'the files stay inside the PDF regardless — any standard reader such as Adobe Acrobat extracts them from the attachments side panel.' },
      { issue: 'Audits missing the raw data', detail: 'Auditors want the CSV or XML source data next to the printed report, but filing systems separate the two and the link between them gets lost.', fix: 'embed the raw exports directly in the archived PDF so future audits find the data in place, exactly as filed.' },
    ],
    behindScenes: [
      'pdf.js exposes the document’s embedded-files tree and any FileAttachment annotations, so the listing shows exactly what the file stores — the /Names /EmbeddedFiles name tree for document-level attachments and page-level annotations for comments carrying files. Each entry returns the raw bytes and byte size, which is what powers the size column and the download button. Nothing is parsed or rebuilt; you get the embedded file verbatim.',
      'When you save, pdf-lib writes the requested changes: new files are embedded with their MIME type and optional description, and removals drop the corresponding entries from the embedded-files tree and page annotations. Because only the file containers change, the page content streams are untouched — the document renders identically, and the saved PDF keeps working in every standards-compliant reader.',
    ],
  },

  /* ── /pdf-bookmarks/ ────────────────────────────────────────────────────── */
  '/pdf-bookmarks/': {
    slug: '/pdf-bookmarks/',
    toolName: 'PDF Bookmarks Editor',
    taskNoun: 'Editing PDF Bookmarks',
    whatIs: [
      'Bookmarks — the clickable outline PDF readers show in their sidebar — are stored inside the file itself. The PDF Bookmarks Editor reads your document’s real outline and displays every entry with the page it jumps to, up to two levels deep, exactly the way the reader sidebar shows it. From there you can rename, retarget, reorder, nest, add, or delete entries.',
      'PDFs with no outline work too: start from an empty list, add one bookmark per section, and set its title and page number to build a proper clickable table of contents. Saving writes a fresh standard outline tree with pdf-lib, so the bookmarks appear in Acrobat, Preview, Chrome, Firefox, and phone readers alike.',
    ],
    whyUse: [
      { title: 'Fix scanner-generated junk.', desc: 'Converters name bookmarks “Page 1, Page 2”; rename them to real chapter titles in a couple of minutes instead of living with a useless outline.' },
      { title: 'Add a missing TOC.', desc: 'A flat report gets one bookmark per section, turning a scroll-fest into a document readers can navigate with a click.' },
      { title: 'Correct drifted targets.', desc: 'Rebuilt a document and every bookmark now points a page or two off? Fix each target by hand and save once.' },
      { title: 'Style entries too.', desc: 'Set colors, bold, italic, and whether a parent opens expanded — the reader sidebar reflects the styling, following the PDFCraft bookmark_set_style convention.' },
      { title: 'Private and universal.', desc: 'pdf.js reads the outline and pdf-lib writes the new one in your browser; the saved tree works in every reader.' },
    ],
    features: [
      { title: 'Two-level outline view', desc: 'Shows every existing bookmark with its target page, top level and indented, mirroring the reader sidebar structure.' },
      { title: 'Inline renaming', desc: 'Click the pencil on any row and type a better title — no dialog boxes, no round trips.' },
      { title: 'Page target editing', desc: 'Type the right page number for any entry; a “?” marks bookmarks that pointed at named destinations or external links.' },
      { title: 'Reorder and nest', desc: 'Move entries up and down and indent them one level under a parent to build a Chapters → Sections tree.' },
      { title: 'Add and delete', desc: 'Add new bookmarks to a PDF that has none, and delete empty or duplicated entries left behind by exports.' },
      { title: 'Entry styling', desc: 'Pick a color per bookmark, toggle bold and italic, and control whether a parent row shows its children open in the reader.' },
    ],
    issues: [
      { issue: 'Bookmarks named Page 1, Page 2', detail: 'Scanners and conversion tools generate outline entries from physical pages, so a 300-page book shows a useless list of numbered entries instead of chapter titles.', fix: 'rename each row inline in the editor — two minutes of typing replaces a sidebar nobody wants to open.' },
      { issue: 'No bookmarks at all', detail: 'Many PDFs — from exports to flattened print jobs — ship with no outline, forcing readers to scroll hundreds of pages to find one section.', fix: 'add one bookmark per section, set its title and page number, and save to build a clickable table of contents from scratch.' },
      { issue: 'Targets off by a page or two', detail: 'After merging, splitting, or rebuilding a document, every bookmark can point slightly past its section because pages shifted during the edit.', fix: 'correct each entry’s page number by hand and save once — the new outline lands exactly where the sections now live.' },
      { issue: 'Flat list instead of a tree', detail: 'A long report with fifty top-level bookmarks is as unreadable as no outline; readers need chapters with sections nested underneath.', fix: 'indent entries one level under their parent so the sidebar shows the classic Chapters → Sections hierarchy readers expect.' },
      { issue: 'A bookmark shows ? for its page', detail: 'Entries pointing at named destinations or external web links have no simple page number, so the editor displays a question mark instead of a target.', fix: 'type the correct page number yourself or delete the entry — entries left without a page jump to page 1 when saved.' },
    ],
    behindScenes: [
      'On load, pdf.js resolves the document’s outline tree and walks it recursively, reading each entry’s title and resolving its destination to a concrete page number where one exists. Destinations stored as named targets or URI actions have no page — those rows appear with a “?” marker. The editor caps the display at two levels, matching what the rows you edit can express.',
      'Saving builds a fresh outline from your edited list and writes it into the PDF with pdf-lib as a standard outline dictionary tree — parent and child nodes with titles, destinations, colors, and open/closed flags. The old outline is replaced wholesale, so stale or broken entries cannot survive. Any PDF reader that understands the standard outline shows the rebuilt sidebar immediately.',
    ],
  },

  /* ── /pdf-add-image/ ────────────────────────────────────────────────────── */
  '/pdf-add-image/': {
    slug: '/pdf-add-image/',
    toolName: 'Add Image to PDF',
    taskNoun: 'Adding Images to PDFs',
    whatIs: [
      'Add Image to PDF places logos, photos, stamps, and signatures directly onto PDF pages. Pick an image, set its size, opacity, and rotation, then click anywhere on the live page preview — the image appears instantly and the click point becomes its top-left corner. Place as many images as you like, on as many pages as you like, before saving.',
      'PNG, JPG, WebP, GIF, BMP, and SVG all work, and every image is converted to PNG inside your browser first, so transparent logo backgrounds survive into the final PDF. Switch “Place on” to “Every page” to stamp a letterhead or seal on all pages at the same relative position, or keep it on “This page only” for one-off placements.',
    ],
    whyUse: [
      { title: 'Point-and-click placement.', desc: 'No coordinate boxes or guesswork — click the page preview and the image lands exactly where you clicked, like in PowerPoint.' },
      { title: 'Signatures without scanners.', desc: 'Drop a scanned signature or initials image on the signing spot and skip the print, sign, and scan round trip entirely.' },
      { title: 'Transparency preserved.', desc: 'Images are converted to PNG in the browser first, so transparent logo backgrounds stay transparent in the finished PDF.' },
      { title: 'Stamp every page.', desc: 'One toggle repeats the same image at the same spot on all pages — ideal for letterheads, seals, and repeated logos.' },
      { title: 'Private and free.', desc: 'pdf.js renders the preview and pdf-lib embeds the images in your browser; nothing uploads, no watermark, no signup.' },
    ],
    features: [
      { title: 'Six image formats', desc: 'Accepts PNG, JPG, WebP, GIF, BMP, and SVG; SVGs are drawn at their natural size so they stay crisp.' },
      { title: 'Size, opacity, rotation controls', desc: 'Set width from 3% to 100% of the page, opacity from 5% to 100%, and rotation from 0 to 359 degrees.' },
      { title: 'This page or every page', desc: 'Place an image on the page you are viewing or stamp it on all pages at the same relative position.' },
      { title: 'Placement list with undo', desc: 'Undo removes the last placement on the current page, Clear page wipes them all, and the X removes a single entry.' },
      { title: 'Flip through and place', desc: 'Move between pages with the preview pager and drop images anywhere in the document, not just the first page.' },
      { title: 'WYSIWYG preview', desc: 'What you see in the rendered preview is exactly what pdf-lib writes into the saved PDF — no surprises after download.' },
    ],
    issues: [
      { issue: 'Transparent logos turn white', detail: 'Tools that flatten images to JPG destroy the alpha channel, so a logo with a transparent background lands on the page in a white box.', fix: 'every image is converted to PNG inside the browser first, so transparency carries straight through into the embedded PDF.' },
      { issue: 'Scanned-signature round trips', detail: 'Signing a PDF usually means printing it, signing with a pen, scanning it back, and losing a day — plus the scan quality is worse than the original.', fix: 'add your signature image directly on the signing spot at the size, angle, and opacity that looks right.' },
      { issue: 'Stamping logos page by page', detail: 'Placing a letterhead on a 30-page contract one click at a time is tedious, and hand-placed copies never sit at exactly the same spot.', fix: 'switch “Place on” to “Every page” and one click stamps the image on all pages at the same relative position.' },
      { issue: 'Password-protected files rejected', detail: 'Encrypted PDFs cannot be opened or modified by browser tools, so an upload attempt fails before you get anywhere near the placement step.', fix: 'remove the password in your PDF reader first, save an unprotected copy, then come back and add your images.' },
      { issue: 'Watermark tools that over-stamp', detail: 'Watermark utilities apply one text or logo across every page in preset positions — wrong for a single signature, a portrait, or an evidence photo.', fix: 'this tool places images anywhere you click, per page, with individual size, opacity, and rotation for each placement.' },
    ],
    behindScenes: [
      'pdf.js renders the page preview, and your image handling happens entirely in the browser: each file is decoded and converted to PNG at its natural size — SVG files are drawn to their intrinsic dimensions so they stay sharp. Placement stores a rect in PDF points computed from your click and the chosen width percentage, plus the opacity and rotation values you set.',
      'When you click “Add Images & Download”, pdf-lib embeds each picture and calls page.drawImage() for every placement — on the target page only, or across every page at the same relative position. Nothing is re-rendered or recompressed; the pages keep their original content streams, and only the new image XObjects are added before the file is saved.',
    ],
  },

  /* ── /pdf-booklet/ ──────────────────────────────────────────────────────── */
  '/pdf-booklet/': {
    slug: '/pdf-booklet/',
    toolName: 'PDF Booklet Maker',
    taskNoun: 'Making PDF Booklets',
    whatIs: [
      'The PDF Booklet Maker re-orders your pages into print-imposed layouts ready for folding and stapling. Booklet mode uses the classic saddle-stitch sequence — for a 12-page PDF the sheets carry [12 | 1], [2 | 11], [10 | 3], [4 | 9], [8 | 5], [6 | 7] — laid two-up on landscape sheets, so after printing double-sided and folding in half the pages read 1, 2, 3… in order.',
      'Not folding? N-up mode places 2 or 4 pages per sheet in plain reading order — 2 side by side or 4 in a 2×2 grid — the easiest way to save paper on big printouts. Pages are embedded as vector content and scaled to fit, never screenshotted, so text stays crisp at any print size, and the whole imposition runs in your browser with pdf-lib.',
    ],
    whyUse: [
      { title: 'Magazine-quality folding.', desc: 'Blank pages are added automatically so the count is divisible by 4 and every sheet has a front and back — exactly what print shops do.' },
      { title: 'Print-shop ready output.', desc: 'Landscape sheets come out already paired; just print double-sided with “flip on short edge”, fold the stack, and staple.' },
      { title: 'Paper-saving N-up.', desc: 'Four-up mode puts four slides on one sheet — a 40-page deck becomes 10 sheets — without reordering anything.' },
      { title: 'Vector sharpness kept.', desc: 'Original pages are embedded and scaled, not re-rendered as images, so text and diagrams stay crisp at any print size.' },
      { title: 'Flexible sheet setup.', desc: 'Choose Auto, A4, or Letter landscape sheet sizes and adjust the margin between pages before you build.' },
    ],
    features: [
      { title: 'Saddle-stitch imposition', desc: 'Re-orders every page into the classic booklet sequence — last page beside page 1, working inward — so the folded stack reads in order.' },
      { title: 'Two-up landscape sheets', desc: 'Each sheet carries a left and right page face, ready to print double-sided, fold in the middle, and staple.' },
      { title: 'Automatic blank padding', desc: 'Page counts not divisible by 4 get blank pages added at the end so every sheet front and back is filled.' },
      { title: 'N-up mode (2 or 4)', desc: 'Places 2 or 4 pages per sheet in plain reading order — a 2×2 grid for handouts — with no resequencing.' },
      { title: 'Sheet size and margin', desc: 'Pick Auto, A4, or Letter landscape output and set the margin between imposed pages to fit your printer.' },
      { title: 'Fully local with pdf-lib', desc: 'All imposition happens inside your browser using pdf-lib — no uploads, no signup, no watermark, no daily limit.' },
    ],
    issues: [
      { issue: 'Hand-sorting pages for folding', detail: 'Making a booklet manually means renumbering and shuffling a printed stack so page 1 lands next to the back cover — error-prone and maddening past 8 pages.', fix: 'the tool re-orders every page into the saddle-stitch sequence automatically, so print, fold, and staple just works.' },
      { issue: 'Print dialog re-orders everything', detail: 'Printer drivers offer their own booklet settings that fight with the file — or lack them entirely — leaving pages duplicated, mirrored, or shuffled.', fix: 'the imposed PDF already carries the final order, so print it plainly double-sided with “flip on short edge” and nothing reshuffles.' },
      { issue: 'Blurry output from image-based imposition', detail: 'Some online booklet tools rasterize pages before placing them, turning crisp vector text into fuzzy screenshots that fall apart when printed.', fix: 'pages are embedded as original vector content and scaled to fit each sheet, so text stays sharp at any print size.' },
      { issue: 'Odd page counts break the fold', detail: 'A 10-page file cannot fold cleanly because booklets need a page count divisible by 4 — every sheet needs a front and a back.', fix: 'blank pages are added at the end automatically, the same trick print shops use, so every sheet folds with a full front and back.' },
      { issue: 'Desktop suite overkill for one zine', detail: 'Professional imposition lives in paid desktop suites with steep learning curves — absurd overkill for an 8-page zine or a wedding program.', fix: 'upload, pick booklet or N-up, choose the sheet size and margin, and download an imposition-ready PDF in seconds, free.' },
    ],
    behindScenes: [
      'Booklet mode first pads the page count up to the next multiple of 4 with blank pages, then walks inward from both ends of the document: the last page pairs with page 1 on the first sheet face, page 2 pairs with the second-to-last on its back, and so on. Each pair is placed two-up on a landscape sheet — left face and right face — following the classic saddle-stitch imposition formula.',
      'N-up mode skips resequencing entirely: it scales each source page to fit its cell and draws 2 side by side or 4 in a 2×2 grid per sheet in reading order. Because pdf-lib embeds the original pages as form XObjects, the imposed output keeps full vector fidelity — no screenshots, no recompression. Everything builds in your browser, and the finished file downloads ready for printing.',
    ],
  },

  /* ── /pdf-form-filler/ ──────────────────────────────────────────────────── */
  '/pdf-form-filler/': {
    slug: '/pdf-form-filler/',
    toolName: 'PDF Form Filler',
    taskNoun: 'Filling PDF Forms',
    whatIs: [
      'The PDF Form Filler lists every interactive field in your PDF — text boxes, checkboxes, radio groups, and dropdowns including multi-select lists — with each field’s name, type, and current value. Type your answers straight into the list, watch the filled counter update live, then click “Fill Form” to write the values into the document. No printing, no scanning, no uploading.',
      'An optional “Flatten after filling” toggle bakes the answers permanently into the page so nobody can edit them later — ideal for final versions you email or file. Only the field values change: page text, images, fonts, and layout are untouched, with no re-render and no recompression. Everything runs in your browser with pdf-lib, so contracts and tax forms never leave your device.',
    ],
    whyUse: [
      { title: 'One list, every field.', desc: 'Fields are listed by name and type with their current values — no hunting through the page for tiny interactive boxes.' },
      { title: 'Flatten for final copies.', desc: 'The optional flatten bakes answers into the page so the filled form becomes a regular, uneditable page before you send it.' },
      { title: 'Start over cleanly.', desc: 'The Clear fields button resets every answer without removing the form itself, so you can refill with different values.' },
      { title: 'Nothing else changes.', desc: 'Only field values are written — the pages, fonts, and layout stay intact with no re-render, no recompression, and no quality loss.' },
      { title: 'Private and free.', desc: 'Filling runs entirely in your browser with pdf-lib. No upload, no signup, no watermark, no daily limit, on any device.' },
    ],
    features: [
      { title: 'Full field inventory', desc: 'Lists every form field with its name, type, and current value, read straight from the PDF’s AcroForm dictionary.' },
      { title: 'All common field types', desc: 'Fill text boxes, checkboxes, radio button groups, dropdowns, and multi-select option lists — the field types real forms use.' },
      { title: 'Live filled counter', desc: 'A counter tracks how many fields hold values as you type, so you can see progress at a glance.' },
      { title: 'Clear fields button', desc: 'Resets every answer to empty without deleting the form itself — perfect for refilling a template with new client data.' },
      { title: 'Optional flatten', desc: 'Bakes the filled answers into the page content permanently, making the form uneditable for final, emailed, or filed copies.' },
      { title: 'Signature-aware handling', desc: 'Signature fields and plain buttons are listed but clearly marked, so you know to finish them in your PDF reader.' },
    ],
    issues: [
      { issue: 'Form shows no fillable fields', detail: 'Scanned forms are just pictures of boxes — there is no AcroForm, so interactive fillers load an empty field list and you are stuck.', fix: 'use the Add Text to PDF tool to type on top of those pages instead, since no real fields exist to fill.' },
      { issue: 'Recipients can edit your answers', detail: 'A filled but unflattened form still contains editable fields, so anyone with a PDF editor can quietly change the values you submitted.', fix: 'turn on Flatten after filling — the answers are baked into the page and the form becomes a regular, unchangeable page.' },
      { issue: 'Printing and scanning to sign', detail: 'The classic workflow — print the form, fill it by hand, scan it, email a blurry copy — wastes paper and time on every signature.', fix: 'fill the fields in the browser and download a crisp copy; finish the signature field in your PDF reader if it has one.' },
      { issue: 'Weird characters garbled in fields', detail: 'PDF form fields use the WinAnsi encoding, so curly quotes, dashes, and other characters typed outside it can garble or vanish from the saved form.', fix: 'the filler maps curly quotes and dashes to their WinAnsi equivalents and strips unsupported symbols, so every field saves cleanly.' },
      { issue: 'Online fillers demand uploads', detail: 'Web form fillers upload your contract, tax form, or medical paperwork to a server for processing — a privacy risk for sensitive documents.', fix: 'pdf-lib does all the work inside your browser, so the form never leaves your device and nothing is stored anywhere.' },
    ],
    behindScenes: [
      'On load, pdf-lib reads the document’s AcroForm dictionary and walks the field tree, classifying each entry as a text field, checkbox, radio group, or dropdown and reading its current value. The interactive list mirrors that structure, and the filled counter updates as you edit. Signature fields and pushbuttons are surfaced in the list but not fillable, because they need cryptographic or action handling a form filler should not fake.',
      'When you click “Fill Form”, pdf-lib writes each answer into the field’s value entry; text is sanitized to WinAnsi first, mapping curly quotes, dashes, and ellipses to safe equivalents so nothing garbles. With flatten enabled, the field values are stamped into the page content and the interactive widgets are removed, locking the answers. The pages themselves are never re-rendered, so quality is identical.',
    ],
  },

  /* ── /pdf-form-maker/ ──────────────────────────────────────────────────── */
  '/pdf-form-maker/': {
    slug: '/pdf-form-maker/',
    toolName: 'PDF Form Maker',
    taskNoun: 'Creating Fillable PDF Forms',
    whatIs: [
      'The PDF Form Maker is a free browser tool that adds real fillable form fields to a PDF that has none. You pick a field type — text field, checkbox, dropdown, radio group, list box, or push button — and drag on the live page preview to draw the box exactly where the answer should go. Every field is saved as a standard AcroForm field, the same kind Adobe Acrobat creates.',
      'The right panel lists every field with its name, type, and page number, so you can rename fields, add dropdown choices one per line, group radio boxes, and delete mistakes at any time. Rendering runs on pdf.js and the fields are written with pdf-lib — all inside your browser, with no upload, no signup, and no watermark.',
    ],
    whyUse: [
      { title: 'Fields work in every reader.', desc: 'Fields are written as standard AcroForm objects, so Adobe Reader, macOS Preview, Chrome, Edge, Foxit, and mobile PDF apps can all fill and save the form.' },
      { title: 'Place fields by drawing, not guessing.', desc: 'Drag each box directly on the page preview, page by page — the same drag-to-draw workflow desktop form builders use, with no coordinate math.' },
      { title: 'Tune every field, not just place it.', desc: 'Rename auto names, mark fields required or read-only, set tooltips, cap characters, preset default text, and choose text alignment for each box.' },
      { title: 'Private by design.', desc: 'Your PDF never leaves your device — pdf.js renders the preview and pdf-lib writes the fields entirely inside your browser, with no uploads and no tracking.' },
      { title: 'Free with no limits.', desc: 'No signup, no account, no watermark, no daily cap — build as many fillable forms as you want, as often as you want.' },
    ],
    features: [
      { title: 'Six field types', desc: 'Text fields, checkboxes, dropdowns, radio groups, list boxes, and push buttons — the full AcroForm toolkit for applications, surveys, and intake forms.' },
      { title: 'Drag-to-draw placement', desc: 'Press and drag on the preview to draw each box; anything smaller than 8 × 8 points counts as an accidental click and is ignored.' },
      { title: 'Auto names with inline renaming', desc: 'Every field gets a unique name like TextField2 or Dropdown1 that you can rename in the fields list; duplicate names are blocked before saving.' },
      { title: 'Per-field property controls', desc: 'Multiline text, character limits, default values, font size, and alignment; dropdowns can accept custom typed answers and list boxes can allow multiple picks.' },
      { title: 'Border and fill colors', desc: 'Pick a border color and a fill color that apply to every field you draw, so forms match your document’s style.' },
      { title: 'Page-by-page workflow', desc: 'Prev/next page navigation, a fields list with page numbers, plus Clear page and Clear all controls for quick cleanups.' },
    ],
    issues: [
      { issue: 'The PDF looks like a form but is flat', detail: 'Most PDFs exported from Word or scanned on a phone contain no form fields at all, so clicking does nothing and people print the page to fill it by hand.', fix: 'draw real AcroForm fields — text boxes, tick boxes, dropdowns, and radio groups — straight onto the page preview and save a genuinely fillable file.' },
      { issue: 'Radio buttons all tick at once', detail: 'If each radio box is created as its own standalone checkbox, every option can be selected together, which makes multiple-choice questions meaningless.', fix: 'draw one small box per choice while the same group name is selected — the boxes join one radio group, so picking one choice automatically clears the others.' },
      { issue: 'Dropdown has nothing to pick', detail: 'A dropdown drawn without its option list shows up empty in the filled PDF, forcing recipients to guess what belongs in the field.', fix: 'type the choices one per line in the fields list after drawing the box; each line becomes an option, and you can allow custom typed answers too.' },
      { issue: 'Auto names like TextField2 confuse everyone', detail: 'Dozens of default names make the exported form hard to maintain and cause trouble for scripts or form-filling tools that reference fields by name.', fix: 'rename any field inline in the fields list; the save step also blocks duplicate and empty names so the finished form stays clean.' },
      { issue: 'Fields land slightly off or overlap the text', detail: 'Placing boxes blind, without seeing the page underneath, produces fields that cover labels or float in the wrong spot.', fix: 'draw directly on the live page preview and use the fields list to click a row, spot it on the page, then adjust or delete it before saving.' },
    ],
    behindScenes: [
      'While you edit, pdf.js renders each page onto a canvas and your drags are recorded as rectangles in screen space. Those rectangles are converted into PDF points with the bottom-left origin flipped from screen space, and anything smaller than 8 × 8 points is discarded as an accidental click. Fields live in a per-page list, so the preview, the dashed overlays, and the fields panel always show the same data.',
      'On save, pdf-lib loads the original bytes, creates a standard AcroForm dictionary, and builds one field object per box — PDFTextField, PDFCheckBox, PDFDropdown, PDFRadioGroup, PDFListBox, or PDFButton — then writes per-field flags: required, read-only, multiline, maximum length, alignment, default text, pre-ticked checkboxes, editable combos, and the /TU tooltip. A 100 MB per-file guard keeps oversized documents from crashing the tab, and the finished PDF is handed straight to download.',
    ],
  },

  /* ── /pdf-grayscale/ ─────────────────────────────────────────────────────── */
  '/pdf-grayscale/': {
    slug: '/pdf-grayscale/',
    toolName: 'PDF Grayscale Converter',
    taskNoun: 'Converting PDFs to Grayscale',
    whatIs: [
      'The PDF Grayscale Converter is a free browser tool that turns color PDF pages into true gray. It renders each chosen page at your chosen resolution, converts every pixel to gray using standard luminance weights, and rebuilds the document. Pick Standard (120 DPI), High (150 DPI), or Max (200 DPI) quality, choose JPEG or PNG page output, and convert every page or just the ones you type, like 1-5, 8.',
      'Converted pages become high-quality images, so their text is no longer selectable — the same trade-off desktop converters make — while pages you skip keep their original text and vectors untouched. Gray JPEG carries one channel instead of three, so color scans typically shrink by 50-80%. Everything runs in your browser with pdf.js and pdf-lib; nothing is uploaded to any server.',
    ],
    whyUse: [
      { title: 'Print for less.', desc: 'Print shops charge more for color. Convert a PDF to gray before sending it and keep the bill down on every handout and report.' },
      { title: 'Pick the sharpness you need.', desc: 'Standard 120 DPI suits text documents and gives the smallest files, High 150 DPI suits photo scans, and Max 200 DPI is built for print.' },
      { title: 'Convert only some pages.', desc: 'Type a range like 1-5, 8 and only those pages are grayed; everything you leave out keeps its original quality and selectable text.' },
      { title: 'Smaller files for free.', desc: 'One gray channel instead of three means color scans commonly lose 50-80% of their size after conversion, with no upload required.' },
      { title: 'Private by design.', desc: 'The whole conversion runs inside your browser with pdf.js and pdf-lib — no uploads, no server copies, no tracking of your documents.' },
    ],
    features: [
      { title: 'One-click conversion', desc: 'Click Convert to Grayscale and every chosen page is re-rendered in true gray — no tinted scans, no half-gray photos.' },
      { title: 'Three quality levels', desc: 'Standard (120 DPI), High (150 DPI), and Max (200 DPI) balance file size against sharpness for screens, scans, and print.' },
      { title: 'JPEG or PNG output', desc: 'JPEG pages keep files small; PNG pages stay lossless. Choose per conversion in the settings drawer.' },
      { title: 'Partial page ranges', desc: 'Enter pages like 1-5, 8 to gray only part of the document; skipped pages are copied over unchanged.' },
      { title: 'Gray or color preview', desc: 'Flip the preview between gray and color to check the result before you download.' },
      { title: 'Conversion stats', desc: 'The result card reports pages converted, pages that were already gray, and the exact size of the output file.' },
    ],
    issues: [
      { issue: 'Color printing charges pile up', detail: 'Offices and print shops bill extra per color page, and a 30-page report sent as-is can triple the cost of a simple print run.', fix: 'convert the whole document to gray at Standard 120 DPI first — the gray copy prints cheap and still reads perfectly.' },
      { issue: 'Scanned pages carry a yellow or gray tint', detail: 'Phone-scanned documents often have uneven background color, so pages look dirty and inconsistent when printed or shared.', fix: 'run a full conversion so every pixel is remapped to true gray and the whole document looks evenly scanned.' },
      { issue: 'Text is no longer selectable after converting', detail: 'Grayscale conversion re-renders pages as images, which is exactly how desktop converters behave — but it surprises people who search or copy text afterward.', fix: 'list only the pages that truly need graying in the Pages field; every page you skip keeps its original selectable text and vectors.' },
      { issue: 'The file is still too big to email', detail: 'Converting at Max 200 DPI keeps every detail but produces large image pages, which defeats the point when you just need a readable copy.', fix: 'pick Standard quality with JPEG output — it is sized for text documents and gives the smallest files of the three levels.' },
      { issue: 'Photos look washed out on an e-reader', detail: 'E-ink devices like Kindle and Kobo already display in shades of gray, so color backgrounds and photos convert badly on the device itself.', fix: 'convert at High 150 DPI before sideloading so photos and backgrounds stay readable on the gray screen.' },
    ],
    behindScenes: [
      'The quality setting maps to a render density: 120, 150, or 200 DPI, paired with a JPEG encoding quality of 0.75, 0.85, or 0.92. Each chosen page is rendered by pdf.js onto a canvas at that density, then every pixel’s red, green, and blue values are collapsed into one luminance value using the standard perceptual weights, producing even, true gray with no color cast.',
      'Encoded pages are handed to pdf-lib, which builds a fresh document: converted pages become embedded images at your chosen quality, while any pages left out of the Pages field are copied over unchanged, preserving their text, fonts, and vectors at full fidelity. A 100 MB per-file guard (300 MB per batch) keeps big scans from crashing the tab, and the finished file exists only in your browser’s memory until you download.',
    ],
  },

  /* ── /pdf-header-footer/ ─────────────────────────────────────────────────── */
  '/pdf-header-footer/': {
    slug: '/pdf-header-footer/',
    toolName: 'PDF Header & Footer Tool',
    taskNoun: 'Adding Headers and Footers to PDFs',
    whatIs: [
      'The PDF Header & Footer Tool stamps your text onto every page of a PDF. It gives you six slots — header left, center, and right plus footer left, center, and right — filled with live tokens like {n} for the current page, {total} for the page count, and {date} for today. Seventeen fonts, a 6-48 pt size range, custom color, and four margin presets let you style it, with a live page-1 preview included.',
      'A second tab handles Bates numbering for legal and government work: set a prefix, suffix, start number, and zero-padded width, load as many PDFs as you like, and the sequence runs continuously across all of them — one stamped PDF per input, downloaded together as a single ZIP. Everything is done locally with pdf-lib and JSZip, so your files never touch a server.',
    ],
    whyUse: [
      { title: 'Cite pages exactly.', desc: 'Tokens like Page {n} of {total} print a live page number on every page, so printed copies stay organized and easy to reference.' },
      { title: 'Bates numbering built in.', desc: 'Stamp zero-padded legal numbers like ABC-000001 with your own prefix, suffix, start number, and width — the way law firms and hospitals cite pages.' },
      { title: 'Match your brand.', desc: 'Seventeen fonts across Sans, Serif, Signature, Display, and Mono groups, sizes from 6-48 pt, custom color, and four margin presets.' },
      { title: 'Zero quality loss.', desc: 'Stamping is a small text overlay — your original text, images, and fonts stay exactly as they were, with no re-render or recompression.' },
      { title: 'Private by design.', desc: 'Everything runs in your browser with pdf-lib and JSZip; there is no upload, no server copy, and no tracking of your documents.' },
    ],
    features: [
      { title: 'Six text slots', desc: 'Fill any combination of header left, center, right and footer left, center, right — different text in every slot.' },
      { title: 'Live tokens', desc: '{n}, {total}, and {date} expand per page, with extra {n-of-total} and {n/total} forms and selectable date formats.' },
      { title: 'Margin presets', desc: 'None, Small, Medium, and Large map to 2, 8, 28, and 56 pt from the page edge, keeping text clear of your content.' },
      { title: 'Bates numbering controls', desc: 'Prefix, suffix, start number, and a zero-padded width from 1 to 12 digits, placed in any of nine page zones.' },
      { title: 'Batch stamping with ZIP', desc: 'Load many PDFs in the Bates tab and the counter runs continuously across all files, in order, with one stamped PDF per input zipped together.' },
      { title: 'Live preview before stamping', desc: 'The first page is rendered with your slots, font, size, color, and margins applied, so overlaps are caught before you commit.' },
    ],
    issues: [
      { issue: 'The header covers my existing content', detail: 'PDFs that already carry a footer or sit close to the page edge get overlapped when new text lands on the same spot.', fix: 'pick a different slot or a bigger margin preset — None, Small, Medium, and Large sit 2, 8, 28, and 56 pt from the edge — and check the live page-1 preview first.' },
      { issue: 'Every page shows the same number', detail: 'Typing Page 3 into a slot writes that literal text onto all pages, because plain text is not tied to the page it lands on.', fix: 'use the {n} token instead — it expands to the current page number, and {total} adds the document’s page count.' },
      { issue: 'Bates numbers restart at 1 in every file', detail: 'Stamping each PDF separately resets the sequence, so a multi-file case bundle ends up with duplicate numbers that clerks cannot cite.', fix: 'load all the PDFs into the Bates Numbering tab, where one continuous counter runs across every file in order and returns the stamped set as a ZIP.' },
      { issue: 'Fancy characters turn into garbage', detail: 'PDF standard fonts can only encode the WinAnsi set, so curly quotes, em dashes, and emoji in your text can break or vanish.', fix: 'the tool swaps curly punctuation for plain equivalents and strips unsupported characters automatically, so stamping never hard-fails on pasted text.' },
      { issue: 'Scanned pages arrive with no numbering at all', detail: 'Phone scans and photo exports have no margins or footers, so printed stacks get shuffled and pages lose their order.', fix: 'stamp the date in the header and Page {n} of {total} in the footer; the text overlay works on any page, scanned or not.' },
    ],
    behindScenes: [
      'The stamping engine is pdf-lib running entirely in your browser. For every page it embeds your chosen font — premium fonts are embedded into the PDF on the spot — measures the text with widthOfTextAtSize to align it, and draws it at an anchor computed from the margin preset (2, 8, 28, or 56 pt from the page edge) plus a small 4 pt padding. Tokens are expanded per page: {n}, {total}, and {date} in your chosen format.',
      'Bates mode validates the prefix and suffix at 128 characters or fewer, sanitizes both through the same WinAnsi filter as the text slots, and clamps the digit width between 1 and 12. The counter starts at your start number and is zero-padded per page, stamped into any of nine zones (top, middle, or bottom × left, center, or right — bottom-right by default). Each input PDF yields one stamped file, and JSZip bundles the batch into one download.',
    ],
  },

  /* ── /pdf-image-extract/ ─────────────────────────────────────────────────── */
  '/pdf-image-extract/': {
    slug: '/pdf-image-extract/',
    toolName: 'PDF Image Extractor',
    taskNoun: 'Extracting Images from PDFs',
    whatIs: [
      'The PDF Image Extractor walks every page of your PDF, finds every embedded picture the page paints, and decodes each one exactly as the PDF stores it — at its true pixel size, not as a screenshot. Results appear in a gallery preview, then everything is packed into one ZIP with file names like page-1-img-1 so you always know where each image came from.',
      'You can save images as PNG or JPEG, skip tiny icons with an adjustable threshold (64 pixels on the shorter side by default), keep or drop duplicates, and limit the scan to pages like 1-5, 8. The extraction runs on pdf.js and JSZip entirely inside your browser — free, with no signup, no watermark, and no upload.',
    ],
    whyUse: [
      { title: 'Original quality, not screenshots.', desc: 'Images are decoded exactly as the PDF stores them, so logos, photos, and charts keep their real pixel size and come out crisp.' },
      { title: 'Everything in one pass.', desc: 'One click scans every page and packs the results into a single ZIP — no screenshotting or cropping page by page.' },
      { title: 'Filter out the clutter.', desc: 'The skip-tiny filter removes small icons and bullets, and duplicate detection keeps images that repeat across pages only once.' },
      { title: 'Target just the pages you need.', desc: 'Enter a range like 1-5, 8 to skip the rest of a long catalog or report and get a smaller, cleaner result set.' },
      { title: 'Private by design.', desc: 'Extraction runs in your browser with pdf.js and JSZip — no uploads, no server copies, and no tracking of your files.' },
    ],
    features: [
      { title: 'Full-document image scan', desc: 'The tool walks the drawing commands of every page, so images hidden deep in a 200-page catalog still get found.' },
      { title: 'PNG or JPEG output', desc: 'PNG is lossless and best for logos, charts, and screenshots; JPEG files are smaller and best for photos.' },
      { title: 'Adjustable tiny-image filter', desc: 'Skip images under a threshold — 64 pixels on the shorter side by default — or set it to zero to keep everything.' },
      { title: 'Duplicate detection', desc: 'Images repeated on many pages are detected and saved once, so a repeated logo does not flood your ZIP.' },
      { title: 'Gallery preview', desc: 'Every extracted image is shown in a gallery before download, so you can confirm what you are getting.' },
      { title: 'Ordered ZIP naming', desc: 'Files are named page-1-img-1, page-2-img-2 and so on, which makes citing images in reports and evidence lists easy.' },
    ],
    issues: [
      { issue: 'Fewer images came out than expected', detail: 'The skip-tiny filter removes small icons and bullets by default, and images repeated across pages are saved only once — both surprise people on the first run.', fix: 'lower the minimum size or set it to zero and turn off duplicate detection in the settings; the gallery then shows every picture the pages paint.' },
      { issue: 'A “photo” in the PDF never appears', detail: 'Some PDFs draw pictures as vector graphics or text rather than raster images, and those are not stored as images at all.', fix: 'no extractor can pull them as image files; for those pages, render the page to an image instead, and use this tool for everything the PDF stores as real pictures.' },
      { issue: 'Logos come out blurry from screenshots', detail: 'Snapping a screenshot captures the picture at screen resolution, which shrinks and resamples the original embedded image.', fix: 'extract instead of screenshotting — the tool decodes each image exactly as stored, so the file you get is the true original pixel data.' },
      { issue: 'A catalog floods you with hundreds of files', detail: 'Product catalogs and slide decks can embed hundreds of pictures, and grabbing all of them makes a ZIP nobody wants to sort.', fix: 'type the pages you care about, like 1-5, 8, in the Pages field so only that section is scanned and packed.' },
      { issue: 'JPEG artifacts ruin charts and logos', detail: 'JPEG compression is built for photographs, and line art saved as JPEG shows ringing and blur around the edges.', fix: 'switch the output format to PNG — it is lossless and keeps text, line art, and flat-color graphics perfectly sharp.' },
    ],
    behindScenes: [
      'The extractor drives pdf.js from the outside: it walks the operator list of each page, catches every paintImageXObject call, and resolves the image payload from pdf.js’s two object stores — the page-local store and the global cache that holds images reused across pages. Optional transparency masks (smask data) are applied during decode, so images with soft edges come out looking the way the page shows them.',
      'Each decoded image is drawn to a canvas and encoded as PNG or JPEG, then the run is deduplicated so identical payloads are kept once. Results are named page-N-img-M, previewed in a gallery grid, and bundled with JSZip into a single archive. A run token cancels in-flight work if you swap files mid-scan, so a slow extraction can never write stale results into a fresh session.',
    ],
  },

  /* ── /pdf-annotate/ ───────────────────────────────────────────────────────── */
  '/pdf-annotate/': {
    slug: '/pdf-annotate/',
    toolName: 'PDF Annotator',
    taskNoun: 'Annotating PDF Files',
    whatIs: [
      'The PDF Annotator lets you mark up any PDF on a live page preview. Draw translucent highlights, rectangle and ellipse outlines, straight lines and arrows, freehand pen ink, strikethrough and squiggly underlines, text boxes, sticky notes, polygons, and rubber stamps like APPROVED, DRAFT, and CONFIDENTIAL. Ten colors, adjustable stroke width, highlight opacity, and note text size give you full control, and an eraser deletes any mark you regret.',
      'Marks are flattened into the page content as real vector graphics and text, not removable comment bubbles, so every PDF reader shows and prints them exactly as you drew them. Nothing is written into the file until you click Apply Marks & Download, and undo plus clear-page let you redraw as often as you like. It runs entirely in your browser on pdf.js and pdf-lib.',
    ],
    whyUse: [
      { title: 'Marks survive every reader.', desc: 'Flattened vector marks print and display identically in Adobe Reader, Preview, browsers, and mobile apps — no missing-comment surprises.' },
      { title: 'The right tool for every mark.', desc: 'Fourteen markup tools plus an eraser cover highlighting, proofreading lines, shapes, freehand ink, notes, and approval stamps in one place.' },
      { title: 'Undo until it is right.', desc: 'Nothing touches the file until you click Apply — undo the last mark, redo it, or clear the page and start over.' },
      { title: 'Works on scans, phones, and styluses.', desc: 'Scanned pages render as images and marks draw on top; on mobile the canvas ignores accidental scroll while you draw with a finger or stylus.' },
      { title: 'Private by design.', desc: 'pdf.js renders the preview and pdf-lib writes the marks inside your browser — no uploads, no server copies, no tracking.' },
    ],
    features: [
      { title: 'Highlight with adjustable opacity', desc: 'Drag over any area for a translucent highlight that sits over text or scans without hiding what is underneath.' },
      { title: 'Shapes with fill and endings', desc: 'Rectangles, ellipses, lines, and arrows support interior fill colors and line-ending styles, plus polygons and connected polylines.' },
      { title: 'Proofreading lines', desc: 'Strikethrough, squiggly underline, and plain underline drag straight over text passages — the classic markup trio for reviews.' },
      { title: 'Notes, text boxes, and stamps', desc: 'Drop sticky notes with wrapped text, place free text boxes, and stamp approval labels like APPROVED, FINAL, VOID, or CONFIDENTIAL.' },
      { title: 'Ten-color palette and width control', desc: 'Yellow, red, green, blue, black, orange, purple, pink, gray, and white, with sliders for stroke width, highlight opacity, and note text size.' },
      { title: 'Erase and full history', desc: 'The eraser deletes any mark it touches, and undo/redo (Ctrl+Z, Ctrl+Y) walks your changes back page by page.' },
    ],
    issues: [
      { issue: 'Comment annotations vanish in other apps', detail: 'Reader-dependent comment annotations rely on the viewer supporting them, so notes and highlights added in one app can disappear in another or on paper.', fix: 'this tool flattens every mark into the page content as vector graphics, so all readers and printers show exactly what you drew.' },
      { issue: 'Highlights bury the text underneath', detail: 'A fully opaque highlight hides the words it covers, which makes marked-up contracts and study sheets unreadable.', fix: 'lower the highlight opacity slider until the text shows through — translucent fills keep the content legible under every mark.' },
      { issue: 'One stray scribble ruins the final file', detail: 'Tools that write changes instantly leave no room for mistakes — a slipped drag becomes permanent the moment it lands.', fix: 'nothing is written until you click Apply Marks & Download; undo removes the last mark, clear page wipes all of them, and the eraser deletes individual marks.' },
      { issue: 'The app refuses to annotate scanned pages', detail: 'Some editors expect a text layer and reject image-only scans, which is exactly what phone-scanned documents are.', fix: 'scanned pages render as images here and marks draw straight on top, so highlights and arrows work the same way as on text pages.' },
      { issue: 'Drawing on a phone scrolls the page instead', detail: 'Touch browsers treat every drag as a scroll gesture, so mobile annotation usually turns into a jumpy, smeared mess.', fix: 'the drawing canvas ignores accidental scroll while you draw, so a finger or stylus lays down clean ink on mobile too.' },
    ],
    behindScenes: [
      'While you mark up, pdf.js renders the page and every mark is recorded in PDF point space with its type, color, stroke width, opacity, geometry and, for freehand ink, a point list. The eraser hit-tests your tap or drag against that geometry with a 6-point touch tolerance, deleting the first mark it touches. Redo history and per-page clear operate on this in-memory list, so experimenting costs nothing.',
      'On Apply, pdf-lib draws every mark into the page content as vector operators — lines, rectangles, ellipses, and SVG paths for ink and squiggles — with interior fills, stroke opacity, and line-ending shapes for arrowheads. Sticky notes and text boxes are drawn as real text with embedded fonts, and stamp labels render in their palette colors. Because the marks are page content rather than annotation objects, they weigh nothing and cannot be accidentally deleted by a reader.',
    ],
  },

  /* ── /pdf-background/ ──────────────────────────────────────────────────── */
  '/pdf-background/': {
    slug: '/pdf-background/',
    toolName: 'PDF Background Tool',
    taskNoun: 'Adding PDF Backgrounds',
    whatIs: [
      'Adding PDF backgrounds means placing a full-page color tint or picture behind (or over) every page of a document, and this tool does it entirely in your browser with pdf-lib. Choose any hex color, or upload an image in PNG, JPG, WebP, GIF, BMP, or SVG format, then set an opacity from 5% to 100%.',
      'Because the file is processed locally, nothing is uploaded to a server. After loading a PDF you pick a color or image, choose cover, contain, or stretch fitting, decide whether the layer is drawn under or over the page content, and apply it to every page, a single page, or a filtered range. The styled PDF downloads instantly with a size report.',
    ],
    whyUse: [
      { title: 'Brand every page in seconds.', desc: 'A subtle brand-color tint on proposals and reports takes one upload, one color pick, and one click to apply.' },
      { title: 'Your files never leave the device.', desc: 'pdf-lib does all the drawing inside the browser tab, so confidential reports stay on your machine with zero uploads.' },
      { title: 'Target exactly the pages you need.', desc: 'Apply to every page, one chosen page, or narrow it to odd pages, even pages, or a range like 1-3, 5.' },
      { title: 'Readability stays under control.', desc: 'The opacity slider runs from 5% to 100%, and the behind-content mode keeps text and images on top of the layer.' },
      { title: 'Any image source works.', desc: 'Photos, logo sheets, textures, even a page from another PDF can become the background, normalized automatically before placement.' },
    ],
    features: [
      { title: 'Color tint with any hex value', desc: 'Pick a color and dial its strength with the opacity slider; a 20-40% tint keeps black text perfectly readable.' },
      { title: 'Image backgrounds in six formats', desc: 'PNG, JPG, WebP, GIF, BMP, and SVG are decoded in the browser and placed full-page in cover, contain, or stretch mode.' },
      { title: 'Behind-content drawing by default', desc: 'The background layer is moved under the page’s text and images, so it reads like a true backdrop instead of a cover-up.' },
      { title: 'Precise page targeting', desc: 'Style every page, one picked page, or filter the selection to odd pages, even pages, or a custom range such as 1-3, 5.' },
      { title: 'PDF page as background', desc: 'Upload a second PDF and use one of its pages as the background picture, fitted and transparent like any image.' },
      { title: 'Instant download with size report', desc: 'The finished file saves immediately, and the result panel shows page counts plus before-and-after file sizes.' },
    ],
    issues: [
      { issue: 'Background hides the text', detail: 'A fully opaque layer drawn over the page buries the content underneath, which happens when opacity is set high and drawing over content is enabled.', fix: 'behind-content drawing is on by default, so text and images render on top — drop the opacity to 20-40% and everything stays readable.' },
      { issue: 'Image format not supported', detail: 'Phone photos in HEIC or TIFF files fail to load because browsers cannot decode them directly into the canvas during preprocessing.', fix: 'stick to PNG, JPG, WebP, GIF, BMP, or SVG — the tool normalizes each one through a canvas and embeds it as a full-page PNG automatically.' },
      { issue: 'Image does not fit the page', detail: 'A wide photo on a tall page leaves empty bands or gets cropped when the scaling mode is wrong for the shape.', fix: 'choose cover to fill the page edge to edge, contain to keep the whole image visible, or stretch to match the page exactly.' },
      { issue: 'Need backgrounds on some pages only', detail: 'Styling all pages when only the cover or section dividers need color wastes the effect and can clutter the document.', fix: 'switch the page filter to odd pages, even pages, or a typed range like 1-3, 5, or pick a single page with the page picker.' },
      { issue: 'PDF exceeds the size limit', detail: 'Very large PDFs can crash the browser tab because in-browser processing multiplies memory use several times over the file size.', fix: 'files are capped at 100 MB per PDF — split the document with the PDF Splitter first, style the parts, then merge them back together.' },
    ],
    behindScenes: [
      'Under the hood, a color background is a pdf-lib rectangle drawn across the full page box with the chosen opacity, while an image is first normalized through a canvas — capped at 2400 pixels on its longest side — and embedded as PNG bytes. Cover scaling uses the larger page-to-image ratio so the picture fills the page, contain uses the smaller ratio so nothing is cropped, and stretch distorts the image to match the page exactly.',
      'The behind-content option reorders the page’s content streams after drawing so the background renders first and text sits on top, mirroring how dedicated desktop tools layer backgrounds. With the toggle off, the overlay is drawn after existing content, which suits tinting scanned pages. Either way the work happens inside the tab, the size guard blocks files above 100 MB, and the output is compared with the input size before download.',
    ],
  },

  /* ── /pdf-bates-numbering/ ─────────────────────────────────────────────── */
  '/pdf-bates-numbering/': {
    slug: '/pdf-bates-numbering/',
    toolName: 'Bates Numbering Tool',
    taskNoun: 'Bates Numbering PDFs',
    whatIs: [
      'Bates numbering is the legal-industry convention of stamping every page of a production with a unique sequential identifier, typically formatted like ABC-000001-XYZ. This tool builds that stamp from a prefix, a start number, digit padding from 1 to 10, and a suffix, then applies it to every page of your PDF in order with pdf-lib.',
      'Everything runs in your browser, so sensitive case files are never uploaded. You choose one of nine positions on the page, adjust font size between 6 and 24 points, opacity from 10% to 100%, and the margin from the page edge, then confirm the live preview showing the first and last stamp before saving the numbered file.',
    ],
    whyUse: [
      { title: 'Courts expect Bates numbers.', desc: 'Sequential identifiers give every page of a discovery production or exhibit set an unambiguous reference that reviewers can cite.' },
      { title: 'Pages cannot be swapped unnoticed.', desc: 'A contract or invoice batch stamped page by page reveals immediately if any sheet is missing or out of order.' },
      { title: 'The format matches your office.', desc: 'Set the prefix, suffix, starting number, and up to 10 digits of padding so stamps read exactly like INV2026-0001.' },
      { title: 'Placement is fully adjustable.', desc: 'Nine positions from corners to center, plus font size, opacity, and margin sliders, keep stamps clear of existing content.' },
      { title: 'Legal documents stay private.', desc: 'Stamping runs locally with pdf-lib, so privileged or confidential files never touch a server.' },
    ],
    features: [
      { title: 'Sequential numbering', desc: 'Every page receives the next number in order — prefix, padded number, suffix — no matter each page’s size or orientation.' },
      { title: 'Custom prefix, suffix, and padding', desc: 'Start from any number and pad it from 1 to 10 digits, so 1 renders as 000001 when your format demands it.' },
      { title: 'Nine stamp positions', desc: 'Top, middle, or bottom rows, each with left, center, and right anchors, cover every corner and edge of the page.' },
      { title: 'Size, opacity, and margin controls', desc: 'Font size spans 6-24 points, opacity 10-100%, and the margin moves the stamp 12-72 points from the page edge.' },
      { title: 'Rotation-aware stamps', desc: 'Landscape and sideways pages are compensated so every number stays upright and readable without extra work.' },
      { title: 'Live first-and-last preview', desc: 'The preview chip shows the exact stamp for the first and last page, so you can verify the format before applying.' },
    ],
    issues: [
      { issue: 'Stamps appear sideways', detail: 'Pages scanned in landscape or rotated after scanning can leave text drawn at the raw page angle, tilting the numbers.', fix: 'the tool reads each page’s rotation and compensates, so stamps land upright and readable on every orientation.' },
      { issue: 'Numbering starts at the wrong value', detail: 'Productions often continue an existing sequence from a prior batch, and a stamp that restarts at 000001 collides with numbers already issued.', fix: 'set the start number before applying, and padding keeps the new sequence aligned with your previous runs.' },
      { issue: 'Stamp overlaps existing text', detail: 'Footers, captions, and margins already hold content on many documents, so default placement can print numbers over words or logos.', fix: 'pick another of the nine positions and raise the margin slider until the preview shows the stamp sitting in clear space.' },
      { issue: 'Need numbers on only some pages', detail: 'Bates numbering is sequential by design, so this tool stamps every page in order rather than an arbitrary chosen subset.', fix: 'for fixed labels on specific pages, use the Header & Footer or Add Text tools instead, which target pages without sequence logic.' },
      { issue: 'Format does not match the firm template', detail: 'Offices require exact patterns for productions, and a stamp missing the prefix, suffix, or zero padding gets rejected during review.', fix: 'build the pattern with the prefix and suffix fields, choose 1-10 digits of padding, and check the live preview against your template first.' },
    ],
    behindScenes: [
      'For each page, pdf-lib measures the finished stamp text with widthOfTextAtSize, computes an anchor point for the chosen position inside the page’s view box, and draws the string with the configured font size, opacity, and margin. Coordinates clamp to at least two points from the edge, so small pages and tight margins cannot push a stamp off the sheet.',
      'Rotation compensation converts the anchor into the page’s rotated coordinate space, which is why landscape exhibits keep upright numbers. Pages are stamped strictly in document order with the next integer, and the result panel reports the first and last stamp — for example ABC-000001-XYZ through ABC-000048-XYZ — plus the output file size. The entire run happens in the browser, and the original file is never transmitted anywhere.',
    ],
  },

  /* ── /pdf-sanitize/ ────────────────────────────────────────────────────── */
  '/pdf-sanitize/': {
    slug: '/pdf-sanitize/',
    toolName: 'PDF Sanitizer',
    taskNoun: 'Sanitizing PDFs',
    whatIs: [
      'A PDF carries more than the text you see: author names, editing history in metadata, comments, attached files, scripts, and stored thumbnails can all ride along invisibly. This sanitizer scans the document first, reports every category of hidden data it finds with counts, and then removes only the kinds you approve — all locally with pdf-lib.',
      'Inspection covers ten categories: document metadata, annotations, clickable links, document-level JavaScript, embedded files, automatic actions, page thumbnails, bookmarks, form fields, and private application data such as PieceInfo or OPI entries. After cleaning, a per-category report confirms exactly what was removed, and the untouched text, images, and pages download as a new file.',
    ],
    whyUse: [
      { title: 'You see the risk before cleaning.', desc: 'The inspection summary lists each hidden category with a count, so nothing is removed blind or by guesswork.' },
      { title: 'Approval stays in your hands.', desc: 'Every finding gets its own checkbox — keep bookmarks and form values while stripping scripts and attachments in the same pass.' },
      { title: 'Scripts and auto-actions die here.', desc: 'Document-level JavaScript and actions that fire on open are removed, closing a common malware route in received PDFs.' },
      { title: 'Identity leaks get erased.', desc: 'Author, title, subject, keywords, producer, and creator fields are blanked so the file no longer reveals who made it.' },
      { title: 'Compliance work stays local.', desc: 'GDPR-conscious metadata reduction runs entirely in the browser, which suits legal deliveries and public records releases.' },
    ],
    features: [
      { title: 'Inspect-before-clean scan', desc: 'The tool reports metadata, annotations, attachments, scripts, actions, and thumbnails with exact counts before anything is touched.' },
      { title: 'Ten removable categories', desc: 'Metadata, annotations, links, JavaScript, embedded files, automatic actions, thumbnails, bookmarks, form fields, and private application data.' },
      { title: 'Per-category approval checkboxes', desc: 'Untick anything you want to keep — nothing is deleted without your explicit choice for that category.' },
      { title: 'Metadata blanking', desc: 'Author, title, subject, keywords, producer, and creator entries are cleared so the document no longer names its maker.' },
      { title: 'Post-clean removal report', desc: 'After saving, each category is listed as removed or kept with its count, giving you an audit trail for the clean copy.' },
      { title: 'Safe targeted removal', desc: 'Every deletion uses a protective pdf-lib operation wrapped in error handling, leaving text, images, pages, and fonts untouched.' },
    ],
    issues: [
      { issue: 'You cannot tell what is hidden', detail: 'Hidden data is invisible in every PDF reader, so most people email files that still contain comments, attachments, or scripts without knowing it.', fix: 'the inspection runs first and lists every finding with a count — review the summary, then approve only the categories you want gone.' },
      { issue: 'Sanitizing removed something you needed', detail: 'Blanket cleaners strip bookmarks, links, and form field values together in one pass, breaking navigation in manuals and fillable forms.', fix: 'each category has its own checkbox, so untick Bookmarks, Links, or Form fields and the cleaner leaves them completely alone.' },
      { issue: 'Sanitizing is confused with redaction', detail: 'Cleaning removes hidden data only, so any visible confidential text or images remain fully readable in the file after a sanitize pass.', fix: 'sanitize here to strip metadata and scripts, then run the PDF Redact tool to cover and remove visible content pixel-deep.' },
      { issue: 'Links disappear after cleaning', detail: 'Clickable link annotations count as removable data, and blanket cleaning tools delete navigation links right along with comments and notes.', fix: 'untick the Links category before saving — annotations and links are separate checkboxes, so external references survive the clean intact.' },
      { issue: 'Worried the cleaned file will break', detail: 'Aggressive cleaners rewrite whole document structures and can corrupt fonts or pages, forcing you to keep an unverified backup open.', fix: 'every removal is a targeted pdf-lib operation wrapped in protective error handling, so text, images, pages, and fonts remain untouched.' },
    ],
    behindScenes: [
      'Inspection walks the pdf-lib document object: the info dictionary for metadata, annotation arrays for comments and links, document-level JavaScript, automatic actions that fire on open, embedded file collections, the outline tree, form field lists, private PieceInfo and OPI structures, and stored page thumbnails. Each category is counted and presented with a plain-language detail line, and the findings appear before any approval checkbox is shown.',
      'Approved categories are then cleared one at a time, each operation isolated in its own try/catch so a single failure cannot corrupt the save. Form fields are flattened rather than deleted outright, links are detached as their own annotation pass, and every outcome is recorded for the post-clean report. The sanitized copy is built in memory and downloaded directly — no server ever sees the file.',
    ],
  },

  /* ── /pdf-to-text/ ─────────────────────────────────────────────────────── */
  '/pdf-to-text/': {
    slug: '/pdf-to-text/',
    toolName: 'PDF to Text Converter',
    taskNoun: 'Converting PDFs to Text',
    whatIs: [
      'Extracting text from a PDF means reading the document’s real text layer — not photographing the page — and saving it as plain characters. This converter uses pdf.js inside your browser to read every page’s text content, joins the pieces into clean lines, and hands you the result as a preview you can copy or a .txt file you can download.',
      'Settings are deliberately simple: add optional --- Page N --- markers so long documents stay navigable, and pick how pages join — a blank line, a dashed divider, a form-feed character, or nothing at all. The result panel reports words, characters, pages, and empty pages, and image-only scans are flagged with an OCR hint instead of failing silently.',
    ],
    whyUse: [
      { title: 'Feed text to anything that accepts TXT.', desc: 'Scripts, spreadsheets, translation tools, and search indexes all consume the plain output without cleanup work.' },
      { title: 'Quote sources without retyping.', desc: 'Copy exact passages from reports and papers straight to your clipboard with one click after previewing them.' },
      { title: 'Build lightweight searchable archives.', desc: 'A text copy of contracts and manuals weighs kilobytes instead of megabytes and searches instantly.' },
      { title: 'Keep track of page origins.', desc: 'Optional --- Page N --- markers preserve where each page starts, which citations and proofreading both need.' },
      { title: 'Extraction stays on your device.', desc: 'pdf.js reads the file in the browser tab, so NDAs and medical records are never uploaded anywhere.' },
    ],
    features: [
      { title: 'Full-document text extraction', desc: 'Every page’s text layer is read in order, with trailing spaces trimmed and triple line breaks collapsed to one blank line.' },
      { title: 'Optional page markers', desc: 'A --- Page N --- line before each page keeps long outputs navigable; switch it off for one continuous block.' },
      { title: 'Four separator styles', desc: 'Join pages with a blank line, a dashed divider, a form-feed character that text tools treat as a page break, or nothing.' },
      { title: 'Preview, copy, download', desc: 'Review the full text in a scrollable preview, copy it in one click, or save it as a .txt Blob download.' },
      { title: 'Extraction statistics', desc: 'The result panel reports word count, character count, total pages, and how many pages contained no text at all.' },
      { title: 'Scanned-file detection', desc: 'Image-only PDFs return no text layer, and the tool says so immediately with a pointer to the OCR tool.' },
    ],
    issues: [
      { issue: 'No text comes out', detail: 'Scanned documents are pictures of text, so there is no text layer for pdf.js to read and the page extracts empty.', fix: 'run the file through the OCR tool first to add a recognized text layer, then extract it here as normal.' },
      { issue: 'Output is a wall of text', detail: 'Page boundaries vanish without markers, making it hard to cite a passage or to find where a chapter began in long outputs.', fix: 'turn on page markers and the dashed separator so every page starts with a --- Page N --- line you can search.' },
      { issue: 'Text tools choke on page breaks', detail: 'Some pipelines split on the form-feed character, others expect blank lines, and mixing the two conventions quietly breaks downstream automation.', fix: 'match your pipeline — choose the form-feed separator, a blank line, a dashed divider, or no separator at all, then re-extract.' },
      { issue: 'Line breaks look ragged', detail: 'PDF text is stored as positioned fragments, so naive extraction leaves trailing spaces, orphaned fragments, and stacked empty lines everywhere.', fix: 'the extractor trims trailing whitespace per line and collapses runs of three or more newlines into a single blank line automatically.' },
      { issue: 'File is too large to process', detail: 'Browser-based extraction holds the whole document in tab memory, so oversized files risk crashing the page partway through the run.', fix: 'the 100 MB per-file limit protects the tab — split huge PDFs with the PDF Splitter and convert the parts in sequence.' },
    ],
    behindScenes: [
      'The engine loads the document with pdf.js, then walks pages one at a time, calling getTextContent and concatenating each item’s string while honoring its end-of-line flag. Pages are cleaned with a whitespace pass, and processing yields to the event loop every three pages so the progress bar keeps moving on long documents instead of freezing the tab.',
      'After the loop, the chosen separator is interleaved between page texts, markers are prefixed when enabled, and the finished string is counted for words, characters, and empty pages. Empty output triggers the scanned-PDF error rather than a blank download. The final text becomes a Blob with an object URL, which is how the .txt file saves without any network request — the document bytes never left the browser.',
    ],
  },

  /* ── /pdf-to-word/ ─────────────────────────────────────────────────────── */
  '/pdf-to-word/': {
    slug: '/pdf-to-word/',
    toolName: 'PDF to Word Converter',
    taskNoun: 'Converting PDFs to Word',
    whatIs: [
      'Converting a PDF to Word means rebuilding an editable .docx from positioned text, and this converter does it with pdf.js and the docx library running entirely in your browser. Text items are grouped back into lines and paragraphs, larger lines become Word headings, and each PDF page is followed by a page break so the document keeps its shape.',
      'Toggles control the extras: heading detection, bold and italic styling with font sizes, table reconstruction from ruled grid lines, embedded images sized to the text width, and matching each Word page to its PDF page size. Complex multi-column layouts are flattened to one column, and scanned PDFs are detected with an OCR hint rather than converting to gibberish.',
    ],
    whyUse: [
      { title: 'Edit PDFs without retyping.', desc: 'A ten-page report becomes a fully editable .docx in one click, ready for your own summaries and tracked changes.' },
      { title: 'The output is a real Word file.', desc: 'Standard .docx opens natively in Microsoft Word, Google Docs, LibreOffice, and Apple Pages with no importer quirks.' },
      { title: 'Structure survives the trip.', desc: 'Paragraph order, detected headings, and one Word page per PDF page keep short documents shapely and long ones navigable.' },
      { title: 'Styling and tables carry over.', desc: 'Bold, italic, and font sizes ride along per run, and grids aligned to page rules become genuine Word tables.' },
      { title: 'Confidential conversions stay local.', desc: 'pdf.js and docx do the work in the browser, so legal drafts and medical records never reach a server.' },
    ],
    features: [
      { title: 'Real .docx output', desc: 'The docx library writes a genuine Word document — paragraphs, headings, tables, and images — not a renamed text dump.' },
      { title: 'Automatic heading detection', desc: 'Lines set in larger type become Heading 1 or Heading 2 you can restyle instantly; the toggle turns detection off.' },
      { title: 'Styled runs', desc: 'Bold, italic, and each run’s font size are carried into the Word file, so emphasis from the PDF survives conversion.' },
      { title: 'Table reconstruction', desc: 'Text grids aligned with the page’s ruled lines are rebuilt as Word tables, with borders drawn only where the PDF drew them.' },
      { title: 'Inline images', desc: 'Pictures from the PDF are embedded in the document at their page size, capped to the text width, and can be toggled off.' },
      { title: 'Match PDF page size', desc: 'Each Word page adopts its PDF page’s dimensions when enabled; otherwise the file uses Word’s default page size.' },
    ],
    issues: [
      { issue: 'Multi-column pages convert oddly', detail: 'Two-column and magazine layouts are flattened into a single column, so the reading order can jump between the original columns.', fix: 'expect a text-faithful, single-column result — reorder paragraphs in Word afterward, or keep the original PDF when pixel-perfect layout matters.' },
      { issue: 'Scanned PDF converts nothing', detail: 'Scanned pages are images of text with no text layer, so the converter has no characters to rebuild and flags the file.', fix: 'run the document through the OCR tool first to add a text layer, then convert the recognized result to Word here.' },
      { issue: 'Tables arrive as loose text', detail: 'Borders drawn without rules or heavily merged cells may not be recognized, leaving parts of the grid as ordinary paragraphs.', fix: 'keep the Tables toggle on so grids aligned to drawn rules become real Word tables — heavily stylized sheets may still need manual fixing.' },
      { issue: 'Headings are detected wrong', detail: 'Size-based detection can occasionally miss styled subheads or promote ordinary lines when a document mixes many different font sizes throughout.', fix: 'switch Detect headings off and every line becomes a normal paragraph you can style yourself in Word in seconds.' },
      { issue: 'Page size changes after conversion', detail: 'By default the .docx uses Word’s standard page size, so oversized, A3, or legal-length PDF pages reflow onto Letter-sized pages.', fix: 'turn on Match PDF page size and each Word page adopts the exact dimensions of its original PDF page.' },
    ],
    behindScenes: [
      'Per page, pdf.js returns text items with their transforms; the converter sorts them by baseline, groups items sharing a baseline into lines within a tolerance derived from the median font height, then folds lines into paragraph blocks. When heading detection is on, blocks set noticeably larger than the body text become Heading 1 or Heading 2 paragraphs in the docx tree.',
      'Tables are detected from ruled rectangles and written with borders only along the lines the page actually draws, and images are re-embedded as JPEG or PNG runs capped to the text width. When page-size matching is on, each Word section adopts its PDF page’s dimensions, and a JSZip post-processing step sets displayBackgroundShape so Word renders any declared document background. Everything is assembled in memory into a Blob and downloaded — no server involved.',
    ],
  },
};
