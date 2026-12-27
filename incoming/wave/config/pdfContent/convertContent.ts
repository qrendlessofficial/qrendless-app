import type { PdfToolRichContent } from './types';

/**
 * Complete, codebase-verified content for all 11 Convert PDF tools.
 * Every control, limit, button label, and output matches components/pdf/ConvertPdfTools.tsx.
 */
export const CONVERT_PDF_CONTENT: Record<string, PdfToolRichContent> = {
  'image-to-pdf': {
    steps: [
      {
        title: 'Add your images or scans',
        body: 'Click, drag and drop, or paste JPG, PNG, WebP, or BMP photos (up to 50 MB each) to launch the image packet queue.',
      },
      {
        title: 'Order pages & configure layout',
        body: 'Drag thumbnails (or use Earlier/Later arrows), choose Fit to Image (default), A4, US Letter, or US Legal, set orientation, margins (0/10/24/48 pt), and JPEG quality.',
      },
      {
        title: 'Download combined PDF',
        body: 'Verify the exact page count shown on the button and click Download PDF to build and save your file locally.',
      },
    ],
    deepGuide: [
      {
        title: 'What Image To PDF Does',
        body: 'Image To PDF turns one or multiple PNG, JPG, WebP, and BMP images into a single formatted PDF document directly inside your browser using pdf-lib. You can arrange page order visually before exporting.',
      },
      {
        title: 'Page Size, Orientation & Margin Controls',
        body: 'Pick Fit to Image (Auto) to match every page to its photo aspect ratio (margins ignored and auto-oriented). Or pick A4, US Letter, or US Legal with Auto/Portrait/Landscape orientation and None (0 pt), Small (10 pt), Med (24 pt), or Large (48 pt) margins.',
      },
      {
        title: 'Image Scaling & Quality Behavior',
        body: 'Embedded images are capped at 2048 px on the longest edge to balance print sharpness with reasonable file size. A JPEG quality slider (50%–100%, defaulting to 85%) lets you prioritize compact emails or crisp archival packets.',
      },
      {
        title: 'Queue Reordering & File Limits',
        body: 'Drag any thumbnail card or tap the Earlier/Later arrows to reorder pages, click Add More Images to append extra photos, or click the Trash icon to remove an item. Each individual image may be up to 50 MB.',
      },
      {
        title: 'Zero-Upload Privacy',
        body: 'Personal ID photos, receipts, signed forms, and medical scans stay strictly inside browser RAM. No image is ever transmitted to a remote server.',
      },
      {
        title: 'Companion Tools & Next Steps',
        body: 'Need to shrink the resulting PDF even more? Open PDF Compressor. Need to pull text from scanned photos? Run PDF OCR. Only converting JPEG photos? JPG To PDF offers the same streamlined workflow.',
      },
    ],
    aToZGuide: [
      { area: 'Input & Dropzone', details: 'Multi-image dropzone accepting image/* via click, drag-and-drop, or clipboard paste.' },
      { area: 'Per-Image Size Limit', details: 'Up to 50 MB per image; rejects invalid non-image files with an inline message.' },
      { area: 'Top Identity Bar', details: 'Shows packet label, total image/page count, combined file size, Close button, and Download PDF (N pages) CTA.' },
      { area: 'Add More Images', details: 'Appends additional images to the current queue without losing page order or settings.' },
      { area: 'Thumbnail Queue Controls', details: 'Drag-and-drop sorting, Earlier/Later arrow buttons, P.N label, and Trash remove button per card.' },
      { area: 'Page Size Selector', details: 'Options: Fit to Image (Auto, default), A4, US Letter, and US Legal.' },
      { area: 'Orientation Toggle', details: 'Available on fixed page sizes: Auto, Portrait, or Landscape.' },
      { area: 'Margin Presets', details: 'None (0 pt), Small (10 pt), Med (24 pt), and Large (48 pt) on fixed page sizes.' },
      { area: 'JPEG Quality Slider', details: 'Range 50%–100% (step 5%, default 85%). Long side capped at 2048 px.' },
      { area: 'Output Filename', details: 'Downloads `images-to-pdf.pdf` directly via pdf-lib.' },
    ],
    features: [
      { title: 'All Common Image Formats', body: 'Accepts JPG, PNG, WebP, and BMP files up to 50 MB each inside one combined PDF.' },
      { title: 'Smart Fit-to-Image Default', body: 'Automatically matches each page to its photo’s exact shape and orientation with zero clipping.' },
      { title: 'Visual Drag & Arrow Reorder', body: 'Arrange receipts, slides, or scans cleanly before generating your PDF.' },
      { title: 'Tunable JPEG Quality', body: 'Slide from 50% to 100% quality with a sharp 2048 px max edge cap.' },
    ],
    specs: [
      { label: 'Input Formats', value: 'JPG, PNG, WebP, BMP (up to 50 MB each)' },
      { label: 'Output Format', value: 'Single multi-page PDF (.pdf)' },
      { label: 'Page Sizes', value: 'Fit to Image · A4 · US Letter · US Legal' },
      { label: 'Margins', value: 'None (0) · Small (10) · Med (24) · Large (48 pt)' },
      { label: 'Quality & Cap', value: '50%–100% (default 85%) · 2048 px long side' },
      { label: 'Processing', value: '100% client-side in browser' },
    ],
    useCases: [
      'Bundling smartphone photos of receipts into a single expense report PDF',
      'Converting scanned IDs, passports, or certificates into upload-ready packets',
      'Turning design mockups or PNG screenshots into a client review deck',
      'Combining homework sheets photographed on a phone for portal submission',
    ],
    faqs: [
      { q: 'Can I mix PNG, JPG, and WebP images in the same PDF?', a: 'Yes. Add any combination of supported images and they will be combined in your chosen thumbnail order.' },
      { q: 'What does Fit to Image (Auto) do?', a: 'It sizes every PDF page to match the exact aspect ratio and orientation of its image, ignoring margin settings so there are no white borders.' },
      { q: 'Is there a limit on image dimensions or file size?', a: 'Each image can be up to 50 MB. Embedded images are capped at 2048 px on the long side to keep PDFs fast and easy to share.' },
      { q: 'Are my photos uploaded to a cloud server?', a: 'No. Conversion runs entirely locally inside your browser tab.' },
    ],
    guide: {
      slug: 'image-to-pdf-guide',
      title: 'Image to PDF — Turn Photos and Scans Into One Clean PDF',
      summary: 'Pick the right page size, margins, and order for multi-photo PDFs.',
    },
  },

  'jpg-to-pdf': {
    steps: [
      {
        title: 'Add your JPG photos',
        body: 'Click, drag, or paste JPG, JPEG, or PNG photos (up to 50 MB each) into the workspace queue.',
      },
      {
        title: 'Pick page layout & quality',
        body: 'Choose A4 (default), US Letter, US Legal, or Fit to Image, pick Auto/Portrait/Landscape orientation, set margins (0/10/24/48 pt), and tune JPEG quality.',
      },
      {
        title: 'Export combined PDF',
        body: 'Confirm the total page count on the Download PDF button and save your finished multi-page PDF locally.',
      },
    ],
    deepGuide: [
      {
        title: 'What JPG To PDF Does',
        body: 'JPG To PDF converts one or more JPEG photos into a formatted, print-ready PDF document entirely inside your browser. Unlike Image To PDF (which defaults to Fit to Image), JPG To PDF defaults to standard A4 paper with 24 pt medium margins for immediate printing.',
      },
      {
        title: 'Print-Ready Page Setup Controls',
        body: 'Switch between A4, US Letter, US Legal, and Fit to Image (Auto). On fixed sizes, choose Auto, Portrait, or Landscape orientation and adjust margins between None (0 pt), Small (10 pt), Med (24 pt), and Large (48 pt).',
      },
      {
        title: 'Quality & Resolution Optimization',
        body: 'The JPEG quality slider ranges from 50% to 100% (default 85%), while images are capped at 2048 px on the longest side to produce sharp yet email-friendly PDFs.',
      },
      {
        title: 'Reorder & Queue Management',
        body: 'Drag thumbnail cards into sequence or click Earlier/Later arrows on mobile. Add extra photos anytime with Add More Images or remove unwanted ones individually.',
      },
      {
        title: 'Private Browser Execution',
        body: 'All resizing, orientation detection, and PDF assembly take place in your browser RAM with zero server uploads or watermarks.',
      },
      {
        title: 'Need Other Formats or Camera Capture?',
        body: 'Use Image To PDF for WebP/BMP defaults or Fit-to-Image layouts, and use Document Scanner to capture photos directly from your device camera with B&W enhancement.',
      },
    ],
    aToZGuide: [
      { area: 'Input & Dropzone', details: 'Accepts image/jpeg, image/jpg, and image/png via click, drag-and-drop, or paste.' },
      { area: 'Per-Image Limit', details: 'Maximum 50 MB per image; rejects invalid files with clear error notice.' },
      { area: 'Top Identity Bar', details: 'Shows packet name, page count, total size, Close button, and Download PDF (N pages) CTA.' },
      { area: 'Page Size Defaults', details: 'Defaults to A4 with 24 pt margins; also supports US Letter, US Legal, and Fit to Image.' },
      { area: 'Orientation & Margins', details: 'Auto/Portrait/Landscape orientation and None/Small/Med/Large (0/10/24/48 pt) margin buttons.' },
      { area: 'JPEG Quality Slider', details: '50%–100% slider (default 85%) with 2048 px long-side cap.' },
      { area: 'Card Reorder Controls', details: 'Drag-and-drop plus Earlier, Later, and Remove buttons on every photo card.' },
      { area: 'Output Filename', details: 'Exports `images-to-pdf.pdf` directly via pdf-lib.' },
    ],
    features: [
      { title: 'A4 Print-Ready Defaults', body: 'Starts configured with A4 paper and comfortable 24 pt margins for instant printing.' },
      { title: 'Full Orientation Control', body: 'Keep Auto per-photo orientation or lock every page to Portrait or Landscape.' },
      { title: 'Visual Reorder Queue', body: 'Drag JPG cards or use arrow buttons to set exact page sequence.' },
      { title: 'Fast & Private', body: 'Up to 50 MB per photo processed strictly inside browser memory.' },
    ],
    specs: [
      { label: 'Input Formats', value: 'JPG, JPEG, PNG (up to 50 MB each)' },
      { label: 'Output Format', value: 'Multi-page PDF (.pdf)' },
      { label: 'Default Layout', value: 'A4 · Auto orientation · 24 pt margin' },
      { label: 'Quality & Cap', value: '50%–100% (default 85%) · 2048 px long side' },
      { label: 'Processing', value: '100% client-side in browser' },
    ],
    useCases: [
      'Submitting multiple JPG application photos as one required PDF upload',
      'Printing photo portfolios or product catalogs neatly on A4 or Letter sheets',
      'Archiving camera-shot invoices, bills, and delivery notes together',
      'Sharing clean multi-photo PDFs via email without dozens of loose attachments',
    ],
    faqs: [
      { q: 'How is JPG To PDF different from Image To PDF?', a: 'Both support fast local conversion, while JPG To PDF starts with A4 print-ready defaults and 24 pt margins whereas Image To PDF defaults to Fit to Image.' },
      { q: 'Can I turn off margins for full-bleed photos?', a: 'Yes. Either choose the "None" (0 pt) margin button or switch Page Size to "Fit to Image (Auto)".' },
      { q: 'Can I reorder JPGs after uploading?', a: 'Yes. Drag any thumbnail card or tap its Earlier/Later arrows to rearrange pages.' },
      { q: 'Does it add any watermark?', a: 'Never. All generated PDFs are clean and free.' },
    ],
    guide: {
      slug: 'image-to-pdf-guide',
      title: 'Image to PDF — Turn Photos and Scans Into One Clean PDF',
      summary: 'Convert JPG photos into a clean, print-ready document packet.',
    },
  },

  'pdf-to-jpg': {
    steps: [
      {
        title: 'Drop your PDF document',
        body: 'Upload or paste any PDF file to preview page 1 inside the studio viewport.',
      },
      {
        title: 'Select resolution & quality',
        body: 'Choose Web (1.0×), HD (1.5×), or Print (2.2×) resolution preset and dial the JPEG quality slider between 40% and 95%.',
      },
      {
        title: 'Render & save JPG images',
        body: 'Click Run PDF→JPG to render every page, then save individual page images or click Download All JPGs.',
      },
    ],
    deepGuide: [
      {
        title: 'What PDF To JPG Does',
        body: 'PDF To JPG renders every page of a PDF document into standalone high-resolution JPEG images using the bundled local PDF.js engine. You can inspect every rendered page thumbnail before saving.',
      },
      {
        title: 'Resolution Presets Explained',
        body: 'Choose Web (1.0× scale, ~72 DPI) for lightweight screen previews and web posts, HD (1.5× scale, ~108 DPI) for crisp presentations and social sharing, or Print (2.2× scale, ~158 DPI) for sharp high-detail renders.',
      },
      {
        title: 'JPEG Quality Slider',
        body: 'Fine-tune JPEG compression between 40% and 95% in 5% increments (default 75%) so you can hit the exact sweet spot between image clarity and file size.',
      },
      {
        title: 'Per-Page Preview & Batch Download',
        body: 'Rendered pages appear in a clean responsive card grid displaying each image thumbnail and a Page N download button. Click "Download All JPGs" in the top bar to save every image sequentially with a 180 ms stagger.',
      },
      {
        title: 'Client-Side Rendering Privacy',
        body: 'Every page is drawn to an in-memory HTML5 canvas inside your browser tab. No document or image is uploaded anywhere.',
      },
      {
        title: 'Need Original Embedded Photos Instead?',
        body: 'PDF To JPG rasterizes full pages including text and layout. If you only want the raw embedded photos/logos stored inside the PDF as PNGs, use PDF Image Extract instead.',
      },
    ],
    aToZGuide: [
      { area: 'Input & Dropzone', details: 'Single-PDF dropzone supporting click, drag-and-drop, and paste (.pdf).' },
      { area: 'Top Identity Bar', details: 'Shows filename, page count, file size, Close button, and Run PDF→JPG CTA.' },
      { area: 'Resolution Presets', details: 'Three one-click scale buttons: Web (1.0×), HD (1.5×), and Print (2.2×).' },
      { area: 'JPEG Quality Slider', details: 'Adjustable from 40% to 95% in 5% steps (default 75%).' },
      { area: 'Initial Preview Stage', details: 'Shows Page 1 thumbnail preview before conversion begins.' },
      { area: 'Rendered JPG Grid', details: 'Displays every rendered page with individual Page N download button.' },
      { area: 'Download All JPGs', details: 'Batch-downloads all rendered pages sequentially as `<name>-pN.jpg`.' },
    ],
    features: [
      { title: 'Web, HD & Print Presets', body: 'Switch effortlessly between 1.0×, 1.5×, and 2.2× PDF.js rendering scales.' },
      { title: '40%–95% Quality Control', body: 'Dial in exact JPEG compression before rendering your pages.' },
      { title: 'Visual Output Gallery', body: 'Review every single rendered page thumbnail inside the workspace before saving.' },
      { title: 'Single or Batch Save', body: 'Download one page or save every JPG sequentially with one click.' },
    ],
    specs: [
      { label: 'Input Format', value: 'Single PDF (.pdf)' },
      { label: 'Output Format', value: 'JPG images (.jpg) per page' },
      { label: 'Scale Presets', value: 'Web (1.0×) · HD (1.5×) · Print (2.2×)' },
      { label: 'JPEG Quality', value: '40%–95% slider (default 75%)' },
      { label: 'Processing', value: '100% client-side (PDF.js canvas)' },
    ],
    useCases: [
      'Posting PDF flyers, menus, or infographics directly to social media',
      'Embedding crisp PDF page previews inside slide decks or blog posts',
      'Converting single-page certificates into JPG images for chat apps',
      'Saving multi-page brochures as individual image frames',
    ],
    faqs: [
      { q: 'Which preset should I choose for crisp text?', a: 'Pick HD (1.5×) for everyday sharing or Print (2.2×) when fine print or charts need extra sharpness.' },
      { q: 'Can I download just page 2 as a JPG?', a: 'Yes. Every rendered card has its own Page N download button so you only save what you need.' },
      { q: 'Does it render all pages in my PDF?', a: 'Yes. Clicking Run PDF→JPG processes every page in order.' },
      { q: 'What is the difference between PDF To JPG and PDF Image Extract?', a: 'PDF To JPG turns full PDF pages into JPGs. PDF Image Extract pulls out raw embedded photos stored inside the PDF as PNGs.' },
    ],
  },

  'pdf-to-word': {
    steps: [
      {
        title: 'Upload your PDF document',
        body: 'Click, drag, or paste any text-based PDF to inspect its page count, size, and page-1 preview.',
      },
      {
        title: 'Choose Word export options',
        body: 'Toggle "Detect headings as Word Heading styles" and "Include embedded PDF images in .docx" in the settings panel.',
      },
      {
        title: 'Download editable .docx',
        body: 'Click Run PDF→Word to rebuild headings, paragraphs, tables, bullet lists, page breaks, and embedded images locally.',
      },
    ],
    deepGuide: [
      {
        title: 'What PDF To Word Does',
        body: 'PDF To Word extracts text structure, font heights, tabular column alignments, bullet items, and embedded raster images directly inside your browser using PDF.js and the docx library to output a real editable Microsoft Word (.docx) file.',
      },
      {
        title: 'Heading & Image Extraction Controls',
        body: 'Enable "Detect headings as Word Heading styles" (on by default) to automatically promote larger/section lines into Word Heading 1 and Heading 2 styles based on median document font height. Enable "Include embedded PDF images in .docx" to place page-matched embedded images inline.',
      },
      {
        title: 'Tables, Lists & Paragraph Flow',
        body: 'Multi-column rows are grouped into real Word tables with uniform column cells, bullet symbols become native Word bullet lists, consecutive body lines merge into clean paragraphs, and PDF page breaks carry over into separate Word pages.',
      },
      {
        title: 'Scanned PDF Guidance',
        body: 'If your PDF is purely scanned images with no embedded text layer, run PDF OCR first to extract text, or use PDF Image Extract if you only need embedded graphics.',
      },
      {
        title: 'Success Summary & File Details',
        body: 'After export, the status banner reports the output filename, byte size, detected table count, and embedded image count so you know exactly what was rebuilt.',
      },
      {
        title: '100% Local Confidentiality',
        body: 'Contracts, resumes, essays, and internal reports are parsed and packaged into `.docx` strictly inside browser memory with zero cloud uploads.',
      },
    ],
    aToZGuide: [
      { area: 'Input & Dropzone', details: 'Single-PDF dropzone supporting click, drag-and-drop, and paste (.pdf).' },
      { area: 'Top Identity Bar', details: 'Shows filename, page count, size, document title, Close button, and Run PDF→Word CTA.' },
      { area: 'Detect Headings Toggle', details: 'Checkbox (on by default) that maps larger lines to Word Heading 1 / Heading 2 styles.' },
      { area: 'Include Images Toggle', details: 'Checkbox (on by default) that extracts and embeds PDF images into matching Word pages.' },
      { area: 'Structure Engine', details: 'Rebuilds paragraphs, native Word tables, bullet lists, numbered lines, and page breaks.' },
      { area: 'Cross-Tool Links', details: 'Quick links to PDF OCR (for scans) and PDF Image Extract inside the settings panel.' },
      { area: 'Output Format', details: 'Downloads `<original-name>.docx` compatible with Word, Google Docs, and LibreOffice.' },
    ],
    features: [
      { title: 'Real Editable .docx Output', body: 'Rebuilds genuine paragraphs, headings, tables, and bullets — not pasted screenshots.' },
      { title: 'Smart Heading Detection', body: 'Compares line font height against the document median to apply Heading 1 & 2 styles.' },
      { title: 'Embedded Image Support', body: 'Optional toggle pulls embedded PDF graphics right onto their corresponding Word pages.' },
      { title: 'Zero Server Uploads', body: 'Builds your Word document completely offline-safe in browser RAM.' },
    ],
    specs: [
      { label: 'Input Format', value: 'Single text-based PDF (.pdf)' },
      { label: 'Output Format', value: 'Word Document (.docx)' },
      { label: 'Detected Elements', value: 'Headings · Paragraphs · Tables · Bullets · Images' },
      { label: 'Compatibility', value: 'Microsoft Word · Google Docs · LibreOffice' },
      { label: 'Processing', value: '100% client-side (PDF.js + docx)' },
    ],
    useCases: [
      'Editing text inside a final report PDF without retyping from scratch',
      'Opening PDF tables and outlines directly in Microsoft Word or Google Docs',
      'Reformatting resumes, policies, or templates originally exported as PDF',
      'Repurposing multi-page PDF whitepapers into collaborative editable drafts',
    ],
    faqs: [
      { q: 'Does this work with scanned image PDFs?', a: 'Text-based PDFs convert directly with full structure. For scanned paper PDFs with no text layer, run PDF OCR first to extract the text.' },
      { q: 'Will headings and tables be editable in Word?', a: 'Yes. Heading detection creates native Heading 1/2 styles and multi-column lines build real Word Table objects.' },
      { q: 'Can I skip images to keep the .docx smaller?', a: 'Yes. Uncheck "Include embedded PDF images in .docx" in the settings panel before running conversion.' },
      { q: 'Are my documents sent to any third-party conversion API?', a: 'Never. Everything runs locally using client-side libraries inside your browser.' },
    ],
    guide: {
      slug: 'convert-pdf-to-word-guide',
      title: 'Convert PDF to Word — Edit PDF Content Without Retyping',
      summary: 'Practical tips for getting clean, editable .docx layouts from PDFs.',
    },
  },

  'pdf-to-text': {
    steps: [
      {
        title: 'Load your PDF document',
        body: 'Drop, select, or paste your PDF to preview page 1 and prepare local text extraction.',
      },
      {
        title: 'Run text extraction',
        body: 'Click Run PDF→Text in the top toolbar to pull readable text from every page, clearly separated by page markers.',
      },
      {
        title: 'Inspect, copy or download .txt',
        body: 'Review word and character counts above the output pane, click Copy for clipboard paste, or click Download to save a .txt file.',
      },
    ],
    deepGuide: [
      {
        title: 'What PDF To Text Does',
        body: 'PDF To Text reads every page’s embedded text layer using PDF.js and outputs clean UTF-8 plain text divided by `--- Page N ---` headers so you can quote, search, or process content anywhere.',
      },
      {
        title: 'Live Output Editor & Counters',
        body: 'After extraction, a monospace read-only pane appears right inside the workspace along with live word and character counts so you can verify completeness immediately.',
      },
      {
        title: 'One-Click Copy & .txt Download',
        body: 'Click Copy to push the entire extracted text directly to your clipboard (with instant "Copied" confirmation) or click Download to save `<original-name>.txt`.',
      },
      {
        title: 'Handling Scanned PDFs',
        body: 'Documents saved as flat camera scans do not contain selectable text layers. If the extracted pane appears sparse or empty, switch to PDF OCR to read pixels via Tesseract.js.',
      },
      {
        title: 'Fast Local Execution',
        body: 'Extraction executes entirely in local browser memory with zero network transfer and no page count paywalls.',
      },
      {
        title: 'Need Structured Markup?',
        body: 'If you prefer headings and horizontal rules for docs, try PDF To Markdown. For web-ready `<section>` tags, use PDF To HTML. For editable Word files, use PDF To Word.',
      },
    ],
    aToZGuide: [
      { area: 'Input & Dropzone', details: 'Single-PDF dropzone supporting click, drag-and-drop, and paste (.pdf).' },
      { area: 'Top Identity Bar', details: 'Shows filename, page count, file size, Close button, and Run PDF→Text CTA.' },
      { area: 'Page Section Markers', details: 'Prefixes each page block with `--- Page N ---` for easy navigation.' },
      { area: 'Live Counts Bar', details: 'Reports exact total extracted words and characters directly above the text pane.' },
      { area: 'Copy & Download Controls', details: 'One-click clipboard Copy button (with checkmark state) and Download `.txt` button.' },
      { area: 'Output Viewer', details: '14-row monospace read-only textarea for rapid inspection and selection.' },
    ],
    features: [
      { title: 'Clean Page-by-Page Output', body: 'Inserts readable page headers so you never lose track of where quotes originate.' },
      { title: 'Instant Copy & Save', body: 'Copy directly to clipboard or download a UTF-8 `.txt` file in one click.' },
      { title: 'Word & Character Totals', body: 'Displays exact extracted counts immediately above the output box.' },
      { title: '100% Private Parsing', body: 'Runs locally via PDF.js without uploading sensitive text.' },
    ],
    specs: [
      { label: 'Input Format', value: 'Single text-based PDF (.pdf)' },
      { label: 'Output Format', value: 'Plain text (.txt) + Clipboard Copy' },
      { label: 'Encoding', value: 'UTF-8 with page markers' },
      { label: 'Processing', value: '100% client-side (PDF.js)' },
    ],
    useCases: [
      'Pulling clean plain text out of articles, transcripts, or whitepapers',
      'Counting and archiving text content from multi-page PDF reports',
      'Feeding clean text into code editors, note apps, or translation tools',
      'Grabbing quotes quickly without broken PDF line-selection glitches',
    ],
    faqs: [
      { q: 'Why did my PDF return blank text?', a: 'It is likely a scanned image PDF without an embedded text layer. Use PDF OCR to extract text from scanned pages.' },
      { q: 'Are page breaks preserved in the text output?', a: 'Yes. Every page starts with a clear `--- Page N ---` separator.' },
      { q: 'Can I copy straight to my clipboard?', a: 'Yes. Click the Copy button right above the extracted text pane.' },
      { q: 'Does it keep text local?', a: 'Yes. Nothing leaves your browser memory.' },
    ],
  },

  'pdf-to-html': {
    steps: [
      {
        title: 'Upload your PDF file',
        body: 'Drop, select, or paste your PDF document to load page 1 in the preview workspace.',
      },
      {
        title: 'Generate clean HTML',
        body: 'Click Run PDF→HTML to convert every page into semantic `<section>`, `<h2>`, and `<p>` markup with properly escaped entities.',
      },
      {
        title: 'Copy or download .html',
        body: 'Inspect the generated source code and word/character totals, copy to clipboard, or download a complete standalone `.html` document.',
      },
    ],
    deepGuide: [
      {
        title: 'What PDF To HTML Does',
        body: 'PDF To HTML transforms text-based PDF documents into clean, standards-compliant HTML5 markup wrapped in a full `<!doctype html>` skeleton. Every page becomes a semantic `<section data-page="N">` block.',
      },
      {
        title: 'Safe Entity Escaping',
        body: 'All extracted text passes through HTML escaping so symbols like `<`, `>`, and `&` render cleanly in browsers without breaking markup or introducing malformed tags.',
      },
      {
        title: 'Live Source Inspection',
        body: 'Review the formatted HTML directly inside the 14-row monospace viewer with exact word and character counts displayed above.',
      },
      {
        title: 'Copy or Export Standalone File',
        body: 'Copy the HTML straight into your CMS, email template, or static site editor, or click Download to save `<original-name>.html`.',
      },
      {
        title: 'Local Processing & Speed',
        body: 'PDF parsing and HTML string generation execute exclusively inside your browser tab with zero server calls.',
      },
      {
        title: 'Round-Trip & Markdown Options',
        body: 'Want to turn HTML back into a PDF? Use HTML To PDF. Prefer lightweight documentation syntax instead of HTML tags? Switch to PDF To Markdown.',
      },
    ],
    aToZGuide: [
      { area: 'Input & Dropzone', details: 'Single-PDF dropzone supporting click, drag-and-drop, and paste (.pdf).' },
      { area: 'Top Identity Bar', details: 'Displays filename, page count, file size, Close button, and Run PDF→HTML CTA.' },
      { area: 'Semantic HTML Output', details: 'Generates full `<!doctype html>` document with `<section data-page="N">`, `<h2>`, and `<p>` tags.' },
      { area: 'HTML Escaping', details: 'Escapes special characters and sets `<title>` safely to the sanitized base filename.' },
      { area: 'Counters & Export Bar', details: 'Live word/character readout, Copy button, and Download `.html` button.' },
    ],
    features: [
      { title: 'Clean Semantic HTML5', body: 'Wraps each page in `<section data-page="N">` with headings and paragraph tags.' },
      { title: 'Properly Escaped Entities', body: 'Special characters never break your markup when pasted into a CMS.' },
      { title: 'Standalone File Output', body: 'Exports a complete, ready-to-open `.html` document with doctype and UTF-8 charset.' },
      { title: 'Zero Uploads', body: 'Runs entirely locally using PDF.js in your browser.' },
    ],
    specs: [
      { label: 'Input Format', value: 'Single text-based PDF (.pdf)' },
      { label: 'Output Format', value: 'Semantic HTML5 (.html) + Copy' },
      { label: 'Structure', value: 'Doctype · UTF-8 · `<section>` · `<h2>` · `<p>`' },
      { label: 'Processing', value: '100% client-side (PDF.js)' },
    ],
    useCases: [
      'Publishing PDF policy pages or announcements natively on a website',
      'Migrating legacy PDF guides into clean HTML CMS blocks',
      'Inspecting text layout inside a code editor without messy inline positioning',
      'Creating lightweight browser-readable archives from internal reports',
    ],
    faqs: [
      { q: 'Does the output include heavy absolute-positioned CSS?', a: 'No. It generates clean, semantic HTML5 (`<section>`, `<h2>`, `<p>`) that is easy to style inside any website or blog.' },
      { q: 'Are special symbols safely escaped?', a: 'Yes. Characters such as `<`, `>`, and `&` are escaped automatically.' },
      { q: 'Can I copy just the HTML without downloading?', a: 'Yes. Click the Copy button right above the output box.' },
      { q: 'What if my PDF is scanned images?', a: 'Run PDF OCR first since scanned PDFs do not contain a selectable text layer.' },
    ],
  },

  'html-to-pdf': {
    steps: [
      {
        title: 'Write or paste your HTML',
        body: 'Enter any HTML snippet with inline styling directly inside the HTML Code editor (pre-loaded with a clean Invoice Summary sample).',
      },
      {
        title: 'Verify in Live Preview',
        body: 'Switch to the Live Preview tab in the settings panel to review sanitized typography, spacing, and colors before rendering.',
      },
      {
        title: 'Export paginated PDF',
        body: 'Click Export PDF to render your sanitized HTML at 2× resolution into a multi-page A4 PDF download.',
      },
    ],
    deepGuide: [
      {
        title: 'What HTML To PDF Does',
        body: 'HTML To PDF renders custom HTML snippets directly into crisp, paginated A4 PDF documents inside your browser using DOMPurify, html2canvas, and jsPDF.',
      },
      {
        title: 'HTML Code & Live Preview Tabs',
        body: 'Toggle effortlessly between "HTML Code" (monospace editor) and "Live Preview" (rendered white paper preview card) from the settings panel.',
      },
      {
        title: 'Built-In DOMPurify Sanitization',
        body: 'Both the live preview and the final PDF renderer automatically pass your markup through DOMPurify locally, stripping unsafe scripts while preserving clean layout HTML and inline CSS styles.',
      },
      {
        title: 'Automatic A4 Multi-Page Pagination',
        body: 'Tall HTML content is rendered inside a 794 px wide white sheet at 2× scale and automatically sliced across as many A4 pages as needed so nothing gets truncated.',
      },
      {
        title: 'Client-Side Rendering Privacy',
        body: 'Invoices, receipts, quotes, and formatted letters render purely on your machine — no headless server browser ever receives your HTML.',
      },
      {
        title: 'Styling Best Practice',
        body: 'For predictable typography and spacing, use inline CSS styles (like `font-family`, `color`, `padding`, `line-height`, and `border-bottom`) with clean web-safe fonts.',
      },
    ],
    aToZGuide: [
      { area: 'Workspace Entry', details: 'Opens directly in the live studio editor (no upload required) with a sample Invoice Summary.' },
      { area: 'Top Identity Bar', details: 'Shows `html-to-pdf.pdf` filename and Export PDF primary CTA.' },
      { area: 'HTML Code / Live Preview Tabs', details: 'Two-button workspace toggle inside the settings panel.' },
      { area: 'DOMPurify Sanitization', details: 'Automatically sanitizes HTML (`USE_PROFILES: { html: true }`) before preview and export.' },
      { area: 'Render Pipeline', details: 'Uses html2canvas at 2× scale (794 px width) + jsPDF A4 automatic pagination.' },
      { area: 'Output Filename', details: 'Saves `html-to-pdf.pdf` directly to your device.' },
    ],
    features: [
      { title: 'Edit & Live Preview Toggle', body: 'Inspect sanitized rendered styling side-by-step before generating your PDF.' },
      { title: 'DOMPurify Protection', body: 'Automatically sanitizes markup locally for safe preview and PDF rendering.' },
      { title: 'Automatic Multi-Page Flow', body: 'Tall HTML snippets paginate smoothly onto multiple A4 sheets.' },
      { title: 'Crisp 2× Canvas Export', body: 'Preserves typography, colors, borders, and layout inside your browser.' },
    ],
    specs: [
      { label: 'Input Format', value: 'HTML + inline CSS' },
      { label: 'Output Format', value: 'Paginated A4 PDF (.pdf)' },
      { label: 'Render Engine', value: 'DOMPurify · html2canvas (2×) · jsPDF' },
      { label: 'Processing', value: '100% client-side in browser' },
    ],
    useCases: [
      'Generating clean branded invoices, receipts, or estimates from HTML templates',
      'Saving styled email newsletters or reports as printable A4 PDFs',
      'Exporting resume snippets or portfolio cards with custom inline styling',
      'Testing sanitized HTML layouts before embedding in web applications',
    ],
    faqs: [
      { q: 'Does it support inline CSS styles?', a: 'Yes. Inline styles for colors, fonts, padding, margins, tables, and borders render faithfully in both Live Preview and PDF output.' },
      { q: 'Are scripts automatically stripped?', a: 'Yes. DOMPurify sanitizes your HTML locally before displaying or rendering it.' },
      { q: 'What happens if my HTML is taller than one A4 page?', a: 'The exporter automatically adds additional A4 pages until the entire rendered document fits.' },
      { q: 'Is my HTML sent to a server?', a: 'Never. Everything renders inside your browser tab.' },
    ],
  },

  'pdf-to-markdown': {
    steps: [
      {
        title: 'Load your PDF document',
        body: 'Drop, select, or paste a text-based PDF to inspect page 1 in the preview area.',
      },
      {
        title: 'Convert to Markdown',
        body: 'Click Run PDF→Markdown to extract page sections (`## Page N`), heading candidates (`###`), and clean paragraphs separated by `---`.',
      },
      {
        title: 'Copy or download .md file',
        body: 'Check the live word and character counts, copy directly to your clipboard, or download `<original-name>.md`.',
      },
    ],
    deepGuide: [
      {
        title: 'What PDF To Markdown Does',
        body: 'PDF To Markdown converts text-based PDFs into clean Markdown syntax formatted for GitHub READMEs, Notion, Obsidian, documentation sites, and static site generators.',
      },
      {
        title: 'Automatic Section & Heading Formatting',
        body: 'Each PDF page opens with an H2 heading (`## Page N`), pages are separated by horizontal rules (`---`), and concise uppercase-starting title lines without ending punctuation are promoted to H3 headings (`###`).',
      },
      {
        title: 'Live Readout & Monospace Preview',
        body: 'Review the complete `.md` output inside a clean monospace textarea along with total extracted word and character counts above.',
      },
      {
        title: 'Copy & Save Workflow',
        body: 'Click Copy to move Markdown straight into your editor or note vault, or click Download to save a ready-to-commit `.md` file.',
      },
      {
        title: 'Zero Server Uploads',
        body: 'Parsing happens locally via PDF.js inside browser memory so unpublished docs and internal RFCs remain private.',
      },
      {
        title: 'Alternative Text Exports',
        body: 'For pure unformatted text use PDF To Text; for web markup use PDF To HTML; for full editable styling use PDF To Word.',
      },
    ],
    aToZGuide: [
      { area: 'Input & Dropzone', details: 'Single-PDF dropzone supporting click, drag-and-drop, and paste (.pdf).' },
      { area: 'Top Identity Bar', details: 'Displays filename, page count, size, Close button, and Run PDF→Markdown CTA.' },
      { area: 'Markdown Heuristics', details: 'Outputs `## Page N`, horizontal rules `---`, and auto-promotes short heading lines to `###`.' },
      { area: 'Stats & Action Bar', details: 'Live word/character counter, clipboard Copy button, and Download `.md` button.' },
      { area: 'Output Viewer', details: '14-row monospace textarea for fast selection and review.' },
    ],
    features: [
      { title: 'Clean Documentation Syntax', body: 'Structured with H2 page headers, H3 subheadings, and clean horizontal dividers.' },
      { title: 'Notion & Obsidian Ready', body: 'Paste directly into Markdown note apps, wikis, or GitHub repos.' },
      { title: 'Copy & .md File Export', body: 'Instant clipboard copy or one-click `.md` download.' },
      { title: '100% Client-Side', body: 'Fast local extraction with zero uploads or tracking.' },
    ],
    specs: [
      { label: 'Input Format', value: 'Single text-based PDF (.pdf)' },
      { label: 'Output Format', value: 'Markdown (.md) + Copy' },
      { label: 'Syntax Rules', value: '`## Page N` · `### Headings` · `---` Dividers' },
      { label: 'Processing', value: '100% client-side (PDF.js)' },
    ],
    useCases: [
      'Importing research papers or reference PDFs into Obsidian or Notion vaults',
      'Migrating product documentation from PDFs into Git-based Markdown repos',
      'Preparing clean structured notes from lecture slides or study handouts',
      'Summarizing long multi-page specifications into readable Markdown drafts',
    ],
    faqs: [
      { q: 'Does it preserve page divisions?', a: 'Yes. Each page starts with `## Page N` and is separated by a Markdown horizontal rule (`---`).' },
      { q: 'Can I paste the output directly into Obsidian or Notion?', a: 'Yes. Click Copy and paste straight into any Markdown-compatible editor.' },
      { q: 'What if a PDF contains only scanned photos?', a: 'Use PDF OCR first to extract text from scanned image pages.' },
      { q: 'Is my file uploaded?', a: 'No. Extraction runs purely in browser memory.' },
    ],
  },

  'text-to-pdf': {
    steps: [
      {
        title: 'Type or paste your text',
        body: 'Enter notes, essays, code logs, or drafts directly inside the full-height monospace studio editor.',
      },
      {
        title: 'Choose page size & font size',
        body: 'Select A4, US Letter, or US Legal and drag the Font Size slider (8–28 pt) while watching live word, character, and estimated page counts.',
      },
      {
        title: 'Export formatted PDF',
        body: 'Click Export PDF to automatically wrap lines, paginate cleanly with 48 pt margins, and download `text-to-pdf.pdf`.',
      },
    ],
    deepGuide: [
      {
        title: 'What Text To PDF Does',
        body: 'Text To PDF converts plain text directly into a crisp, vector-text PDF document using pdf-lib’s embedded Helvetica font. Unlike screenshots, every word stays razor-sharp at any zoom level and fully searchable.',
      },
      {
        title: 'Page Size & Font Size Controls',
        body: 'Pick A4 (default), US Letter, or US Legal in the settings panel. Adjust Font Size from 8 pt to 28 pt (default 12 pt) with automatic 1.45× line height spacing.',
      },
      {
        title: 'Live Word, Character & Page Estimates',
        body: 'As you type or paste, both the top identity bar and settings panel update live word count, character count, and estimated page count (~380 words per page).',
      },
      {
        title: 'Automatic Word Wrapping & Pagination',
        body: 'Long paragraphs wrap cleanly inside 48 pt left/right margins using exact font width measurements, preserving blank lines as paragraph spacing and inserting new pages automatically.',
      },
      {
        title: 'Safe Character Encoding',
        body: 'Text is normalized via WinAnsi conversion before embedding so smart quotes, dashes, and standard punctuation render cleanly without crashing.',
      },
      {
        title: 'Instant Private Creation',
        body: 'Opens directly in the studio editor with zero uploads, zero sign-ups, and zero watermarks.',
      },
    ],
    aToZGuide: [
      { area: 'Workspace Entry', details: 'Opens directly into the live text editor (no file upload step needed).' },
      { area: 'Top Identity Bar', details: 'Shows `text-to-pdf.pdf`, estimated page count, live Words count, and Export PDF CTA.' },
      { area: 'Page Size Dropdown', details: 'Supports A4, US Letter, and US Legal.' },
      { area: 'Font Size Slider', details: 'Range 8 pt to 28 pt (default 12 pt) with 1.45× automatic line height.' },
      { area: 'Live Counters', details: 'Displays exact word count, character count, and estimated page count.' },
      { area: 'Margins & Wrapping', details: '48 pt margins on all sides with automatic exact-width word wrapping and paragraph breaks.' },
      { area: 'Output Format', details: 'Vector-text PDF (`text-to-pdf.pdf`) generated via pdf-lib Helvetica font.' },
    ],
    features: [
      { title: 'True Vector Text Output', body: 'Uses real Helvetica PDF fonts so text stays selectable, searchable, and print-sharp.' },
      { title: 'Smart Auto Pagination', body: 'Wraps lines accurately inside 48 pt margins and flows cleanly across multiple pages.' },
      { title: 'Live Word & Page Stats', body: 'Tracks exact word count, characters, and page estimates as you type.' },
      { title: 'Zero Server Uploads', body: 'Draft sensitive letters, notes, and docs strictly inside your browser.' },
    ],
    specs: [
      { label: 'Input Format', value: 'Plain text (typed or pasted)' },
      { label: 'Output Format', value: 'Vector-text PDF (.pdf)' },
      { label: 'Page Sizes', value: 'A4 · US Letter · US Legal (48 pt margins)' },
      { label: 'Font Controls', value: 'Helvetica · 8–28 pt (1.45× line height)' },
      { label: 'Processing', value: '100% client-side (pdf-lib)' },
    ],
    useCases: [
      'Turning quick meeting notes or drafts into shareable, non-editable PDFs',
      'Formatting plain text READMEs or logs for clean printing or archiving',
      'Exporting scripts, essays, or instructions with exact page sizes',
      'Creating lightweight vector documents directly in the browser without Word',
    ],
    faqs: [
      { q: 'Is the text inside the exported PDF selectable?', a: 'Yes. It embeds true Helvetica vector text via pdf-lib so readers can highlight, search, and copy.' },
      { q: 'Does it preserve blank lines between paragraphs?', a: 'Yes. Empty lines create clean vertical paragraph breaks automatically.' },
      { q: 'What paper sizes are supported?', a: 'Choose between A4, US Letter, and US Legal in the settings panel.' },
      { q: 'Are my notes saved or uploaded anywhere?', a: 'Never. Everything stays strictly inside browser memory.' },
    ],
  },

  'pdf-ocr': {
    steps: [
      {
        title: 'Upload a scanned PDF',
        body: 'Drop, select, or paste any scanned or image-based PDF file to preview page 1.',
      },
      {
        title: 'Run in-browser Tesseract OCR',
        body: 'Click Run OCR to render every page at 2× grayscale with contrast boost and recognize English text locally via WebAssembly.',
      },
      {
        title: 'Copy or download extracted text',
        body: 'Wait for page-by-page progress to finish, review word/character totals, copy to clipboard, or download `<original-name>.txt`.',
      },
    ],
    deepGuide: [
      {
        title: 'What PDF OCR Does',
        body: 'PDF OCR uses the real Tesseract.js engine running locally inside your browser to read printed text from scanned PDFs and image-based pages that lack a selectable text layer.',
      },
      {
        title: 'Automatic Contrast Pre-Processing',
        body: 'Before feeding pixels into Tesseract, every page is rendered via PDF.js at 2× resolution in grayscale with a 1.25× contrast enhancement so faint scans and photocopies produce cleaner recognition results.',
      },
      {
        title: 'Live Page-by-Page Progress',
        body: 'The studio status banner keeps you informed as Tesseract initializes and processes each page (`Running OCR on page X of Y...`). All recognized pages combine with `--- Page N ---` headers.',
      },
      {
        title: 'Inspect, Copy & Save Output',
        body: 'Once complete, inspect the full extracted text in the monospace viewer, verify word and character counts, click Copy, or click Download to save a `.txt` file.',
      },
      {
        title: '100% Local WebAssembly Privacy',
        body: 'Unlike cloud OCR services that upload private scans to remote GPUs, Tesseract.js runs right inside your own device tab. Confidential IDs, contracts, and receipts stay local.',
      },
      {
        title: 'Performance Tip for Long Scans',
        body: 'OCR is CPU-intensive on large documents. For best speed on phones or older laptops, consider extracting just the pages you need first using PDF Extract Pages.',
      },
    ],
    aToZGuide: [
      { area: 'Input & Dropzone', details: 'Single-PDF dropzone supporting click, drag-and-drop, and paste (.pdf).' },
      { area: 'Top Identity Bar', details: 'Shows filename, page count, file size, Close button, and Run OCR CTA.' },
      { area: 'Pre-Processing Pipeline', details: 'Renders pages at 2× PDF.js scale with grayscale and 1.25× contrast enhancement.' },
      { area: 'OCR Engine', details: 'Client-side Tesseract.js WebAssembly worker (`eng` language model), cleanly terminated after completion.' },
      { area: 'Progress Banner', details: 'Displays live initialization and per-page progress updates.' },
      { area: 'Output Viewer & Export', details: 'Page-marked text box with word/char counts, Copy button, and `.txt` Download button.' },
    ],
    features: [
      { title: 'Real Tesseract.js OCR', body: 'Genuine in-browser optical character recognition — zero mock output or cloud uploads.' },
      { title: 'Grayscale Contrast Boost', body: 'Enhances scanned pages at 2× scale with 1.25× contrast for higher text accuracy.' },
      { title: 'Page-by-Page Markers', body: 'Clearly labels output sections with `--- Page N ---` for easy verification.' },
      { title: 'Copy & .txt Export', body: 'Review word/char totals, copy immediately, or save a UTF-8 `.txt` file.' },
    ],
    specs: [
      { label: 'Input Format', value: 'Scanned / image PDF (.pdf)' },
      { label: 'Output Format', value: 'Recognized plain text (.txt) + Copy' },
      { label: 'OCR Engine', value: 'Tesseract.js (English · Browser WASM)' },
      { label: 'Pre-Processing', value: '2× scale · Grayscale · 1.25× contrast' },
      { label: 'Processing', value: '100% client-side in browser' },
    ],
    useCases: [
      'Making photographed receipts, letters, and invoices searchable and copyable',
      'Extracting editable drafts from old scanned contracts or printed handouts',
      'Digitizing textbook pages for study notes without manual retyping',
      'Reading flat image PDFs that return empty results in standard PDF To Text',
    ],
    faqs: [
      { q: 'Why does OCR take a few seconds per page?', a: 'Tesseract runs real optical character recognition directly on your device’s CPU inside WebAssembly instead of sending files to an external server.' },
      { q: 'Which language is currently supported?', a: 'The bundled worker runs the English (`eng`) OCR model.' },
      { q: 'Does it work on multi-page scanned PDFs?', a: 'Yes. It processes every page sequentially and shows live progress updates.' },
      { q: 'For faster OCR on a 50-page scan, what should I do?', a: 'Use PDF Extract Pages first to isolate only the pages you need, then run OCR on that smaller PDF.' },
    ],
  },

  'pdf-grayscale': {
    steps: [
      {
        title: 'Upload your color PDF',
        body: 'Drop, select, or paste your PDF document to load a live grayscale preview of page 1.',
      },
      {
        title: 'Verify grayscale preview',
        body: 'Confirm readability of charts, headings, and photos in the monochrome preview stage.',
      },
      {
        title: 'Convert & download',
        body: 'Click Run Grayscale to convert every page to crisp black-and-white and download `<original-name>-grayscale.pdf`.',
      },
    ],
    deepGuide: [
      {
        title: 'What PDF Grayscale Does',
        body: 'PDF Grayscale converts color PDF pages into monochrome black-and-white shades directly inside your browser. It is ideal for saving color ink or toner before printing and matching black-and-white publishing guidelines.',
      },
      {
        title: 'Live Monochrome Page 1 Preview',
        body: 'As soon as your file opens, the studio stage applies a grayscale preview filter to page 1 so you can check contrast and legibility before converting.',
      },
      {
        title: 'Balanced Conversion Pipeline',
        body: 'Each page is rebuilt using PDF.js + pdf-lib at 1.6× resolution and JPEG quality 85% with full luminance grayscale conversion, preserving original page dimensions.',
      },
      {
        title: 'Flattening & Print Predictability',
        body: 'Because every page is converted to clean grayscale pixels, laser and inkjet printers output predictable neutral tones with zero accidental color-ink usage.',
      },
      {
        title: 'Client-Side Privacy',
        body: 'Conversion happens exclusively in local browser RAM with zero server uploads and zero watermarks.',
      },
      {
        title: 'Optional Compression Step',
        body: 'Need an even smaller monochrome file for email or portal upload limits? Switch straight to PDF Compressor after saving.',
      },
    ],
    aToZGuide: [
      { area: 'Input & Dropzone', details: 'Single-PDF dropzone supporting click, drag-and-drop, and paste (.pdf).' },
      { area: 'Top Identity Bar', details: 'Shows filename, page count, file size, Close button, and Run Grayscale CTA.' },
      { area: 'Preview Stage', details: 'Live monochrome CSS grayscale preview of Page 1 before running conversion.' },
      { area: 'Conversion Settings', details: '1.6× PDF.js render scale · 85% JPEG quality · luminance grayscale transform.' },
      { area: 'Output Filename', details: 'Downloads `<original-name>-grayscale.pdf` preserving original page count and dimensions.' },
    ],
    features: [
      { title: 'Instant Monochrome Preview', body: 'Check page 1 readability in black-and-white before exporting.' },
      { title: 'Ink-Saving Print Output', body: 'Eliminates color channel data so printers consume zero color toner.' },
      { title: 'Sharp 1.6× Quality', body: 'Rebuilds pages cleanly at 85% JPEG quality matching source dimensions.' },
      { title: 'Zero Server Uploads', body: 'Runs 100% locally inside your browser tab.' },
    ],
    specs: [
      { label: 'Input Format', value: 'Single color PDF (.pdf)' },
      { label: 'Output Format', value: 'Grayscale PDF (.pdf)' },
      { label: 'Render Settings', value: '1.6× scale · JPEG Q85% · Grayscale' },
      { label: 'Processing', value: '100% client-side in browser' },
    ],
    useCases: [
      'Saving expensive color ink/toner when printing reports or drafts',
      'Preparing black-and-white manuscripts for academic or print submissions',
      'Previewing how color charts and graphs read when photocopied',
      'Standardizing mixed color/scan documents into a uniform monochrome look',
    ],
    faqs: [
      { q: 'Does grayscale help save printer ink?', a: 'Yes. Removing color information prevents printers from mixing expensive CMY ink cartridges during printing.' },
      { q: 'Will the exported PDF keep the same page size?', a: 'Yes. Every page retains its original width and height.' },
      { q: 'Are my documents sent anywhere?', a: 'Never. Conversion occurs strictly inside your browser tab.' },
      { q: 'Does this support multi-page color PDFs?', a: 'Yes. Every page in the document is converted automatically.' },
    ],
  },
};
