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
};
