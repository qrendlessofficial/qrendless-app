'use client';

/**
 * Add Image to PDF — client page shell.
 * ─────────────────────────────────────────────────────────────────────────────
 * The interactive editing experience is the shared PdfEditEngine — same to
 * same with Edit PDF: images are placed with the one-click picker, clipboard
 * paste, or drag-onto-page, then selected, moved, resized and rotated exactly
 * like Edit PDF's image objects, with full undo and the same pdf-lib save
 * pipeline embedding them into the original pages. This file keeps the tool's
 * own branding, landing page and marketing content.
 */

import PdfEditEngine, { type PdfEditEngineBranding } from '@/components/shared/pdf-edit-engine';
import { FeatureList, HowItWorksSteps, ToolFaq, UseCaseList } from '@/components/shared/ToolLanding';
import { ToolDeepGuide } from '@/components/shared/ToolDeepGuide';
import { PDF_DEEP_GUIDE } from '@/lib/pdf-deep-guide-content';
import RelatedPdfTools from '@/components/shared/RelatedPdfTools';
import {
  ImagePlus, Upload, Layers, Shield, MousePointerClick, FileDown,
  FileText, CheckCircle2, Type, Move, Globe, ArrowRight,
} from '@/components/shared/sprite-icons';

// ─── Marketing data ──────────────────────────────────────────────────────────

const FEATURE_CARDS = [
  { icon: ImagePlus, title: 'Click to Place', desc: 'Upload your logo, photo, or stamp, then click anywhere on the page preview. What you see in the preview is exactly what lands in the PDF.', color: 'from-primary-gradient-from to-primary-gradient-to' },
  { icon: Layers, title: 'Any Image Format', desc: 'PNG, JPG, WebP, GIF, BMP, and SVG all work. Transparent PNG logos keep their transparency in the final PDF.', color: 'from-amber-600 to-amber-500' },
  { icon: Shield, title: '100% Private', desc: 'Your PDF and images never leave your device. pdf.js renders the preview and pdf-lib writes the images, all inside your browser. No uploads, no tracking.', color: 'from-primary to-primary' },
  { icon: MousePointerClick, title: 'One Page or Every Page', desc: 'Place an image on the page you are viewing, or stamp it on every page at the same spot — perfect for letterheads, seals, and repeated logos.', color: 'from-teal-600 to-teal-500' },
];

const HOW_IT_WORKS = [
  { icon: Upload, title: '1. Upload PDF + Images', desc: 'Pick your PDF, then add one or more images — logos, photos, signatures, stamps. Everything stays on your device.' },
  { icon: MousePointerClick, title: '2. Click to Place Them', desc: 'Choose an image, set the size, opacity, and rotation, then click on the page. Flip pages to place images anywhere else.' },
  { icon: FileDown, title: '3. Apply and Download', desc: 'Click "Add Images & Download". pdf-lib embeds every picture into the pages for good. Then download the finished PDF.' },
];

const USE_CASES = [
  { icon: FileText, name: 'Letterheads & Logos', desc: 'Stamp your company logo in the corner of one page or every page — contracts, quotes, and reports stay on brand.' },
  { icon: CheckCircle2, name: 'Stamps & Seals', desc: 'Place an APPROVED stamp, a round seal, or a received-date mark exactly where it belongs on the page.' },
  { icon: Type, name: 'Signatures & Initials', desc: 'Add a scanned signature image or initials to the signing spot — no printer, no scanner round-trip.' },
  { icon: Move, name: 'Photos & Evidence', desc: 'Attach site photos, product shots, or evidence images to reports at the exact spot that references them.' },
  { icon: Globe, name: 'Forms & Certificates', desc: 'Drop badges, portraits, and award graphics onto certificates and forms, sized and rotated just right.' },
  { icon: Layers, name: 'Watermark Images', desc: 'Place a faint logo or artwork over a page at low opacity when a text watermark is not enough.' },
];

