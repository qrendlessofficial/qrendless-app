import React from 'react';
import { Link } from 'react-router-dom';
import LegalDocumentLayout, { LegalSection } from '../components/LegalDocumentLayout';
import { APP_ROUTES, BRAND_LOCK } from '../config/brandConfig';

const privacySections: LegalSection[] = [
  {
    id: 'about',
    title: 'What This Page Is About',
    content: (
      <p>
        This Privacy Policy explains what information we collect, how we use it, and what choices you have. We keep things simple and honest — your privacy matters to us.
      </p>
    ),
  },
  {
    id: 'tool-data',
    title: 'We Do Not Collect Your Tool Data',
    content: (
      <>
        <p>
          QREndless runs 100% in your browser. QR codes are created, changed, scanned, and downloaded on your device — and the same is true for every other tool on this site (PDF, image, calculator, generator, and barcode tools): your files are opened and processed locally, and we do not see, store, or send them to any server.
        </p>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>Your QR code content stays on your device only</li>
          <li>We do not track what you type or create</li>
          <li>Images and PDFs you process never leave your device</li>
          <li>CSV files for bulk QR stay on your device</li>
          <li>Your session data is cleared when you close the browser</li>
        </ul>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          The only requests a tool can make to an address other than this site are listed in Section 6 (Third-Party Services) — each one is user-initiated and disclosed there.
        </p>
        <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm">
          <p className="font-black uppercase tracking-tight text-slate-900 dark:text-white mb-1.5 text-xs">
            Share Links — Rare Exception for Very Complex Designs
          </p>
          <p>
            When you share a QR design link, small designs are encoded directly in the URL — no server involved. Only if the design is very large (highly customized with many effects) does the system store the compressed state on our server (Cloudflare D1) to create a short link. This auto-deletes after <strong className="font-bold text-slate-900 dark:text-white">30 days</strong>.
          </p>
        </div>
      </>
    ),
  },
  {
    id: 'contact-form-data',
    title: 'Contact Form Data',
    content: (
      <>
        <p>If you contact us through our form, we only collect what you give us:</p>
        <ul className="list-disc pl-5 space-y-1.5">
          <li><strong className="font-bold text-slate-900 dark:text-white">Your name</strong> — so we know who to reply to</li>
          <li><strong className="font-bold text-slate-900 dark:text-white">Your email</strong> — so we can reply to you</li>
          <li><strong className="font-bold text-slate-900 dark:text-white">Your message</strong> — your question or feedback</li>
          <li><strong className="font-bold text-slate-900 dark:text-white">Your IP address and submission time</strong> — used only for abuse prevention (max 3 submissions per IP and 2 per email per hour)</li>
        </ul>
        <p>
          This data is stored in our Cloudflare D1 database. Before submission, the form loads Cloudflare Turnstile from challenges.cloudflare.com. Contact submissions are deleted permanently within 90 days. We never use your contact data for ads, marketing, or newsletters, and we never sell or share it. Or email us directly at <strong className="font-bold text-slate-900 dark:text-white">{BRAND_LOCK.supportEmail}</strong>.
        </p>
      </>
    ),
  },
  {
    id: 'local-storage',
    title: 'Local Storage (On Your Device)',
    content: (
      <p>
        We use your browser&apos;s local storage to save your settings (like your theme choice and current work). This data stays on your device and never goes to any server. You can clear it anytime through your browser settings.
      </p>
    ),
  },
  {
    id: 'extensions',
    title: 'Chrome Extension & WordPress Plugin',
    content: (
      <ul className="list-disc pl-5 space-y-1.5">
        <li><strong className="font-bold text-slate-900 dark:text-white">Chrome Extension</strong> — 100% local. No data sent to our servers, no analytics, no ads, and no cookies.</li>
        <li><strong className="font-bold text-slate-900 dark:text-white">WordPress Plugin</strong> — runs entirely on your own WordPress site. No QR data is ever sent to us; updates come from WordPress.org under its own privacy policy.</li>
      </ul>
    ),
  },
  {
    id: 'third-party',
    title: 'Third-Party Services We Use',
    content: (
      <div className="grid gap-3">
        {[
          { name: 'Google Analytics 4', desc: 'Measures traffic and usage. Gated by consent for EU/EEA/UK/CH visitors via Consent Mode v2.' },
          { name: 'Google AdSense', desc: 'Shows ads from pagead2.googlesyndication.com to keep the site free.' },
          { name: 'Cloudflare Web Analytics', desc: 'Cookieless, privacy-friendly traffic metrics served by Cloudflare.' },
          { name: 'Google Fonts (on-demand)', desc: 'Loaded only inside optional custom design exporters (QR Customize, Label/Book Cover designers, Barcode Billing Scanner).' },
          { name: 'Cloudflare Turnstile', desc: 'Cookieless human verification loaded on the contact form only.' },
          { name: 'Tesseract language data & jsDelivr', desc: 'On-demand OCR data (/pdf-ocr/) and ESRGAN model weights (/image-upscaler/); files stay on your device.' },
          { name: 'Public product databases', desc: 'On /barcode-lookup/, your browser calls openfoodfacts.org or openlibrary.org directly.' },
        ].map((item) => (
          <div key={item.name} className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm">
            <p className="font-black uppercase tracking-tight text-xs text-slate-900 dark:text-white">{item.name}</p>
            <p className="text-slate-600 dark:text-slate-400 mt-1">{item.desc}</p>
          </div>
        ))}
      </div>
    ),
  },
  {
    id: 'consent',
    title: 'How We Handle Ads & Cookie Consent',
    content: (
      <div className="grid sm:grid-cols-2 gap-4">
        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm">
          <p className="font-black uppercase tracking-tight text-xs text-slate-900 dark:text-white">Outside EU/EEA/UK/Switzerland</p>
          <p className="text-slate-600 dark:text-slate-400 mt-1.5">Ads and analytics run automatically unless Global Privacy Control is active.</p>
        </div>
        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm">
          <p className="font-black uppercase tracking-tight text-xs text-slate-900 dark:text-white">EU/EEA/UK/CH — Consent Mode v2</p>
          <p className="text-slate-600 dark:text-slate-400 mt-1.5">Google&apos;s certified CMP waits for your choice: Consent enables personalized ads + analytics; Do not consent shows non-personalized (or no) ads.</p>
        </div>
      </div>
    ),
  },
  {
    id: 'gdpr',
    title: 'Your Rights (GDPR)',
    content: (
      <p>
        EU/EEA/UK/CH visitors can access, delete, export, or object to ad use of their data via Google Privacy Controls or the Google Analytics opt-out browser add-on.
      </p>
    ),
  },
  {
    id: 'retention',
    title: 'Data Storage & Security',
    content: (
      <p>
        Only three features store data on Cloudflare D1/R2: contact form submissions (deleted within 90 days), large QR share links (deleted after 30 days), and scrubbed self-hosted crash reports (expired after 7 days). All site traffic is served over HTTPS through Cloudflare.
      </p>
    ),
  },
  {
    id: 'questions',
    title: 'Questions?',
    content: (
      <p>
        Email us at <a href={`mailto:${BRAND_LOCK.supportEmail}`} className="text-primary-600 dark:text-primary-400 font-bold underline underline-offset-4">{BRAND_LOCK.supportEmail}</a>.
      </p>
    ),
  },
];

