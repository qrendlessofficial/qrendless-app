'use client';

/**
 * PDF Edit — client page shell.
 * ─────────────────────────────────────────────────────────────────────────────
 * The interactive editing engine lives in @/components/shared/pdf-edit-engine
 * and is shared with the Add Image to PDF and Add Text to PDF tools so all
 * three give the exact same editing experience ("same to same"). This file
 * keeps Edit PDF's own branding and its landing-page marketing content.
 */

import PdfEditEngine, { type PdfEditEngineBranding } from '@/components/shared/pdf-edit-engine';
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';
import { FeatureList, HowItWorksSteps, ToolFaq, UseCaseList } from '@/components/shared/ToolLanding';
import { ToolDeepGuide } from '@/components/shared/ToolDeepGuide';
import { PDF_DEEP_GUIDE } from '@/lib/pdf-deep-guide-content';
import RelatedPdfTools from '@/components/shared/RelatedPdfTools';
import {
  Type as TypeIcon, Undo2, Shield, Eye, PenTool,
  Image as ImageIcon, Pencil, Square, Copy, MousePointerClick, FileDown,
} from '@/components/shared/sprite-icons';

// ─── Marketing data ──────────────────────────────────────────────────────────

const FEATURE_CARDS = [
  { icon: TypeIcon, title: 'Edit Like Notepad & Word', desc: 'Click any paragraph and the cursor drops exactly where you pointed. Type, backspace, press Enter, select and highlight — real paragraph blocks, no boxes, no borders. One-tap Title/Heading styles, bullet lists, clickable links, sixteen fonts, colors and alignment.', color: 'from-primary-gradient-from to-primary-gradient-to' },
  { icon: Undo2, title: 'Undo Everything', desc: 'Every add, move, restyle, and delete is recorded. Step back with Undo, forward with Redo, or use Ctrl+Z like in any desktop app.', color: 'from-amber-600 to-amber-500' },
  { icon: Shield, title: '100% Private', desc: 'Your PDF never leaves your device. pdf-lib and pdf.js do all the work inside your browser. No uploads, no tracking, no server copy.', color: 'from-primary to-primary' },
  { icon: Eye, title: 'Fast on Huge Files', desc: 'Pages render on demand, one at a time, with cancelled stale renders — so even a 1000-page document stays smooth, with no lag and no memory build-up.', color: 'from-teal-600 to-teal-500' },
];

const USE_CASES = [
  { icon: TypeIcon, name: 'Fix a Wrong Word', desc: 'Click the old text, type the correction in the same spot, and save. The original glyphs are erased and your new text takes their place at the same size and position.' },
  { icon: PenTool, name: 'Highlight Key Clauses', desc: 'Select any words inside a paragraph and tap a marker color — the highlight is part of the text, so it wraps across lines and moves when you edit.' },
  { icon: ImageIcon, name: 'Stamp a Logo', desc: 'Drop your company logo anywhere on the page, resize it, and save — an instant branded document without design software.' },
  { icon: Square, name: 'Remove Text or Images', desc: 'Select text inside a paragraph and press Backspace to delete it, or drag a whiteout box over content you want gone — old prices, images, signatures, anything.' },
  { icon: Pencil, name: 'Sketch a Correction', desc: 'Mark a typo with a freehand pen stroke, add a sticky note with instructions, and drag in the corrected text. Reviewers see exactly what changed and where.' },
  { icon: Copy, name: 'Annotate Homework', desc: 'Teachers mark up essays: highlight the thesis, retype the paragraph in place, and type comments anywhere on the page.' },
];

const HOW_IT_WORKS = [
  { icon: MousePointerClick, title: '1. Upload Your PDF', desc: 'Click to pick a PDF, drag and drop, or paste from clipboard. The page opens as a clean, editable document — nothing else on screen.' },
  { icon: Pencil, title: '2. Edit Like Notepad', desc: 'Click text to place the cursor and type, backspace, Enter, select and highlight. Add bullet lists, titles, links, images, and notes. Everything is undoable.' },
  { icon: FileDown, title: '3. Save and Download', desc: 'Click "Save PDF". Your edits are written onto the original document and the finished file is ready to download.' },
];

