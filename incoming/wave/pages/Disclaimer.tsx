import React from 'react';
import LegalDocumentLayout, { LegalSection } from '../components/LegalDocumentLayout';
import { BRAND_LOCK } from '../config/brandConfig';

const sections: LegalSection[] = [
  {
    id: 'general',
    title: 'General Disclaimer',
    content: (
      <p>
        We try our best to make everything work correctly, but we do not promise that the site will be perfect, complete, or always right for every purpose.
      </p>
    ),
  },
  {
    id: 'scannability',
    title: 'QR Code Scannability',
    content: (
      <>
        <p>QR codes may not scan perfectly in all cases. This depends on:</p>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>The device and app you use to scan</li>
          <li>How much you customized the QR code</li>
          <li>Print quality and size</li>
          <li>Lighting, angle, and surface conditions</li>
          <li>How much data is encoded</li>
        </ul>
        <p>Always test your QR codes before sharing them widely.</p>
      </>
    ),
  },
  {
    id: 'content-responsibility',
    title: 'You Are Responsible for Your Content',
    content: (
      <p>
        You are responsible for what you put in your QR codes. We do not check, approve, or take responsibility for any content you encode.
      </p>
    ),
  },
  {
    id: 'extensions',
    title: 'Chrome Extension & WordPress Plugin',
    content: (
      <ul className="list-disc pl-5 space-y-1.5">
        <li>Always test QR codes created with the extension or plugin before relying on them in production.</li>
        <li>We are not responsible for conflicts between the WordPress plugin and other plugins, themes, or hosting setups.</li>
        <li>{BRAND_LOCK.name} is not affiliated with or endorsed by Google, the WordPress Foundation, or Automattic.</li>
      </ul>
    ),
  },
  {
    id: 'availability',
    title: 'Site Availability & Liability',
    content: (
      <p>
        We do not promise the site will always be available or error-free. We may change or stop the site at any time without notice, and we are not responsible for lost data, lost profits, or codes not working as expected.
      </p>
    ),
  },
  {
    id: 'trademarks',
    title: 'Trademarks & Non-Affiliation',
    content: (
      <p>
        All product names, service names, logos, and trademarks mentioned on this site (such as WhatsApp, Google, Apple, Microsoft, PayPal, Instagram, Facebook, Zoom, Slack, Shopify, and WordPress) belong to their respective owners and are used for identification only. {BRAND_LOCK.name} is not affiliated with or endorsed by any of them.
      </p>
    ),
  },
  {
    id: 'questions',
    title: 'Questions?',
    content: (
      <p>
        Email us at{' '}
        <a
          href={`mailto:${BRAND_LOCK.supportEmail}`}
          className="text-primary-600 dark:text-primary-400 font-bold underline underline-offset-4"
        >
          {BRAND_LOCK.supportEmail}
        </a>
        .
      </p>
    ),
  },
];

export default function DisclaimerPage() {
  return (
    <LegalDocumentLayout
      title="Disclaimer"
      category="Legal"
      summary="Important notes about QR scannability, third-party trademarks, browser tools, and content responsibility on QREndless."
      effectiveDate="December 11, 2026"
      lastUpdated="December 11, 2026"
      sections={sections}
    />
  );
}