const termsSections: LegalSection[] = [
  { id: 'using', title: 'Using Our Site', content: <p>By using QREndless, you agree to these simple terms. If you do not agree, please do not use the site.</p> },
  {
    id: 'offer',
    title: 'What We Offer',
    content: <p>QREndless is a free toolkit that works in your browser: 1,420+ QR types across 39 categories, 260+ free tools, and 7 QR download formats (PNG, SVG, PDF, JPG, WebP, EPS, Transparent PNG) — no signup or payment required.</p>,
  },
  {
    id: 'extensions',
    title: 'Chrome Extension & WordPress Plugin',
    content: (
      <ul className="list-disc pl-5 space-y-1.5">
        <li><strong className="font-bold text-slate-900 dark:text-white">Chrome Extension</strong> — free, GPL open-source, provided &ldquo;as is&rdquo;.</li>
        <li><strong className="font-bold text-slate-900 dark:text-white">WordPress Plugin</strong> — free, GPL v2, listed on WordPress.org.</li>
      </ul>
    ),
  },
  {
    id: 'conduct',
    title: 'What You Should Not Do',
    content: (
      <ul className="list-disc pl-5 space-y-1.5">
        <li>Do not use it for anything illegal</li>
        <li>Do not create QR codes with malware or phishing content</li>
        <li>Do not try to break or overload the site</li>
        <li>Respect other people&apos;s intellectual property</li>
      </ul>
    ),
  },
  {
    id: 'ownership',
    title: 'Your QR Codes Belong to You',
    content: <p>All QR codes you create are yours. You own them fully. We claim no rights over your QR codes or the data they contain. The QREndless name, logo, and site design belong to us.</p>,
  },
  {
    id: 'liability',
    title: 'No Guarantees & Liability',
    content: <p>We offer the site &ldquo;as is&rdquo; without guarantees that every code will scan perfectly on every device or that the site will always be error-free. We are not liable for lost data, lost profits, or other damages from use of the site.</p>,
  },
  {
    id: 'law',
    title: 'Governing Law',
    content: <p>These Terms follow Indian law because {BRAND_LOCK.name} is operated from India by Digital Tools Inc. Questions? Email <a href={`mailto:${BRAND_LOCK.supportEmail}`} className="text-primary-600 dark:text-primary-400 font-bold underline underline-offset-4">{BRAND_LOCK.supportEmail}</a>.</p>,
  },
];

