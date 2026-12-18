'use client';

/**
 * Document Scanner — unified landing data (master structure: barcode-enhancer).
 *
 * Migrated 1:1 from the content that previously lived in
 * src/components/scan/DocumentScannerLandingPage.tsx:
 * HOW_IT_WORKS → steps, SCANNER_FEATURES → features, EXPORT_FORMATS → formats,
 * SecuritySection points → security (REAL tool content, kept verbatim),
 * USE_CASES → useCases, PROBLEMS → problems (REAL content, kept verbatim),
 * FREE_FEATURES → freeForever items, FAQS → faq, FinalCTASection → finalCta,
 * the SEO hero h2 → hero. The free-forever guarantee line comes from the
 * barcode family boilerplate adapted to the scanner's real engine (Canvas +
 * typed arrays — no bwip-js/ZXing claims).
 *
 * Sections omitted (no real tool content — never invented):
 * - demo data: the page's rich ScannerDemoImageHero (ImageObject microdata)
 *   passes through verbatim as the demoImage node from the client.
 * - types / controls / compare: the scanner has no mode cards, no exposed
 *   control grid copy, and no before/after concept.
 */

import type { ToolLandingData } from '@/components/shared/tool-landing/types';
import {
  Camera,
  ScanLine,
  Wand2,
  FileDown,
  Crop,
  FileText,
  RotateCw,
  Layers,
  Shield,
  FileImage,
  Printer,
  Lock,
  Cpu,
  Globe,
  GraduationCap,
  Factory,
  ShoppingCart,
  Zap,
} from '@/components/shared/sprite-icons';

