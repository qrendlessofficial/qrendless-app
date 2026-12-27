'use client';

/**
 * QRToolLanding — THE unified landing block for all 7 QR tool routes.
 * ─────────────────────────────────────────────────────────────────────────────
 * Gives QR tool pages the SAME below-tool landing architecture as every other
 * tool family (user guide steps + more-tools grid + unified FAQ), rendered
 * below the AppPageShell workspace.
 *
 * Behaviour:
 *  - SSR renders content for the URL's own tool (initialMode) so crawlers see
 *    unique per-URL content.
 *  - After mount it follows the mode store, so instant SPA navigation between
 *    QR tools always shows the correct guide for the CURRENT URL (no staleness).
 *  - For choose-type apps (generator / customize / bulk) the block starts
 *    hidden (hiddenInitially) and the app's existing visibility effect toggles
 *    it on when the user is inside the tool (enter-data / download). The
 *    choose-type mega landing inside the shell stays the page's landing there.
 *
 * Zero-harm: pure additive UI below the shell. No engine, no URL, no metadata,
 * no JSON-LD, no existing links touched. Links point only to the 7 existing
 * QR tool routes.
 */

import { useSyncExternalStore } from 'react';
import { useModeStore, type AppMode } from '@/lib/mode-store';
import {
  Clock,
  FileSearch,
  Layers,
  Palette,
  QrCode,
  ScanLine,
  Wand2,
} from '@/components/shared/sprite-icons';
import {
  HowItWorksSteps,
  RelatedToolGrid,
  ToolFaq,
  type FaqItem,
  type GuideStep,
} from '@/components/shared/ToolLanding';

type QrLandingContent = {
  /** Display name of the tool. */
  name: string;
  guideTitle: string;
  steps: GuideStep[];
  faqs: FaqItem[];
};

/* ─────────────── 7 QR tools — hrefs are the existing live routes ───────────── */

const QR_FAMILY_TOOLS = [
  { mode: 'single' as AppMode, href: '/qr-generator/', label: 'QR Generator', icon: QrCode, subtitle: 'URL, WiFi, vCard & 1,420+ types' },
  { mode: 'bulk' as AppMode, href: '/bulk-qr/', label: 'Bulk QR Generator', icon: Layers, subtitle: 'Generate many QR codes at once' },
  { mode: 'customize' as AppMode, href: '/qr-customize/', label: 'QR Customizer', icon: Palette, subtitle: 'Colors, logos and frames' },
  { mode: 'scanner' as AppMode, href: '/qr-scanner/', label: 'QR Scanner', icon: ScanLine, subtitle: 'Scan with your camera' },
  { mode: 'converter' as AppMode, href: '/qr-enhancer/', label: 'QR Enhancer', icon: Wand2, subtitle: 'Fix blurry QR screenshots' },
  { mode: 'decoder' as AppMode, href: '/qr-decoder/', label: 'QR Decoder', icon: FileSearch, subtitle: 'Read a QR from an image' },
  { mode: 'expiry' as AppMode, href: '/qr-expiry-checker/', label: 'QR Expiry Checker', icon: Clock, subtitle: 'Check where a QR leads' },
];