const cookieSections: LegalSection[] = [
  {
    id: 'what-are-cookies',
    title: 'What Are Cookies?',
    content: <p>Cookies are small text files websites store on your device to remember preferences, keep you safe, and deliver relevant content. Some are first-party and some are set by third-party services we use.</p>,
  },
  {
    id: 'consent-by-location',
    title: 'Consent by Location',
    content: (
      <div className="grid gap-3">
        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm">
          <p className="font-black uppercase tracking-tight text-xs text-slate-900 dark:text-white">Outside EU/EEA/UK/Switzerland</p>
          <p className="text-slate-600 dark:text-slate-400 mt-1">Ads and analytics are granted automatically unless Global Privacy Control is enabled.</p>
        </div>
        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm">
          <p className="font-black uppercase tracking-tight text-xs text-slate-900 dark:text-white">Inside EU/EEA/UK/Switzerland</p>
          <p className="text-slate-600 dark:text-slate-400 mt-1">Google&apos;s certified CMP collects your choice before any non-essential cookies are set.</p>
        </div>
        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm">
          <p className="font-black uppercase tracking-tight text-xs text-slate-900 dark:text-white">Regulated US states</p>
          <p className="text-slate-600 dark:text-slate-400 mt-1">Google displays a &ldquo;Do Not Sell or Share My Personal Information&rdquo; link automatically.</p>
        </div>
      </div>
    ),
  },
  {
    id: 'essential-cookies',
    title: 'Essential Cookies',
    content: (
      <div data-lenis-prevent="true" className="overflow-x-auto overscroll-x-contain rounded-2xl border border-slate-200 dark:border-slate-700">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700 text-[10px] font-black uppercase tracking-widest text-slate-500">
              <th className="py-3 px-4">Cookie</th>
              <th className="py-3 px-4">Purpose</th>
              <th className="py-3 px-4">Duration</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
            <tr><td className="py-3 px-4 font-bold text-slate-900 dark:text-white text-xs">qrendless-country</td><td className="py-3 px-4">Caches region code for consent behavior</td><td className="py-3 px-4 text-xs font-bold">30 days</td></tr>
            <tr><td className="py-3 px-4 font-bold text-slate-900 dark:text-white text-xs">FCCDCF, FCNEC</td><td className="py-3 px-4">Stores Google CMP consent choices</td><td className="py-3 px-4 text-xs font-bold">13 months</td></tr>
            <tr><td className="py-3 px-4 font-bold text-slate-900 dark:text-white text-xs">__cf_bm</td><td className="py-3 px-4">Cloudflare bot protection</td><td className="py-3 px-4 text-xs font-bold">30 min</td></tr>
            <tr><td className="py-3 px-4 font-bold text-slate-900 dark:text-white text-xs">Local Storage keys</td><td className="py-3 px-4">Theme choice, QR settings, app mode</td><td className="py-3 px-4 text-xs font-bold">Until cleared</td></tr>
          </tbody>
        </table>
      </div>
    ),
  },
  {
    id: 'optional-cookies',
    title: 'Performance & Advertising Cookies',
    content: (
      <div data-lenis-prevent="true" className="overflow-x-auto overscroll-x-contain rounded-2xl border border-slate-200 dark:border-slate-700">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700 text-[10px] font-black uppercase tracking-widest text-slate-500">
              <th className="py-3 px-4">Cookie</th>
              <th className="py-3 px-4">Service</th>
              <th className="py-3 px-4">Duration</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
            <tr><td className="py-3 px-4 font-bold text-slate-900 dark:text-white text-xs">_ga, _ga_*</td><td className="py-3 px-4">Google Analytics 4 traffic &amp; engagement</td><td className="py-3 px-4 text-xs font-bold">2 years</td></tr>
            <tr><td className="py-3 px-4 font-bold text-slate-900 dark:text-white text-xs">__gads, __gpi, __eoi</td><td className="py-3 px-4">Google AdSense delivery &amp; consent</td><td className="py-3 px-4 text-xs font-bold">13 months</td></tr>
            <tr><td className="py-3 px-4 font-bold text-slate-900 dark:text-white text-xs">IDE, DSID, NID</td><td className="py-3 px-4">Google DoubleClick ad serving</td><td className="py-3 px-4 text-xs font-bold">6 mo – 2 yr</td></tr>
          </tbody>
        </table>
      </div>
    ),
  },
  {
    id: 'control',
    title: 'How to Control Cookies & Withdraw Consent',
    content: (
      <p>
        Use the <strong className="font-bold text-slate-900 dark:text-white">Privacy Options</strong> link in the footer anytime to reopen Google&apos;s consent message, adjust your browser settings, or honor Global Privacy Control (GPC). See also our{' '}
        <Link to={APP_ROUTES.privacy} className="text-primary-600 dark:text-primary-400 font-bold underline underline-offset-4">
          Privacy Policy
        </Link>
        .
      </p>
    ),
  },
];

export default function LegalPage({ title }: { title: string }) {
  if (/cookie/i.test(title)) {
    return (
      <LegalDocumentLayout
        title="Cookie Policy"
        category="Legal"
        summary="What cookies and local storage keys QREndless uses, how Google Consent Mode v2 applies by region, and how to manage your preferences."
        effectiveDate="October 28, 2026"
        lastUpdated="October 28, 2026"
        sections={cookieSections}
      />
    );
  }

  if (/terms/i.test(title)) {
    return (
      <LegalDocumentLayout
        title="Terms of Service"
        category="Legal"
        summary="Simple terms governing use of QREndless browser-based tools, Chrome extension, and WordPress plugin."
        effectiveDate="October 28, 2026"
        lastUpdated="October 28, 2026"
        sections={termsSections}
      />
    );
  }

  return (
    <LegalDocumentLayout
      title="Privacy Policy"
      category="Legal"
      summary="How QREndless keeps tool processing 100% local in your browser, what rare server exceptions exist (Cloudflare D1), and full third-party disclosures."
      effectiveDate="December 11, 2026"
      lastUpdated="December 11, 2026"
      sections={privacySections}
    />
  );
}
