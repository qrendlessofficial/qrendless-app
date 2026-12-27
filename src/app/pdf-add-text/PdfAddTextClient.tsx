'use client';

/**
 * Add Text to PDF — client page shell.
 * ─────────────────────────────────────────────────────────────────────────────
 * The interactive editing experience is the shared PdfEditEngine — same to
 * same with Edit PDF: click anywhere to place the caret and type, select and
 * highlight, restyle with 16 fonts / sizes / colors / alignment, bullets,
 * links, full undo, and the same pdf-lib save pipeline that draws real vector
 * text into the original pages. This file keeps the tool's own branding,
 * landing page and marketing content.
 */

import PdfEditEngine, { type PdfEditEngineBranding } from '@/components/shared/pdf-edit-engine';
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';
import { FeatureList, HowItWorksSteps, ToolFaq, UseCaseList } from '@/components/shared/ToolLanding';
import { ToolDeepGuide } from '@/components/shared/ToolDeepGuide';
import { PDF_DEEP_GUIDE } from '@/lib/pdf-deep-guide-content';
import RelatedPdfTools from '@/components/shared/RelatedPdfTools';
import {
  Zap, Shield, Settings2, MousePointerClick, FileText, Eye, Smartphone,
  Boxes, Move, Globe, Type, ArrowRight, FileDown,
} from '@/components/shared/sprite-icons';

// ─── Marketing data ──────────────────────────────────────────────────────────
// MARKETING_STATS removed per user request — all 4 stat entries
// ("Add Any Text", "100% Browser-Based", "No Sign-up Needed",
// "Click to Place") were removed across Tasks 31 + 34. The STATS BAR
// section that rendered them was also removed below to avoid an empty bar.

const FEATURE_CARDS = [
  { icon: Zap, title: 'Fast Text Add', desc: 'Type your text, pick size and color, click on the preview where you want the text. Get the new PDF in seconds. No waiting, no queue.', color: 'from-primary-gradient-from to-primary-gradient-to' },
  { icon: Shield, title: '100% Private', desc: 'Your PDF never leaves your device. pdf-lib does all the work inside your browser. No uploads, no tracking, no copies.', color: 'from-primary to-primary' },
  { icon: Settings2, title: 'Full Control', desc: 'Set the text, font size (8-72pt), color, opacity, rotation, and exact X and Y position. Place text precisely on any page.', color: 'from-amber-600 to-amber-500' },
  { icon: MousePointerClick, title: 'Click to Place', desc: 'See a live preview of the page. Click anywhere on it to place the text right there. Or type exact X and Y coordinates in points.', color: 'from-teal-600 to-teal-500' },
];

const USE_CASES = [
  { icon: FileText, name: 'Add Notes', desc: 'Add a small note to a PDF page — a comment, a reminder, or a quick fix — without changing the original text.' },
  { icon: Eye, name: 'Label Pages', desc: 'Add a "Page 1 of 10" label, a "DRAFT" stamp, or a section name on any page. Place it in any corner or center.' },
  { icon: Smartphone, name: 'Add a Date', desc: 'Stamp the date a document was signed or approved. The text stays on the page forever, in any color and size.' },
  { icon: Boxes, name: 'Add a Signature', desc: 'Type your name in a script-like color and size to fake a signature. Or add a tagline like "Approved by Jane Doe".' },
  { icon: Move, name: 'Position Precisely', desc: 'Need the text at exactly X=72, Y=36? Type those numbers in. Perfect for forms, watermarks, or precise placement.' },
  { icon: Globe, name: 'Add a Brand', desc: 'Add your website name or company name to the bottom corner of every page. Free branding for slide decks and ebooks.' },
];