const FAQ_ITEMS = [
  { q: 'Is the PDF editor free?', a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Edit one PDF or a hundred — same free price forever.' },
  { q: 'What can I do with the PDF editor?', a: 'Click any paragraph to place the cursor and type, backspace, press Enter, select words and highlight them, build bullet lists that continue on Enter, apply one-tap Title / Heading / Body styles, make text a clickable link, choose from 16 fonts with bold, italic, underline, size, alignment and color, insert images and logos, draw freehand pen strokes, drag semi-transparent highlight boxes and whiteout boxes over graphics, insert horizontal rules, tables, sticky notes, and dates, and move, resize, or delete anything you placed.' },
  { q: 'Is my PDF uploaded to a server?', a: 'No. Your PDF never leaves your device. All editing and saving happens inside your browser using pdf-lib and pdf.js. There is no upload, no server copy, no tracking. 100% private.' },
  { q: 'How does editing existing text work?', a: 'Every paragraph of the page becomes a real editable text block positioned exactly where the original text sits. The original glyphs are erased from the canvas by painting them over with the page\u2019s own background color, so there is never a duplicate or ghost copy behind your text. The cursor lands where you click, Backspace and Enter behave like Notepad, and highlights are inline markers that move with the text. When you save, the same blocks are drawn into the PDF with real fonts.' },
  { q: 'Can I undo a mistake?', a: 'Yes. Every change you commit — added, moved, restyled, or deleted — is recorded. Click Undo to step back and Redo to step forward, or use Ctrl+Z and Ctrl+Shift+Z on your keyboard. The history remembers dozens of steps.' },
  { q: 'Can I edit different pages?', a: 'Yes. Use the page controls in the settings panel to jump to any page — page 1 or page 1000. Your edits stay on the page you made them. When you save, every page keeps its own edits.' },
  { q: 'Will the edited PDF keep its quality?', a: 'Yes. The editor draws your changes onto the original PDF with pdf-lib — the original pages are not re-rendered or recompressed. Your original images and graphics stay exactly as they were, and your text edits are saved as clean vector text.' },
  { q: 'Which fonts can I use for text?', a: 'Sixteen fonts: Helvetica, Times, and Courier with true bold and italic variants, plus premium Google fonts — Roboto, Inter, Poppins, Montserrat, Playfair Display, Dancing Script, Great Vibes, Pacifico, Sacramento, Satisfy, Lobster, Bebas Neue, Anton, and Oswald. Premium fonts are embedded into the saved file so the text looks right on every device.' },
];

// Complete A-to-Z guide (long-form landing content, Edit PDF only).
const EDIT_GUIDE = (
          <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to editing PDFs online">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="max-w-4xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                  Complete Guide
                </div>
                <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                  PDF Edit: The Complete A-to-Z Guide
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  Everything you need to know about editing PDFs in your browser — Notepad-style paragraph editing, how the original text is hidden, what undo remembers, and why the saved file stays clean.
                </p>
              </div>

              <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-bold prose-headings:tracking-[-0.03em] prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">

                <h3>What Is an Online PDF Editor?</h3>
                <p>
                  An <strong>online PDF editor</strong> is a tool that lets you change a PDF — fix text, remove content, add new text and images, highlight, and draw — without installing software. You upload nothing: the file opens in your browser, you edit right on the page, and the tool saves a new PDF with your changes written onto the original pages.
                </p>
                <p>
                  This editor works like Notepad or Word: click any paragraph and the text cursor drops exactly where you pointed. Type, press Backspace, press Enter, select words and highlight them — the page behaves like a real document. A Word-style formatting bar adds 16 fonts, size, bold, italic, underline, alignment, color, bullet lists, titles, and clickable links. Images, highlight boxes, whiteout boxes, and a freehand pen cover everything else. Every change is undoable, every page is editable, and the saved file stays clean — no watermarks, no recompression of your original pages.
                </p>

                <h3>Why Use Our Free PDF Editor?</h3>
                <p>Here are five reasons people pick our tool:</p>
                <ul>
                  <li>
                    <strong>Notepad-grade text editing.</strong> Every paragraph becomes a real editable text block at the original position, size, and font class. The cursor lands under your pointer, Backspace deletes letters, Enter wraps lines, and everything below flows down automatically.
                  </li>
                  <li>
                    <strong>No ghost text, no duplicate lines.</strong> The original glyphs are erased from the page canvas with the page&apos;s own background color, so you always see exactly one copy of your text — the one you are editing.
                  </li>
                  <li>
                    <strong>Highlights that move with the text.</strong> Highlights are inline markers inside the paragraph, so they wrap across lines and travel with your edits instead of staying frozen on the page.
                  </li>
                  <li>
                    <strong>Full undo and redo.</strong> Every add, move, restyle, and delete is recorded. Ctrl+Z steps back, Ctrl+Shift+Z steps forward — dozens of steps deep.
                  </li>
                  <li>
                    <strong>100% browser-based.</strong> No software to install, no account, no upload. pdf-lib and pdf.js do all the work inside your browser.
                  </li>
                </ul>

                <h3>How the Editor Works: A Simple Explanation</h3>
                <p>
                  The editor uses two libraries together. <strong>pdf.js</strong> draws the current page onto the screen, maps every run of text to its exact position, and then the editor erases the original glyphs by painting their boxes with the page background color — only graphics, borders, and images remain on the canvas. Each paragraph is rebuilt as a transparent, editable text block sitting exactly where the original text was, so what you see is a real document you can type into. <strong>pdf-lib</strong> does the saving: it covers the original text areas with the same background rectangles and draws your edited paragraphs with real fonts, inline highlights, links, and your images and pen strokes on top.
                </p>
                <p>
                  Because the blocks you edit are stored separately until you save, nothing is permanent while you work. Undo twenty steps, delete a paragraph, bring it back — the original PDF is untouched the whole time. Only when you click Save PDF does the tool write your final edits into a new file.
                </p>

                <h3>Step-by-Step: Editing a PDF</h3>
                <p>Follow these four steps for a typical edit:</p>
                <ol>
                  <li>
                    <strong>Add your PDF.</strong> Click the drop zone, drag a file in, or paste from clipboard. The first page opens as a clean, editable document.
                  </li>
                  <li>
                    <strong>Edit text.</strong> Click any paragraph and type — the cursor starts exactly where you clicked. Select words to highlight them, tap the bullet button for lists, pick Title or Heading for headings, and paste a link to make text clickable.
                  </li>
                  <li>
                    <strong>Adjust and fix.</strong> Use the tools to place images, sketch with the pen, highlight graphics, or whiteout anything you want gone. Click anything you placed to drag it, resize it, restyle it, or delete it.
                  </li>
                  <li>
                    <strong>Save and download.</strong> Click Save PDF. The tool writes every edit onto the real pages and offers the finished file. Download it and open it in any viewer to confirm.
                  </li>
                </ol>

                <h3>Real-World Examples of PDF Editing</h3>
                <p>Here are three real jobs the editor handles:</p>
                <ul>
                  <li>
                    <strong>Fixing a wrong date on a form.</strong> A renter clicks the old date, types the correct one in the same spot, and saves. Thirty seconds, no design software.
                  </li>
                  <li>
                    <strong>Reviewing a contract.</strong> A consultant highlights the payment clause by selecting the words and tapping a marker color, circles the deadline with an ellipse, and types &quot;please confirm before signing&quot; in the margin. The marked-up file goes back to the client the same hour.
                  </li>
                  <li>
                    <strong>Branding a handout.</strong> A tutor drops the academy logo on the cover page of a worksheet, resizes it to fit the top corner, and saves. Every future handout starts from the branded copy.
                  </li>
                </ul>

                <h3>Who Uses a PDF Editor? Roles and Jobs</h3>
                <p>Many people need to mark or fix a PDF. Here are five common groups:</p>
                <ul>
                  <li>
                    <strong>Office workers.</strong> Filling missing fields, correcting dates, and stamping approval notes on invoices and forms.
                  </li>
                  <li>
                    <strong>Teachers and students.</strong> Marking up essays, highlighting key passages, and adding comments in the margin.
                  </li>
                  <li>
                    <strong>Freelancers and consultants.</strong> Updating contract numbers and marking changes before sending drafts back to clients.
                  </li>
                  <li>
                    <strong>Small businesses.</strong> Adding a logo to quotes and delivery notes, and whiting out last month&apos;s prices.
                  </li>
                  <li>
                    <strong>Anyone with a form.</strong> Typing into PDFs that were never designed to be filled in, then printing or sharing the result.
                  </li>
                </ul>

                <h3>Tips for Clean, Reliable Edits</h3>
                <ul>
                  <li>
                    <strong>Match the original look.</strong> Paragraphs keep their original size and font class automatically. If a heading needs to be bigger or bolder, tap the Title or Heading preset — one click restyles the whole block.
                  </li>
                  <li>
                    <strong>Zoom in for fine placement.</strong> Drag the zoom slider in the settings panel to 150–200% when placing small text or aligning a highlight with a line.
                  </li>
                  <li>
                    <strong>Use whiteout for graphics.</strong> A whiteout box covers images, stamps, and old signatures with solid background color. Text is removed by selecting it and pressing Backspace — cleaner and always aligned.
                  </li>
                  <li>
                    <strong>Undo is your safety net.</strong> Every step is recorded, so experiment freely — the original file is never modified until you save.
                  </li>
                </ul>

                <h3>Frequently Asked Questions About Editing PDFs</h3>
                <p>
                  People usually ask whether the tool can change text that is already in the file. Yes — click the paragraph and type; the original glyphs are erased and your text takes their place at the same size and position. They also ask about privacy: the PDF is processed entirely in your browser with pdf.js and pdf-lib, so it is never uploaded anywhere. And about quality: your original pages are never re-compressed, so the saved file looks exactly like the original plus your edits.
                </p>
              </article>
            </div>
          </div>
        </section>
);

const BRANDING: PdfEditEngineBranding = {
  toolTitle: 'PDF Edit',
  heroIcon: <Pencil className="h-5 w-5 sm:h-6 sm:w-6" />,
  heroTagline: 'A Notepad-grade PDF editor in your browser — click any paragraph and type, backspace, Enter, select and highlight like in Word. Bullet lists, titles, links, 16 fonts, images, full undo. 100% browser-based — your PDF never leaves your device.',
  dropzoneAriaLabel: 'Upload a PDF: click, drag and drop, or paste from clipboard',
  dropzoneButtonLabel: 'Select PDF files',
  actionLabel: 'Save PDF',
  navRailHref: '/pdf-edit/',
  resultFileSuffix: 'edited',
  resultReadyTitle: 'Your edited PDF is ready!',
  resetLabel: 'Edit another PDF',
  imageAccept: 'image/png,image/jpeg,image/webp,image/gif',
};

export default function PdfEditClient() {
  return (
    <PdfEditEngine
      branding={BRANDING}
      belowContent={(fileLoaded) => (fileLoaded ? null : (
        <>
          <ToolDemoImage
            src="/images/pdf-tools/pdf-edit.webp"
            alt="Free online PDF editor illustration showing Word-style text editing, highlight, and image placement working on a document page"
            ariaLabel="pdf-edit illustration"
            eager={false}
          />
          <FeatureList title='The Best Free PDF Editor' sub='Notepad-grade text editing, 16 fonts, images, highlight, whiteout, full undo. No signup, no watermark, no limits. 100% browser-based.' features={FEATURE_CARDS} band="light" />
          <HowItWorksSteps title='Edit a PDF in 3 Steps' steps={HOW_IT_WORKS.map((s) => ({ title: s.title.replace(/^\d+\.\s*/, ''), desc: s.desc }))} band="muted" />
          <UseCaseList title='Edit PDFs for Every Job' sub='Forms, contracts, brands, homework, and corrections — one editor covers them all.' useCases={USE_CASES.map((u) => ({ icon: u.icon, title: u.name, desc: u.desc }))} band="light" />
          {/* SECTION 7.4: DEEP GUIDE — sits ABOVE the Complete Guide */}
          <ToolDeepGuide content={PDF_DEEP_GUIDE['/pdf-edit/']} />

          {EDIT_GUIDE}
          <ToolFaq title='PDF Edit FAQ' faqs={FAQ_ITEMS} />
          <RelatedPdfTools currentHref="/pdf-edit/" />
        </>
      ))}
    />
  );
}