const FAQ_ITEMS = [
  { q: 'Is the add image to PDF tool free and private?', a: 'Yes, it is 100% free with no signup and no watermark. Your PDF and images never leave your device — pdf.js and pdf-lib do all the work inside your browser. No upload, no server, no copies.' },
  { q: 'Which image formats can I add?', a: 'PNG, JPG, WebP, GIF, BMP, and SVG. Every image is converted to PNG inside your browser first, so transparent PNG logos keep their transparency. SVG files are drawn at their natural size so they stay crisp.' },
  { q: 'How do I place an image on the page?', a: 'Pick the image in the side panel, set the size, opacity, and rotation, then click on the page preview. The click point becomes the top-left corner of the image. Add as many placements as you like, on as many pages as you like.' },
  { q: 'Can I put the same image on every page?', a: 'Yes. Switch "Place on" to "Every page" before you click. The image is stamped on all pages at the same relative position — ideal for letterheads, seals, and repeated logos. Switch back to "This page only" for one-off placements.' },
  { q: 'How is this different from the watermark tool?', a: 'The watermark tool stamps one text or logo across every page in preset positions. This tool places images anywhere you click, on any page, with per-placement size, opacity, and rotation. Use the watermark tool for uniform DRAFT stamps; use this tool for logos, photos, signatures, and mixed placements.' },
  { q: 'Can I undo a placement before saving?', a: 'Yes. Nothing is written into the PDF until you click "Add Images & Download". "Undo" removes the last placement on the current page, "Clear page" removes all of them, and the X next to each entry in the list removes that one.' },
  { q: 'Can I add images to a password-protected PDF?', a: 'No. The tool cannot open password-protected PDFs. Remove the password in your PDF reader first, save an unprotected copy, and then add your images here.' },
];

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

const BRANDING: PdfEditEngineBranding = {
  toolTitle: 'Add Image to PDF',
  heroIcon: <ImagePlus className="h-5 w-5 sm:h-6 sm:w-6" />,
  heroTagline: 'Place logos, photos, stamps, and signatures on any PDF page — images appear instantly, then drag, resize, and rotate them like in PowerPoint. 100% browser-based; nothing is uploaded.',
  dropzoneAriaLabel: 'Upload a PDF to add images to: click, drag and drop, or paste from clipboard',
  dropzoneButtonLabel: 'Select PDF',
  actionLabel: 'Add Images & Download',
  navRailHref: '/pdf-add-image/',
  resultFileSuffix: 'with-images',
  resultReadyTitle: 'Your PDF with images is ready!',
  resultSummary: (s) => `${s.edits} image${s.edits === 1 ? '' : 's'} placed · ${formatBytes(s.originalSize)} → ${formatBytes(s.resultSize)}`,
  resetLabel: 'Start over',
  // Wider accept list than Edit PDF — SVG and BMP stay supported (the engine
  // re-encodes every image through canvas, so transparency and odd formats work).
  imageAccept: 'image/png,image/jpeg,image/webp,image/gif,image/bmp,image/svg+xml,.png,.jpg,.jpeg,.webp,.gif,.bmp,.svg',
};

export default function PdfAddImageClient() {
  return (
    <PdfEditEngine
      branding={BRANDING}
      belowContent={(fileLoaded) => (
        <>
          {fileLoaded ? null : (
            <>
              <FeatureList title="The Best Free Add Image to PDF Tool" features={FEATURE_CARDS} band="light" />
              <HowItWorksSteps title="Three Steps to a PDF with Images" steps={HOW_IT_WORKS.map((s) => ({ title: s.title.replace(/^\d+\.\s*/, ''), desc: s.desc }))} band="muted" />
              <UseCaseList title="Who Adds Images to PDFs?" useCases={USE_CASES.map((u) => ({ icon: u.icon, title: u.name, desc: u.desc }))} band="light" />
            </>
          )}
          {/* SECTION: DEEP GUIDE — six-part capability block, sits ABOVE the FAQ (guide/FAQ/More-Tools untouched) */}
          <ToolDeepGuide content={PDF_DEEP_GUIDE['/pdf-add-image/']} />

          <ToolFaq title="Frequently Asked Questions" faqs={FAQ_ITEMS} band="light" />
          <section className="relative scroll-clip bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
            <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12 text-center">
              <h2 className="text-lg sm:text-2xl font-bold text-white mb-2">Ready to Add Images to Your PDF?</h2>
              <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
                Free, no signup, no watermark. Logos, photos, stamps, and signatures — placed exactly where you click.
              </p>
              <a href="#tool" className="inline-flex items-center gap-1.5 px-5 py-2.5 min-h-[44px] sm:min-h-0 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline">
                <ImagePlus className="h-4 w-4" /> Start Now
                <ArrowRight className="h-3.5 w-3.5 ml-1" />
              </a>
              <div className="mt-4 text-[10px] sm:text-[11px] text-white/50">
                More free PDF tools —{' '}
                <a href="/pdf-add-text/" className="text-white/80 underline underline-offset-2 hover:text-white">Add Text to PDF</a>{' · '}
                <a href="/pdf-sign/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Sign</a>{' · '}
                <a href="/pdf-watermark/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Watermark</a>{' · '}
                <a href="/pdf-annotate/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Annotate</a>{' · '}
                <a href="/pdf-image-extract/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Image Extract</a>
              </div>
            </div>
          </section>
          {fileLoaded ? null : <RelatedPdfTools currentHref="/pdf-add-image/" />}
        </>
      )}
    />
  );
}