const HOW_IT_WORKS = [
  { icon: MousePointerClick, title: '1. Upload Your PDF', desc: 'Click to pick a PDF, drag and drop, or paste from your clipboard. The tool shows a live preview of the first page. Your file stays on your device.' },
  { icon: Settings2, title: '2. Type Text and Pick Options', desc: 'Type your text, pick a font size (8-72pt), color, opacity, and rotation, and the page to add it on. Type X and Y or click on the preview to place it.' },
  { icon: FileDown, title: '3. Add Text and Download', desc: 'Click "Add Text". pdf-lib draws your text on the page with your exact settings. Click Download and the new PDF saves to your device.' },
];

const FAQ_ITEMS = [
  { q: 'Is the add text to PDF tool free?', a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Add text to one PDF or a hundred — same free price forever.' },
  { q: 'How does the add text to PDF tool work?', a: 'The tool loads your PDF inside your browser using the pdf-lib JavaScript library. You type your text, pick a font size, color, opacity, and rotation, then choose a page. The tool calls page.drawText() with your settings on the page you pick, then saves the result. Nothing is sent to a server.' },
  { q: 'Is my PDF uploaded to a server?', a: 'No. Your PDF never leaves your device. All text drawing happens inside your browser using pdf-lib. There is no upload, no server copy, no tracking. 100% private.' },
  { q: 'How do I position the text on the page?', a: 'Two ways. Type X and Y in the inputs (in points from the bottom-left corner — 1 point is 1/72 inch), or click on the live preview image to place the text exactly where you want it. The X and Y inputs update when you click.' },
  { q: 'How is this different from the watermark tool?', a: 'The watermark tool stamps one piece of text on every page in a preset position with a big centered look. This tool lets you place text precisely on one page (or every page) at exact X and Y coordinates, with full control over font size, color, opacity, and rotation. Use the watermark tool for "DRAFT" or "CONFIDENTIAL" stamps. Use this tool for notes, labels, dates, signatures, or precise text placement.' },
  { q: 'What font does the tool use?', a: 'You can pick from a set of built-in fonts (clean sans-serif and classic serif options) plus premium display fonts that ship with the site. Characters that a standard PDF font cannot draw are removed automatically before the text is written, and the tool tells you when that happened.' },
  { q: 'Can I add text on more than one page?', a: 'Yes. Pick "All Pages" to add the same text on every page at the same X and Y position, or "Specific Page" to add it on only one page. You can run the tool multiple times on the result if you want different text on different pages.' },
  { q: 'Can I add text to a password-protected PDF?', a: 'No. The tool cannot open or read password-protected PDFs. Remove the password in your PDF reader first, save a copy without a password, and then add text to that copy here.' },
];

// Complete A-to-Z guide (long-form landing content, Add Text only).
const ADD_TEXT_GUIDE = (
          <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to adding text to a PDF">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="max-w-4xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                  Complete Guide
                </div>
                <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                  PDF Add Text: The Complete A-to-Z Guide
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  Everything you need to know about adding text to a PDF — fonts, sizes, positions, colors, and how to place a label, note, or stamp on any page without uploading your file.
                </p>
              </div>

              <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-bold prose-headings:tracking-[-0.03em] prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">

                <h3>What Is a PDF Add Text Tool?</h3>
                <p>
                  A <strong>PDF Add Text tool</strong> is a feature that lets you type a string of
                  text and stamp it onto any page of a PDF file. You control the font size, the
                  color, the opacity, the rotation, and the exact X and Y position where the text
                  lands. The tool then redraws the page with your text on top and saves a fresh
                  copy of the PDF for you to download.
                </p>
                <p>
                  Think of it as a sticky note that becomes part of the page. Once you click Add
                  Text, the text stays put every time anyone opens the file. Use it to label a
                  page, drop a date on a signed contract, write DRAFT across a working copy, or
                  type a short note next to a paragraph. The text becomes part of the PDF, not a
                  floating comment.
                </p>
                <p>
                  This is different from a typical PDF annotation, which most readers let you hide
                  or delete. Add Text burns the text into the page so it cannot be removed without
                  re-editing the file. That is exactly what you want for labels, stamps, dates, and
                  simple signatures that need to travel with the document.
                </p>

                <h3>Why Use Our Free PDF Add Text Tool?</h3>
                <p>Here are five reasons people pick our tool:</p>
                <ul>
                  <li>
                    <strong>Click to place.</strong> See a live preview of the page. Click any
                    spot, and the text drops right there. You can also type exact X and Y
                    coordinates in points if you need pixel-precision placement on a form or
                    template.
                  </li>
                  <li>
                    <strong>Full style control.</strong> Pick a font size from 8 to 72 points.
                    Pick any color with a color wheel or hex code. Set opacity from 0 to 100
                    percent. Rotate the text in 90-degree steps. Match the look of any label,
                    stamp, or signature.
                  </li>
                  <li>
                    <strong>One page or every page.</strong> Add the text to a single page, or
                    stamp the same text on every page at the same X and Y position. Great for
                    page footer labels, document IDs, or watermarks that need to appear on every
                    sheet.
                  </li>
                  <li>
                    <strong>100% browser-based.</strong> No software to install. No signup. No
                    upload. The pdf-lib library does all the text drawing inside your browser, and
                    the new PDF is built on your device.
                  </li>
                  <li>
                    <strong>Free and unlimited.</strong> Add text to one PDF or a hundred. No
                    watermarks added by us, no daily limits, no hidden fees. The tool is free
                    forever.
                  </li>
                </ul>

                <h3>How Adding Text to a PDF Works: A Simple Explanation</h3>
                <p>
                  Behind the screen, the tool relies on the <strong>pdf-lib</strong> JavaScript
                  library, which can read a PDF, draw new text on a page, and save the result.
                  When you click Add Text, the tool follows a four-step process for the page or
                  pages you picked.
                </p>
                <p>
                  First, it loads your PDF into memory as a PDFDocument object. Second, it reads
                  your text string and the font size, color, opacity, rotation, and X and Y
                  position you typed. Third, it calls the <code>page.drawText()</code> method on
                  the target page, passing all your settings. Fourth, it saves the PDFDocument
                  back to a new file and gives you a download link.
                </p>
                <p>
                  All of this happens inside your browser. The original PDF on your device is
                  never touched, and nothing is uploaded to a server. That means contracts,
                  medical forms, and any other sensitive PDF stay completely private on your
                  machine.
                </p>

                <h3>Step-by-Step: Using the PDF Add Text Tool</h3>
                <p>Follow these four steps to add text to any PDF page:</p>
                <ol>
                  <li>
                    <strong>Upload your PDF.</strong> Click the drop zone and pick a file, drag a
                    PDF onto the zone, or paste a file from your clipboard. The tool shows a live
                    preview of the first page. Your file stays on your device.
                  </li>
                  <li>
                    <strong>Type your text and pick options.</strong> Type the text you want to
                    add. Pick a font size from 8 to 72 points. Pick a color with the color wheel
                    or type a hex code. Set opacity and rotation if you need them. Choose the page
                    to add the text on (or pick All Pages).
                  </li>
                  <li>
                    <strong>Position the text.</strong> Click anywhere on the live preview image
                    to drop the text exactly where you clicked. The X and Y coordinate inputs
                    update with the click position. You can also type exact X and Y numbers in
                    points if you want a precise placement.
                  </li>
                  <li>
                    <strong>Click Add Text and download.</strong> The tool draws your text on the
                    page using pdf-lib. The preview updates so you can see the result. Click
                    Download to save the new PDF with the text burned in. Re-run the tool if you
                    want to add more text on other pages.
                  </li>
                </ol>

                <h3>Real-World Examples of Adding Text to a PDF</h3>
                <p>Here are three real jobs where a PDF Add Text tool saves time:</p>
                <ul>
                  <li>
                    <strong>Stamp a contract as DRAFT.</strong> A lawyer edits a 10-page contract
                    and needs to mark every page DRAFT so nobody signs it by mistake. They upload
                    the PDF, type DRAFT in big gray letters, pick All Pages, set opacity to 30
                    percent, and click Add Text. Every page now has a soft DRAFT watermark.
                  </li>
                  <li>
                    <strong>Add a date to a signed form.</strong> A manager signs a release form
                    on paper, scans it back to PDF, and needs to add the date next to the
                    signature. They upload the scanned PDF, type the date in 12-point black text,
                    click on the preview right next to the signature line, and click Add Text.
                    One download and the form is complete.
                  </li>
                  <li>
                    <strong>Label a slide deck.</strong> A teacher exports 30 slides as a single
                    PDF and wants every page to say Class 7B in the bottom corner. They upload
                    the deck, type Class 7B in 10-point text, pick All Pages, click the bottom
                    corner of the preview, and click Add Text. Every slide is labeled in one
                    pass.
                  </li>
                </ul>

                <h3>Who Uses a PDF Add Text Tool? Industries and Roles</h3>
                <p>Lots of people need to add a short string to a PDF. Here are five common groups:</p>
                <ul>
                  <li>
                    <strong>Legal — contracts and drafts.</strong> Lawyers stamp DRAFT,
                    CONFIDENTIAL, or RECEIVED on every page of a working document so the file
                    status is obvious to anyone who opens it.
                  </li>
                  <li>
                    <strong>Accounting — invoices and receipts.</strong> Accountants add a PAID
                    stamp, a date, or a transaction ID to an invoice PDF before archiving it.
                    One small text overlay marks the file as settled.
                  </li>
                  <li>
                    <strong>Education — worksheets and slides.</strong> Teachers label every
                    page of a worksheet with a class name, a date, or a lesson number. Students
                    can sort and reference the right page fast.
                  </li>
                  <li>
                    <strong>Real estate — forms and disclosures.</strong> Agents add a property
                    address, a client name, or a date to standard disclosure forms so each copy
                    is clearly tied to a specific transaction.
                  </li>
                  <li>
                    <strong>Small business — branding.</strong> Owners add a company name, a
                    website, or a phone number to the bottom of every page of a brochure, ebook,
                    or quote PDF. Free branding on every sheet they share.
                  </li>
                </ul>

                <h3>PDF Add Text Glossary: Key Terms Explained</h3>
                <p>These six words show up a lot when people talk about adding text to a PDF. Here is what each one means:</p>
                <dl>
                  <div>
                    <dt><strong>Points</strong></dt>
                    <dd>The unit PDF libraries use for size and position. One point is 1/72 of an
                    inch. A standard page is 612 by 792 points (8.5 by 11 inches). Font sizes and
                    X and Y coordinates are all measured in points.</dd>
                  </div>
                  <div>
                    <dt><strong>X and Y Coordinates</strong></dt>
                    <dd>The position of the text on the page. X is the distance from the left edge.
                    Y is the distance from the bottom edge. Both are in points. Type exact numbers
                    for precise placement, or click the preview to set them automatically.</dd>
                  </div>
                  <div>
                    <dt><strong>Opacity</strong></dt>
                    <dd>How solid or transparent the text is. 100 percent is fully solid. 30
                    percent is a soft watermark look. Lower opacity is good for DRAFT stamps that
                    you want to see but not block the page content.</dd>
                  </div>
                  <div>
                    <dt><strong>Helvetica</strong></dt>
                    <dd>The standard sans-serif font that pdf-lib embeds by default. It is clean,
                    readable, and works for almost any text overlay. Custom fonts would need to
                    be uploaded to your browser first.</dd>
                  </div>
                  <div>
                    <dt><strong>Drawn Text</strong></dt>
                    <dd>Text that has been painted onto the page by the PDF library. It is part of
                    the page content, not a removable comment or annotation. Anyone opening the
                    PDF sees the text as part of the page.</dd>
                  </div>
                  <div>
                    <dt><strong>pdf-lib</strong></dt>
                    <dd>An open-source JavaScript library that can read, edit, and write PDF
                    files inside a browser. It does all the text drawing in this tool. No server
                    is involved.</dd>
                  </div>
                </dl>

                <h3>Tips for Getting the Best Results</h3>
                <p>Follow these five tips and your text will look sharp and land in the right spot:</p>
                <ul>
                  <li>
                    <strong>Click to place, then fine-tune.</strong> Click the preview where you
                    want the text, then nudge the X and Y inputs by a few points to perfect the
                    spot. Faster than typing coordinates from scratch.
                  </li>
                  <li>
                    <strong>Match size to the page.</strong> A 12-point text looks small on a
                    poster and big on a business card. For an 8.5 by 11 page, 12 to 24 points is
                    the sweet spot for labels and 60 to 72 points for big stamps.
                  </li>
                  <li>
                    <strong>Use opacity for watermarks.</strong> If you want a DRAFT or
                    CONFIDENTIAL stamp that does not hide the page, set opacity to 20 or 30
                    percent. The text is visible but does not block what is underneath.
                  </li>
                  <li>
                    <strong>Test on the first page first.</strong> Add text to page 1 only, click
                    Add Text, and check the result in the preview. Confirm the size, color, and
                    position look right before you stamp every page.
                  </li>
                  <li>
                    <strong>Keep text short.</strong> Add Text is best for labels, dates, names,
                    and short stamps. For paragraphs of body text, edit the source document and
                    re-export the PDF instead.
                  </li>
                </ul>

                <h3>Common Mistakes to Avoid</h3>
                <p>These four mistakes cause most add-text problems:</p>
                <ul>
                  <li>
                    <strong>Forgetting to switch pages.</strong> If you add text on page 1 but
                    meant to add it on page 5, the text lands on the wrong sheet. Pick the right
                    page number before you click Add Text, or pick All Pages if you want it on
                    every sheet.
                  </li>
                  <li>
                    <strong>Using a font size that is too small.</strong> An 8-point text is hard
                    to read on a print-out and invisible on a phone. For labels, start at 12
                    points. For stamps, start at 48 points.
                  </li>
                  <li>
                    <strong>Picking a color that blends in.</strong> Light gray text on a white
                    page disappears. Dark text on a dark photo vanishes. Pick a color that
                    contrasts with the background where the text lands.
                  </li>
                  <li>
                    <strong>Confusing add text with a watermark.</strong> The watermark tool
                    stamps one big centered piece of text on every page. The Add Text tool lets
                    you place text precisely on one page (or every page) at exact coordinates.
                    Pick the right tool for the job.
                  </li>
                </ul>

                <h3>PDF Add Text vs Other PDF Tools</h3>
                <p>
                  A <strong>PDF Watermark tool</strong> is great when you want one big stamp
                  across every page in a preset position. You pick the text, the size, and the
                  opacity, and the tool drops a centered watermark on every sheet. Fast and
  visual, but you cannot place the text at a specific X and Y on a specific page.
                </p>
                <p>
                  The <strong>PDF Add Text tool</strong> is the better choice when you need
                  precise placement. You can drop a label in the bottom corner, a date next to a
                  signature, or a note above a paragraph. You control the exact X and Y on a
                  single page, or you can stamp the same text on every page at the same position.
                  Most users keep both tools around — the watermark tool for big stamps, and Add
                  Text for labels, dates, and precise text placement.
                </p>

                <h3>Ready to Add Text to Your PDF?</h3>
                <p>
                  You now know what a PDF Add Text tool is, how it works, who uses it, and what
                  mistakes to avoid. The next step is to try it yourself. Open the tool above,
                  upload your PDF, type your text, pick a size and color, click on the preview to
                  place it, and click Add Text. In a few seconds you will have a new PDF with
                  your text burned in. It is free, private, and runs fully inside your browser.
                </p>

              </article>
            </div>
          </div>
        </section>
);

const BRANDING: PdfEditEngineBranding = {
  toolTitle: 'Add Text to PDF',
  heroIcon: <Type className="h-5 w-5 sm:h-6 sm:w-6" />,
  heroTagline: 'Add text on any page at any position. Pick font size, color, opacity, and rotation. Click on the preview to place it, or type exact X and Y. 100% browser-based — your PDF never leaves your device.',
  dropzoneAriaLabel: 'Upload a PDF: click, drag and drop, or paste from clipboard',
  dropzoneButtonLabel: 'Select PDF files',
  actionLabel: 'Add Text & Download',
  navRailHref: '/pdf-add-text/',
  resultFileSuffix: 'with-text',
  resultReadyTitle: 'Your PDF with text is ready!',
  resetLabel: 'Start over',
  imageAccept: 'image/png,image/jpeg,image/webp,image/gif',
};

export default function PdfAddTextClient() {
  return (
    <PdfEditEngine
      branding={BRANDING}
      belowContent={(fileLoaded) => (fileLoaded ? null : (
        <>
          {/* Demo image — clean text-free illustration with SEO microdata */}
          <ToolDemoImage
            src="/images/pdf-tools/pdf-add-text.webp"
            alt="Free online PDF text editor illustration showing a document with a text cursor adding new lines"
            ariaLabel="pdf-add-text illustration"
            eager={false}
          />
          <FeatureList title='Why Pick Our Add Text to PDF Tool' sub='Full control, real privacy, click-to-place preview. No signup, no watermark, no limits. 100% browser-based.' features={FEATURE_CARDS} band="light" />
          <HowItWorksSteps title='Add Text to a PDF in 3 Steps' steps={HOW_IT_WORKS.map((s) => ({ title: s.title.replace(/^\d+\.\s*/, ''), desc: s.desc }))} band="muted" />
          <UseCaseList title='Add Text to Any PDF Page' sub='From small notes to brand labels — place text precisely on any page.' useCases={USE_CASES.map((u) => ({ icon: u.icon, title: u.name, desc: u.desc }))} band="light" />
          {/* SECTION 7.4: DEEP GUIDE — sits ABOVE the Complete Guide */}
          <ToolDeepGuide content={PDF_DEEP_GUIDE['/pdf-add-text/']} />

          {ADD_TEXT_GUIDE}
          <RelatedPdfTools currentHref="/pdf-add-text/" />
          <ToolFaq title="Frequently Asked Questions" faqs={FAQ_ITEMS} band="light" />
          <section className="relative scroll-clip bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
            <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12 text-center">
              <h2 className="text-lg sm:text-2xl font-bold text-white mb-2">
                Ready to Add Text to Your PDF?
              </h2>
              <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
                Free, no signup, no watermark. Type your text, set size and color, click on the preview to place it, and download. 100% browser-based.
              </p>
              <a
                href="#tool"
                className="inline-flex items-center gap-1.5 px-5 py-2.5 min-h-[44px] sm:min-h-0 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline"
              >
                <Type className="h-4 w-4" /> Start Now
                <ArrowRight className="h-3.5 w-3.5 ml-1" />
              </a>
              <div className="mt-4 text-[10px] sm:text-[11px] text-white/50">
                More free PDF tools —{' '}
                <a href="/pdf-watermark/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Watermark</a>{' · '}
                <a href="/pdf-to-markdown/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF to Markdown</a>{' · '}
                <a href="/pdf-extract-pages/" className="text-white/80 underline underline-offset-2 hover:text-white">Extract Pages</a>{' · '}
                <a href="/pdf-crop/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Crop</a>{' · '}
                <a href="/pdf-merger/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Merger</a>{' · '}
                <a href="/pdf-rotator/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Rotator</a>
              </div>
            </div>
          </section>
        </>
      ))}
    />
  );
}