const QR_LANDING_TUPLES: [AppMode, QrLandingContent][] = [
  ['single', {
    name: 'QR Code Generator',
    guideTitle: 'Create a QR Code in 3 Steps',
    steps: [
      { title: 'Pick a QR type', desc: 'Choose URL, WiFi, vCard, UPI, email, SMS, geo, or any of the 1,420+ supported types from the category grid.' },
      { title: 'Enter your data', desc: 'Fill in the fields for the type you picked — the QR preview updates live as you type.' },
      { title: 'Download your code', desc: 'Export as PNG, SVG, PDF, JPEG, EPS, TXT, or Base64. No signup, no watermark, no expiry.' },
    ],
    faqs: [
      { q: 'Is the QR code generator free?', a: 'Yes. Every QR type, every export format, unlimited codes — free forever. No signup, no watermark, no hidden limits.' },
      { q: 'Do the QR codes expire?', a: 'No. Codes are static QR codes — the data is encoded directly inside the code, so they work forever with no server and no subscription.' },
      { q: 'Where is my data processed?', a: 'Entirely inside your browser. Nothing you type is uploaded to a server, so WiFi passwords, contact details, and payment links stay private.' },
      { q: 'Which export formats can I use?', a: 'PNG and JPEG for images, SVG and EPS for print-perfect vectors, PDF for documents, plus TXT and Base64 for developers — seven formats in total.' },
      { q: 'Can I print the QR code?', a: 'Yes. Download the SVG or EPS version for razor-sharp printing at any size, or the PDF version for documents and packaging.' },
    ],
  }],
  ['bulk', {
    name: 'Bulk QR Generator',
    guideTitle: 'Generate Many QR Codes in 3 Steps',
    steps: [
      { title: 'Choose a QR type', desc: 'Pick the type every code in your batch will use — URL, WiFi, vCard, plain text, and more.' },
      { title: 'Enter or paste your data', desc: 'Type entries one by one or paste a list. Each entry becomes its own QR code with a live preview.' },
      { title: 'Download the batch', desc: 'Export every code as individual files or a single ZIP archive — PNG, SVG, PDF, and more.' },
    ],
    faqs: [
      { q: 'How many QR codes can I generate at once?', a: 'As many as your device can handle. The batch runs entirely in your browser — there is no server queue and no per-code fee.' },
      { q: 'Is bulk generation free?', a: 'Yes. Unlimited batches, unlimited codes, all export formats, no signup and no watermark.' },
      { q: 'Can I download all codes at once?', a: 'Yes. Grab the whole batch as a ZIP archive, or download individual codes from the preview panel.' },
      { q: 'Are the codes stored on a server?', a: 'No. Everything is generated locally in your browser. Your data never leaves your device.' },
    ],
  }],
  ['customize', {
    name: 'QR Code Customizer',
    guideTitle: 'Design a Custom QR Code in 3 Steps',
    steps: [
      { title: 'Pick a QR type', desc: 'Choose the type of code you want to style — URL, WiFi, vCard, UPI, and 1,420+ more.' },
      { title: 'Style your code', desc: 'Set colors, add your logo, pick a frame and label. The live preview shows your design instantly.' },
      { title: 'Download the design', desc: 'Export your branded QR as PNG, SVG, PDF, JPEG, EPS, or Base64 — scan-ready and watermark-free.' },
    ],
    faqs: [
      { q: 'Will a styled QR code still scan?', a: 'Yes. The customizer keeps error correction high by default, so codes with logos, colors, and frames stay fully scannable. Always test-scan before printing.' },
      { q: 'Can I add my company logo?', a: 'Yes. Upload your logo and place it in the center of the code. It is embedded locally in your browser — nothing is uploaded to a server.' },
      { q: 'Is the customizer free?', a: 'Yes. Every style option and every export format is free, with no signup and no watermark.' },
      { q: 'What file formats can I export?', a: 'PNG, JPEG, SVG, EPS, PDF, TXT, and Base64 — the same seven formats as the standard generator.' },
    ],
  }],
  ['scanner', {
    name: 'QR Scanner',
    guideTitle: 'Scan a QR Code in 3 Steps',
    steps: [
      { title: 'Allow camera access', desc: 'Tap the scan button and allow camera permission when your browser asks — video stays on your device.' },
      { title: 'Point at the QR code', desc: 'Hold the code steady inside the frame. The scanner detects and decodes it automatically, no shutter needed.' },
      { title: 'Use the result', desc: 'Copy the decoded text or open links directly. Scan history stays on your device only.' },
    ],
    faqs: [
      { q: 'Is the camera feed uploaded anywhere?', a: 'No. Frames are decoded locally in your browser using JavaScript. No video or image ever leaves your device.' },
      { q: 'Does it work without an app?', a: 'Yes. The scanner runs in any modern browser on phone, tablet, and desktop — nothing to install.' },
      { q: 'Can it scan barcodes too?', a: 'This tool scans QR codes. For 1D barcodes use the dedicated Barcode Scanner — it handles EAN, UPC, Code 128, and more.' },
      { q: 'Why is my QR code not scanning?', a: 'Make sure the code is well lit, fills the frame, and is in focus. For blurry screenshots, try the QR Enhancer first, or decode the image file with the QR Decoder.' },
    ],
  }],
  ['converter', {
    name: 'QR Enhancer',
    guideTitle: 'Enhance a QR Image in 3 Steps',
    steps: [
      { title: 'Upload the QR image', desc: 'Drop in a blurry screenshot, photo, or low-quality QR image — JPG, PNG, WebP, and more.' },
      { title: 'Enhance the image', desc: 'The enhancer sharpens edges, boosts contrast, and cleans noise so the QR pattern becomes machine-readable again.' },
      { title: 'Download or scan', desc: 'Save the enhanced image, scan it right away in the browser, or decode its contents instantly.' },
    ],
    faqs: [
      { q: 'When do I need a QR enhancer?', a: 'When a QR image is too blurry, small, dark, or compressed to scan — screenshots from chats, photos of screens, or heavily compressed images.' },
      { q: 'Does it recover the QR content too?', a: 'Yes. After enhancing, you can decode the code right in the browser and read or copy the data behind it.' },
      { q: 'Is my image uploaded to a server?', a: 'No. Enhancement runs entirely in your browser with canvas processing. Your image never leaves your device.' },
      { q: 'Is it free?', a: 'Yes. Unlimited enhancements, no signup, no watermark.' },
    ],
  }],
  ['decoder', {
    name: 'QR Decoder',
    guideTitle: 'Decode a QR Image in 3 Steps',
    steps: [
      { title: 'Upload the QR image', desc: 'Drop in a screenshot or photo containing the QR code — JPG, PNG, WebP, GIF, and BMP all work.' },
      { title: 'Decode the code', desc: 'The decoder reads the QR pattern locally in your browser and extracts the raw encoded data.' },
      { title: 'Read or copy the data', desc: 'See the decoded content, copy it to your clipboard, or open links safely.' },
    ],
    faqs: [
      { q: 'What is the difference between the scanner and the decoder?', a: 'The Scanner uses your camera live; the Decoder reads QR codes from image files you already have — screenshots, downloads, photos.' },
      { q: 'Is my image uploaded anywhere?', a: 'No. Decoding happens locally in your browser. The image is never uploaded, stored, or sent anywhere.' },
      { q: 'Which image formats are supported?', a: 'JPG, PNG, WebP, GIF, and BMP — any image your browser can display.' },
      { q: 'Can it read damaged or blurry QR codes?', a: 'Often yes. If the code fails to decode, run it through the QR Enhancer first to sharpen the image, then decode again.' },
    ],
  }],
  ['expiry', {
    name: 'QR Expiry Checker',
    guideTitle: 'Check a QR Destination in 3 Steps',
    steps: [
      { title: 'Provide the QR or link', desc: 'Upload a QR image or paste the URL it points to — the checker extracts the destination automatically.' },
      { title: 'Run the check', desc: 'The tool inspects the destination link and reports whether it resolves, redirects, or is dead.' },
      { title: 'Review the result', desc: 'See the destination status at a glance and decide whether the code is still safe to print or share.' },
    ],
    faqs: [
      { q: 'What does the expiry checker actually check?', a: 'It reads the QR code, extracts the destination URL, and checks whether that link still resolves — so you never print codes that lead to dead pages.' },
      { q: 'Why should I check QR codes before printing?', a: 'A printed code with a dead link wastes the entire print run. Checking takes seconds and protects flyers, packaging, menus, and business cards.' },
      { q: 'Does it work on any QR code?', a: 'Any static QR code that encodes a URL. The code itself never expires — the destination link is what can go dead.' },
      { q: 'Is the check private?', a: 'Yes. The QR decoding happens in your browser; only the destination link is resolved to check its status.' },
    ],
  }],
] as const;

