/**
 * Shared TypeScript types for QREndless PDF tool landing-page content.
 */

export interface PdfToolStep {
  title: string;
  body: string;
}

export interface PdfDeepGuideSection {
  title: string;
  body: string;
}

export interface PdfAtoZItem {
  area: string;
  details: string;
}

export interface PdfToolFeature {
  title: string;
  body: string;
}

export interface PdfToolFaq {
  q: string;
  a: string;
}

export interface PdfToolSpec {
  label: string;
  value: string;
}

export interface PdfGuideRef {
  slug: string;
  title: string;
  summary: string;
}

export interface PdfToolRichContent {
  steps: [PdfToolStep, PdfToolStep, PdfToolStep];
  deepGuide: [
    PdfDeepGuideSection,
    PdfDeepGuideSection,
    PdfDeepGuideSection,
    PdfDeepGuideSection,
    PdfDeepGuideSection,
    PdfDeepGuideSection
  ];
  aToZGuide: PdfAtoZItem[];
  features: PdfToolFeature[];
  specs: PdfToolSpec[];
  useCases: string[];
  faqs: PdfToolFaq[];
  guide?: PdfGuideRef;
}
