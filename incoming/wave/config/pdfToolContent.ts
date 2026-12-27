/**
 * RICH LANDING-PAGE CONTENT METADATA FOR ALL 49 REAL QRENDLESS PDF TOOLS
 * ---------------------------------------------------------------------------
 * Merges the 4 codebase-verified category modules (Organize 10, Convert 11,
 * Edit & Sign 15, Security/View/Create 13 = 49 total tools) so every tool
 * page renders a unique 3-step guide, 6-section Deep Guide, Complete A-to-Z
 * Guide, capabilities, technical specs, use cases, FAQs, and real blog links.
 */

import type { PdfToolDefinition } from './pdfToolsRegistry';
import type { PdfToolFaq, PdfToolRichContent } from './pdfContent/types';
import { ORGANIZE_PDF_CONTENT } from './pdfContent/organizeContent';
import { CONVERT_PDF_CONTENT } from './pdfContent/convertContent';
import { EDIT_PDF_CONTENT } from './pdfContent/editContent';
import { SECURITY_VIEW_CREATE_CONTENT } from './pdfContent/securityViewCreateContent';

export type {
  PdfToolStep,
  PdfDeepGuideSection,
  PdfAtoZItem,
  PdfToolFeature,
  PdfToolFaq,
  PdfToolSpec,
  PdfGuideRef,
  PdfToolRichContent,
} from './pdfContent/types';

export const ALL_PDF_TOOL_CONTENT: Record<string, PdfToolRichContent> = {
  ...ORGANIZE_PDF_CONTENT,
  ...CONVERT_PDF_CONTENT,
  ...EDIT_PDF_CONTENT,
  ...SECURITY_VIEW_CREATE_CONTENT,
};

function buildFallbackContent(tool: PdfToolDefinition): PdfToolRichContent {
  return {
    steps: [
      {
        title: `Upload to ${tool.label}`,
        body: 'Drag and drop your file into the workspace or click to select from your device. Everything opens immediately inside your browser.',
      },
      {
        title: 'Configure inside the dashboard',
        body: 'Use the right settings panel (bottom panel on mobile) and live preview stage to adjust options, inspect pages, and verify your changes before exporting.',
      },
      {
        title: 'Download your finished file',
        body: 'Click export to save your processed document directly to your device with zero watermarks, wait queues, or server uploads.',
      },
    ],
    deepGuide: [
      {
        title: 'How It Works Locally',
        body: `${tool.label} runs entirely inside your browser tab using client-side libraries. Files stay in local memory and are cleared when you close or reset the page.`,
      },
      {
        title: 'Intake & File Handling',
        body: 'Drop, click, or paste your supported file into the upload card to open the interactive workspace immediately.',
      },
      {
        title: 'Live Settings & Preview',
        body: 'Adjust controls in the right settings panel (bottom panel on mobile) while inspecting live page updates in the preview stage.',
      },
      {
        title: 'Quality & Integrity',
        body: 'Document edits and structural updates preserve crisp PDF fidelity wherever possible without adding watermarks or account gates.',
      },
      {
        title: 'Cross-Device Responsiveness',
        body: 'Layouts adapt cleanly from mobile phones to tablets and widescreen desktops with touch-friendly controls.',
      },
      {
        title: 'Export & Privacy',
        body: 'Save your result directly to disk. Nothing is transmitted to an external server or stored after your session.',
      },
    ],
    aToZGuide: [
      { area: 'Upload & Intake', details: 'Click, drag-and-drop, or paste supported files directly into the workspace.' },
      { area: 'Settings Panel', details: 'Right settings panel on desktop (bottom panel on mobile) holds all tool controls.' },
      { area: 'Preview Stage', details: 'Live visual stage for inspecting pages and confirming changes prior to export.' },
      { area: 'Export Flow', details: 'Direct local browser download with no watermarks or queues.' },
      { area: 'Reset / Clear', details: 'Close or clear the loaded file at any time to release browser memory.' },
    ],
    features: [
      { title: 'Browser-Native Engine', body: 'Processes files locally with zero server upload or wait queue.' },
      { title: 'Responsive Dashboard', body: 'Settings sit on the right on desktop and stack cleanly below on mobile.' },
      { title: 'Live Feedback', body: 'Immediate status banners and validation keep every step transparent.' },
      { title: 'Free Without Limits', body: 'No accounts, daily caps, or forced watermarks on exported files.' },
    ],
    specs: [
      { label: 'Input', value: 'PDF or supported tool format' },
      { label: 'Output', value: 'Processed file downloaded locally' },
      { label: 'Processing', value: 'In-Browser (Zero Server Upload)' },
      { label: 'Cost & Limits', value: 'Free · No Watermark · No Account' },
    ],
    useCases: [
      'Quickly completing everyday PDF tasks without installing desktop software',
      'Working on sensitive documents privately inside a local browser tab',
      'Preparing clean print- and share-ready files across desktop and mobile',
    ],
    faqs: [
      {
        q: `Is ${tool.label} completely free and private?`,
        a: `Yes. ${tool.label} runs 100% inside your browser memory using client-side JavaScript libraries. Your files are never uploaded to any server, and there are no watermarks or sign-up requirements.`,
      },
      {
        q: `Can I use ${tool.label} on my phone or tablet?`,
        a: 'Yes. The dashboard layout adapts smoothly from narrow mobile screens to tablets and widescreen desktops, with touch-friendly controls and no awkward zooming.',
      },
      {
        q: 'What happens to my PDF after I close this tab?',
        a: 'Because nothing is sent over the network, closing or refreshing the tab immediately clears your document from browser memory.',
      },
      {
        q: 'Does this preserve quality for printing and sharing?',
        a: 'Organize, edit, metadata, form, link, bookmark, and attachment tools preserve vector PDF quality directly via pdf-lib. Image/raster tools let you pick high resolution settings before export.',
      },
    ],
  };
}

export function getPdfToolRichContent(tool: PdfToolDefinition): PdfToolRichContent {
  return ALL_PDF_TOOL_CONTENT[tool.mode] ?? buildFallbackContent(tool);
}

export const PDF_HUB_FAQS: readonly PdfToolFaq[] = Object.freeze([
  {
    q: 'How many PDF tools are included in QREndless PDF Studio?',
    a: 'All 49 real browser-based QREndless PDF tools are included — organized across Organize, Convert, Edit & Sign, Security, View & Inspect, and Create & Optimize.',
  },
  {
    q: 'Are my PDF documents ever uploaded to a cloud server?',
    a: 'No. Every tool runs entirely in your browser tab using client-side engines (pdf-lib, PDF.js, jsPDF, docx, and Tesseract OCR). Your private documents never leave your device.',
  },
  {
    q: 'Are there any watermarks, page limits, or paid subscriptions?',
    a: 'No. All 49 PDF tools are free to use with no account required and zero forced watermarks.',
  },
  {
    q: 'Can I chain multiple PDF tools together?',
    a: 'Yes. Every tool dashboard includes quick-switch shortcuts in the sidebar so you can move seamlessly from merging to compressing, signing, watermarking, or password-protecting.',
  },
]);