const QR_LANDING = new Map<AppMode, QrLandingContent>(QR_LANDING_TUPLES);

const subscribeNoop = () => () => {};
const getMountedTrue = () => true;
const getMountedFalse = () => false;

export default function QRToolLanding({
  initialMode,
  hiddenInitially = false,
}: {
  /** The URL's own tool — used for the server render so crawlers see per-URL content. */
  initialMode: AppMode;
  /** Start hidden (choose-type apps boot on the category grid; their visibility
      effect shows the block once the user is inside the tool). */
  hiddenInitially?: boolean;
}) {
  // Follow the mode store after mount (instant SPA nav between QR tools must
  // never show a stale guide). First client render mirrors the server render
  // (initialMode) to avoid hydration mismatches.
  const isMounted = useSyncExternalStore(subscribeNoop, getMountedTrue, getMountedFalse);
  const storeMode = useModeStore((s) => s.mode);
  const mode = isMounted ? storeMode : initialMode;

  const content = QR_LANDING.get(mode);
  const selfTool = QR_FAMILY_TOOLS.find((t) => t.mode === mode);

  if (!isMounted && hiddenInitially) {
    // Server render for choose-type apps: present for crawlers, hidden until
    // the app's visibility effect reveals it inside the tool.
    return (
      <div id="qr-tool-landing" style={{ display: 'none' }}>
        <LandingInner content={content} selfTool={selfTool} />
      </div>
    );
  }

  return (
    <div id="qr-tool-landing">
      <LandingInner content={content} selfTool={selfTool} />
    </div>
  );
}

function LandingInner({
  content,
  selfTool,
}: {
  content?: QrLandingContent;
  selfTool?: (typeof QR_FAMILY_TOOLS)[number];
}) {
  if (!content || !selfTool) return null;
  return (
    <>
      <HowItWorksSteps title={content.guideTitle} steps={content.steps} band="muted" />
      <RelatedToolGrid
        title="More Free QR Tools"
        tools={QR_FAMILY_TOOLS.map((t) => ({
          href: t.href,
          label: t.label,
          icon: t.icon,
          subtitle: t.subtitle,
        }))}
        currentHref={selfTool.href}
        family="QR tools"
      />
      <ToolFaq title="Frequently Asked Questions" faqs={content.faqs} band="light" />
    </>
  );
}

// Re-export for convenience of consumers that also need the icon type map.
export { QR_FAMILY_TOOLS };