export const documentScannerLanding: ToolLandingData = {
  // ─── SEO hero (1:1 from the old <h2> SEO hero block) ───
  heroTitle: 'Document Scanner',
  heroDescription:
    'Free online document scanner. Scan with your camera or upload photos and PDFs — auto edge detection, perspective correction, Magic Color enhancement, multi-page PDF. 100% browser-based, no sign-up.',

  // ─── How it works (from old HOW_IT_WORKS 1:1; no details in the old content) ───
  steps: {
    header: {
      badge: 'How It Works',
      title: 'Four Steps to a Perfect Scan',
      description:
        'From phone photo to print-ready PDF in under a minute. No account, no upload, no waiting.',
    },
    items: [
      {
        num: '01',
        title: 'Capture or Upload',
        description:
          'Use your device camera directly in the browser, or upload photos (JPG, PNG, HEIC) and PDF files. Multi-page PDFs are imported page by page automatically.',
        icon: Camera,
      },
      {
        num: '02',
        title: 'Auto Edge Detection',
        description:
          'The scanner finds the document boundary automatically — Sobel edge detection, Otsu thresholding, and convex hull corner extraction. Drag the corner handles if you want manual control.',
        icon: ScanLine,
      },
      {
        num: '03',
        title: 'Straighten & Enhance',
        description:
          'Perspective correction squares up the page. Then choose Magic Color for a clean white-paper look, Black & White for crisp text, or Grayscale — with shadow removal, brightness, contrast, and sharpen controls.',
        icon: Wand2,
      },
      {
        num: '04',
        title: 'Build & Download PDF',
        description:
          'Add pages, reorder or delete them, apply your enhancement settings to every page at once, and download a multi-page PDF in Fit-to-image, A4, or US Letter size.',
        icon: FileDown,
      },
    ],
  },

  // ─── Feature spotlights (from old SCANNER_FEATURES 1:1; no details/badges) ───
  features: {
    header: {
      badge: 'Features',
      title: 'Everything a Document Scanner Should Do',
      description:
        'A complete scan pipeline — capture, detect, straighten, enhance, assemble — running entirely in your browser.',
    },
    items: [
      {
        icon: ScanLine,
        title: 'Automatic Edge Detection',
        description:
          'Sobel + Otsu + convex-hull corner extraction finds the document boundary in your photo automatically.',
      },
      {
        icon: Crop,
        title: 'Draggable Corner Control',
        description:
          'Auto-detection not perfect on a cluttered desk? Drag the four corner handles to the exact page edges and re-process instantly.',
      },
      {
        icon: Wand2,
        title: 'Magic Color Enhancement',
        description:
          'CLAHE local tone mapping turns dull phone photos into bright, white-paper scans — the classic "scanned document" look.',
      },
      {
        icon: FileText,
        title: 'Black & White Mode',
        description:
          'Sauvola adaptive binarization makes text razor-sharp for printing and archiving, even under uneven lighting.',
      },
      {
        icon: RotateCw,
        title: 'Rotate & Straighten',
        description:
          'Scanned sideways? Rotate 90° either way — the full pipeline re-runs so the page comes out perfectly straight.',
      },
      {
        icon: Layers,
        title: 'Multi-Page Documents',
        description:
          'Add unlimited pages, reorder them, delete mistakes, and apply your enhancement settings to every page at once.',
      },
      {
        icon: FileDown,
        title: 'A4 / Letter / Fit-to-Image',
        description:
          'Export print-standard page sizes with automatic portrait/landscape matching, or keep the native scan dimensions.',
      },
      {
        icon: Shield,
        title: '100% Private by Design',
        description:
          'Every pixel is processed on your device. Zero uploads, zero server processing, zero tracking — verifiable in DevTools.',
      },
    ],
  },

  // ─── Download formats (from old EXPORT_FORMATS 1:1; labels are the real
  //     output tags named in each old description) ───
  formats: {
    header: {
      badge: 'Export',
      title: 'Download Exactly What You Need',
      description: 'One multi-page PDF or individual page images — your choice.',
    },
    items: [
      {
        icon: FileDown,
        name: 'Multi-Page PDF',
        label: 'PDF',
        description:
          'All scanned pages assembled into one PDF. Choose Fit-to-image, A4, or US Letter with automatic orientation matching.',
      },
      {
        icon: FileImage,
        name: 'Per-Page JPEG',
        label: 'JPEG',
        description:
          'Download any page as a high-quality JPEG image for use in other apps.',
      },
      {
        icon: Printer,
        name: 'Print-Ready Output',
        label: 'A4 / Letter',
        description:
          'A4 and Letter modes add proper margins and center your scan on a standard sheet for direct printing.',
      },
    ],
  },

  // ─── Security (REAL content from the old SecuritySection, kept verbatim) ───
  security: {
    header: {
      badge: 'Privacy & Security',
      title: 'Your Documents Never Leave Your Device',
      description:
        'Unlike cloud scanners that upload your documents to remote servers, this scanner processes everything locally.',
    },
    items: [
      {
        icon: Lock,
        title: 'Zero Data Uploads',
        description:
          'Scans never leave your device. There is no server to upload to — the scanner has no upload endpoint at all.',
      },
      {
        icon: Cpu,
        title: 'On-Device Processing',
        description:
          'Edge detection, perspective correction, and enhancement all run on your device CPU via Canvas and typed arrays.',
      },
      {
        icon: Globe,
        title: 'Works Offline',
        description:
          'Once loaded, the scanner works without an internet connection. Perfect for sensitive documents anywhere.',
      },
      {
        icon: Shield,
        title: 'No Tracking',
        description:
          'No cookies, no analytics on scan content, no third-party requests during processing. Your documents stay yours.',
      },
    ],
  },

  // ─── Use cases (from old USE_CASES 1:1; no tags in the old content) ───
  useCases: {
    header: {
      badge: 'Use Cases',
      title: 'One Scanner, Every Document',
      description:
        'From expense receipts to business contracts — if you can photograph it, you can scan it.',
    },
    items: [
      {
        icon: FileText,
        title: 'Receipts & Invoices',
        description:
          'Scan expense receipts with Black & White mode for crisp, archival-quality records.',
      },
      {
        icon: GraduationCap,
        title: 'Notes & Assignments',
        description:
          'Digitize handwritten notes, lecture handouts, and homework — straightened and cleaned up.',
      },
      {
        icon: Factory,
        title: 'Business Documents',
        description:
          'Contracts, forms, and ID documents — scan, enhance, and file as multi-page PDFs.',
      },
      {
        icon: ShoppingCart,
        title: 'Books & Articles',
        description:
          'Scan book pages and magazine articles with Magic Color for a clean reading copy.',
      },
    ],
  },

  // ─── Problems solved (REAL content from the old PROBLEMS, kept verbatim) ───
  problems: {
    header: {
      badge: 'Problems Solved',
      title: 'From Messy Photo to Clean Scan',
      description:
        'Every common phone-photo problem, fixed automatically — with manual controls for full control.',
    },
    items: [
      {
        problem: 'Phone photos look dull and gray',
        solution: 'Magic Color tone mapping produces the bright, white-paper look of a real scanner.',
      },
      {
        problem: 'Document is at an angle in the photo',
        solution: 'Automatic perspective correction squares the page using detected corners.',
      },
      {
        problem: 'Edges detected wrong on a messy desk',
        solution: 'Drag the corner handles manually and the page re-processes instantly.',
      },
      {
        problem: 'Text is washed out by uneven lighting',
        solution: 'Sauvola adaptive binarization computes a local threshold for every region.',
      },
      {
        problem: 'Shadows across the page',
        solution: 'Illumination-ratio shadow removal evens out lighting while preserving text detail.',
      },
      {
        problem: 'Scanned the page sideways',
        solution: 'Rotate 90° in either direction — the pipeline re-runs and re-straightens.',
      },
    ],
  },

  // ─── Free forever (REAL FREE_FEATURES items; guarantee from family boilerplate) ───
  freeForever: {
    badge: '100% Free',
    title: 'Every Feature, Completely Free',
    description:
      'No freemium tiers, no locked features, no watermarks. Everything works for everyone, forever.',
    items: [
      'No sign-up or account required',
      'No watermarks on any page',
      'Unlimited scans and pages',
      'No page count limits',
      'Works on desktop and mobile',
      'Camera and file upload',
      'Multi-page PDF export',
      'A4 and Letter page sizes',
      'Runs fully offline after load',
    ],
    guaranteeTitle: 'Free Forever Guarantee',
    guaranteeText:
      'This tool will never charge you. Edge detection, enhancement, and PDF assembly run inside your browser on your own device, so there are no server costs to pass on to you. Every feature you see today will remain free tomorrow, next month, and forever.',
    guaranteeBadges: ['No Credit Card', 'No Sign-Up', 'No Watermarks', 'No Limits', 'No Expiry'],
  },

  // ─── FAQ (from old FAQS verbatim — every question kept; mirrors the JSON-LD) ───
  faq: {
    header: {
      badge: 'FAQ',
      title: 'Frequently Asked Questions',
      description: 'Everything you need to know about this free document scanner.',
    },
    items: [
      {
        q: 'How do I scan a document to PDF online?',
        a: 'Upload a photo of your document or use your device camera directly in the browser. The scanner automatically detects the document edges, corrects the perspective, and enhances the page with Magic Color tone mapping. Add as many pages as you need and download a multi-page PDF. The entire process runs in your browser — nothing is uploaded to any server.',
      },
      {
        q: 'Is this document scanner really free and private?',
        a: 'Yes. The scanner is 100% free with no sign-up, no watermark, and no usage limits. Every scan is processed entirely in your browser using your device\u2019s own CPU — your documents never leave your device. You can verify this yourself: open your browser DevTools network tab while scanning and you will see zero outbound image requests.',
      },
      {
        q: 'How does automatic edge detection work?',
        a: 'The scanner converts your photo to grayscale, applies a Gaussian blur, runs Sobel edge detection, finds the strongest connected contour using Otsu thresholding, and extracts the four document corners via a convex hull. If automatic detection does not find the right edges on a cluttered background, simply drag the four corner handles to the correct positions and the page is re-processed instantly.',
      },
      {
        q: 'My document was scanned sideways. Can I rotate it?',
        a: 'Yes. Use the Rotate buttons to turn the capture 90 degrees clockwise or counter-clockwise. Rotation re-runs the full pipeline (edge detection, perspective correction, and enhancement) on the rotated image, so the final page comes out perfectly straight.',
      },
      {
        q: 'What is Magic Color enhancement?',
        a: 'Magic Color is a local tone-mapping enhancement built on CLAHE (Contrast Limited Adaptive Histogram Equalization). It splits the image into brightness and color channels, equalizes contrast locally across tiles, and boosts saturation — producing the bright, clean, white-paper look of a professional scan from a phone photo.',
      },
      {
        q: 'When should I use Black & White mode?',
        a: 'Black & White mode uses Sauvola adaptive binarization — the gold standard for document text. It computes a local threshold for every pixel region, making it ideal for receipts, printed text, and documents photographed in uneven lighting. Global thresholding fails on uneven light; Sauvola handles it.',
      },
      {
        q: 'Can I upload a multi-page PDF and enhance it?',
        a: 'Yes. Upload a PDF and every page is rendered in your browser, enhanced, and added to your document automatically. PDF pages are already rectangular, so edge detection is skipped and enhancement is applied directly. Choose Magic Color for color pages or Black & White for text pages.',
      },
      {
        q: 'What page sizes can I export?',
        a: 'Three options: Fit to Image keeps the native pixel size of the scan; A4 (210 × 297 mm) and US Letter (8.5 × 11 in) scale your page onto a print-standard sheet with margins and automatic portrait/landscape orientation matching. All options produce a valid multi-page PDF.',
      },
      {
        q: 'How many pages can I scan into one PDF?',
        a: 'There is no hard limit on page count. Each page is processed individually and stored in your browser. For most documents, 1\u201350 pages is typical and processes in seconds. Reorder pages with the move buttons, delete unwanted pages, and apply your enhancement settings to all pages at once with the Apply to All button.',
      },
      {
        q: 'Does the scanner work offline?',
        a: 'Yes. Once the page has loaded, the scanner works fully offline. All processing — edge detection, perspective correction, enhancement, and PDF assembly — runs on your device. No internet connection is required during scanning.',
      },
    ],
  },

  // ─── Final CTA (1:1 from the old FinalCTASection — no interactive elements,
  //     so it is fully expressible in LandingFinalCta data) ───
  finalCta: {
    badge: 'Scan Now',
    title: 'Ready to Scan Your First Document?',
    description:
      'Capture with your camera or upload a photo — get a clean, straight, enhanced multi-page PDF in seconds. A4 and Letter page sizes, unlimited pages, auto edge detection. All free, forever. No sign-up required.',
    badges: [
      { icon: Lock, text: 'Zero Data Uploads' },
      { icon: Globe, text: 'Works Offline' },
      { icon: Zap, text: 'No Sign-Up Needed' },
      { icon: FileText, text: 'Multi-Page PDF' },
      { icon: Layers, text: 'Unlimited Pages' },
      { icon: ScanLine, text: 'Auto Edge Detection' },
      { icon: Shield, text: '100% Browser-Based' },
    ],
    tagline:
      'QREndless · 100% Browser-Based Scanning · No Server Processing · Your Documents Never Leave Your Device',
  },
};
