'use client';

import Link from 'next/link';

import {
  QrCode,
  Shield,
  Lock,
  Mail,
  Cookie,
} from '@/components/shared/sprite-icons';
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from '@/components/ui/accordion';

// ─── Types & Constants ───────────────────────────────────────────────────

export type LegalPage =
  | 'privacy'
  | 'terms'
  | 'about'
  | 'disclaimer'
  | 'contact'
  | 'cookies';

export const LEGAL_TITLES: Record<LegalPage, string> = {
  privacy: 'Privacy Policy',
  terms: 'Terms of Service',
  about: 'About Us',
  disclaimer: 'Disclaimer',
  contact: 'Contact Us',
  cookies: 'Cookie Policy',
};

export const LEGAL_ICONS: Record<LegalPage, React.ElementType> = {
  privacy: Lock,
  terms: Shield,
  about: QrCode,
  disclaimer: Shield,
  contact: Mail,
  cookies: Cookie,
};

// ─── Legal Page Content Components ───────────────────────────────────────

export function PrivacyPolicyContent() {
  return (
    <div className="space-y-6 text-sm sm:text-base font-medium leading-relaxed text-muted-foreground break-words">
      <h1 className="text-foreground font-bold text-2xl sm:text-3xl mb-2">Privacy Policy</h1>
      <p className="text-foreground font-semibold">Last updated: December 11, 2026</p>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">1. What This Page Is About</h3>
        <p>This Privacy Policy explains what information we collect, how we use it, and what choices you have. We keep things simple and honest — your privacy matters to us.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">2. We Do Not Collect Your Tool Data</h3>
        <p>QREndless runs 100% in your browser. QR codes are created, changed, scanned, and downloaded on your device — and the same is true for every other tool on this site (PDF, image, calculator, generator, and barcode tools): your files are opened and processed locally, and we do not see, store, or send them to any server.</p>
        <ul className="list-disc pl-5 mt-3 space-y-2">
          <li>Your QR code content stays on your device only</li>
          <li>We do not track what you type or create</li>
          <li>Images and PDFs you process never leave your device</li>
          <li>CSV files for bulk QR stay on your device</li>
          <li>Your session data is cleared when you close the browser</li>
        </ul>
        <p className="mt-3">The only requests a tool can make to an address other than this site are listed in Section 6 (Third-Party Services) — each one is user-initiated and disclosed there.</p>
        <div className="mt-3 p-3 rounded-lg bg-muted/50 border border-border/30">
                   <p className="text-foreground font-semibold text-xs">Share Links — rare exception for very complex designs</p>
                   <p className="text-xs mt-1">When you share a QR design link, small designs are encoded directly in the URL — no server involved. Only if the design is very large (highly customized with many effects) does the system store the compressed state on our server (Cloudflare D1) to create a short link. This auto-deletes after <strong className="text-foreground">30 days</strong>. The Share button (native sharing via WhatsApp, email, etc.) never touches our server — it works entirely in your browser.</p>
        </div>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">3. Contact Form Data</h3>
        <p>If you contact us through our form, we only collect what you give us:</p>
        <ul className="list-disc pl-5 mt-3 space-y-2">
          <li><strong className="text-foreground">Your name</strong> — so we know who to reply to</li>
          <li><strong className="text-foreground">Your email</strong> — so we can reply to you</li>
          <li><strong className="text-foreground">Your message</strong> — your question or feedback</li>
          <li><strong className="text-foreground">Your IP address and the submission time</strong> — used only for abuse prevention (the form allows a maximum of 3 submissions per IP and 2 per email address per hour)</li>
        </ul>
        <p className="mt-3">This data is stored in our Cloudflare D1 database. Before submission, the form loads Cloudflare Turnstile, a human-verification widget from challenges.cloudflare.com; the verification token is checked against Cloudflare&apos;s servers. Our server may also notify our own staff inbox by email (via Cloudflare Email Routing) so we can reply — your message goes to us, never to any advertising platform.</p>
        <p className="mt-3"><strong className="text-foreground">Retention:</strong> contact submissions are deleted permanently within 90 days. <strong className="text-foreground">We never use your contact data for ads, marketing, or newsletters</strong>, and we never sell or share it. If you prefer not to use the form, you can email us directly at <strong className="text-foreground">hello@qrendless.pro</strong>.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">4. Local Storage (On Your Device)</h3>
        <p>We use your browser&apos;s local storage to save your settings (like your theme choice and current work). This data stays on your device and never goes to any server. You can clear it anytime through your browser settings.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">5. Chrome Extension &amp; WordPress Plugin</h3>
        <p>QREndless is also available as a <Link href="/chrome-extension/" className="text-primary underline">Chrome extension</Link> and a <Link href="/wordpress-plugin/" className="text-primary underline">WordPress plugin</Link>. Both follow the same privacy-first rules as this site:</p>
        <ul className="list-disc pl-5 mt-3 space-y-2">
          <li><strong className="text-foreground">Chrome Extension</strong> — 100% local. Every QR code is generated and scanned inside your own browser. The extension does not send any data to our servers, does not include analytics or ads, and does not set cookies. Your settings stay in your browser&apos;s local storage and are never uploaded.</li>
          <li><strong className="text-foreground">WordPress Plugin</strong> — runs entirely on your own WordPress site. All QR codes are created in your browser; no QR data is ever sent to us. The plugin only talks to WordPress.org to receive standard plugin updates, which is handled by WordPress under its own privacy policy.</li>
          <li><strong className="text-foreground">No accounts, no ads, no third-party tracking</strong> — neither product collects, sells, or shares personal data.</li>
        </ul>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">6. Third-Party Services We Use (Complete List)</h3>
        <p>The list below is exhaustive for code shipped on this site. Your browser never talks to any other outside service through our tools. Each entry states which feature loads what, from where, and when.</p>
        <div className="mt-3 space-y-3">
          <div className="p-3 rounded-lg bg-muted/50 border border-border/30">
            <p className="text-foreground font-semibold text-xs">Google Analytics 4 — site-wide</p>
            <p className="text-xs mt-1">Loaded from www.googletagmanager.com and reporting endpoints at google-analytics.com / analytics.google.com to understand how visitors use our site — which pages are popular, how people find us, and what devices they use. It uses cookies. For EU/EEA/UK/CH visitors, analytics are only activated after you allow them in Google&apos;s consent message (see Section 7). For visitors outside those regions, analytics are enabled automatically unless you have Global Privacy Control active. Consent Mode v2 defaults everything to denied before any choice. <a href="https://policies.google.com/privacy" className="text-primary underline" target="_blank" rel="noopener noreferrer">Google Privacy Policy →</a></p>
          </div>
          <div className="p-3 rounded-lg bg-muted/50 border border-border/30">
            <p className="text-foreground font-semibold text-xs">Google AdSense — site-wide</p>
            <p className="text-xs mt-1">Ad code loads from pagead2.googlesyndication.com (plus Google&apos;s related ad-serving domains) so we can show ads to keep the site free. How we handle ads depends on where you are — see Section 7 below for the full details. <a href="https://policies.google.com/privacy" className="text-primary underline" target="_blank" rel="noopener noreferrer">Google Privacy Policy →</a></p>
          </div>
          <div className="p-3 rounded-lg bg-muted/50 border border-border/30">
            <p className="text-foreground font-semibold text-xs">Google Search Console — site operator only</p>
            <p className="text-xs mt-1">We use this to see how our site appears in Google search results. It runs in our Google account and collects nothing from your browser. <a href="https://policies.google.com/privacy" className="text-primary underline" target="_blank" rel="noopener noreferrer">Google Privacy Policy →</a></p>
          </div>
          <div className="p-3 rounded-lg bg-muted/50 border border-border/30">
            <p className="text-foreground font-semibold text-xs">Cloudflare Web Analytics — site-wide</p>
            <p className="text-xs mt-1">Cookieless, privacy-friendly traffic metrics served by Cloudflare (static.cloudflareinsights.com). It records page views without cookies and without collecting personal data.</p>
          </div>
          <div className="p-3 rounded-lg bg-muted/50 border border-border/30">
            <p className="text-foreground font-semibold text-xs">Google Fonts — on-demand in design features</p>
            <p className="text-xs mt-1">Font families are fetched from fonts.googleapis.com (CSS) and fonts.gstatic.com (font files) only when you use a feature that needs them: the QR Customize text-logo fonts, QR frame-template fonts, the Label &amp; Cover Designer and Book Cover Designer font library, and the Barcode Billing Scanner interface font. When your browser fetches a font, Google sees the request (your IP and browser type) but no file or design content of yours.</p>
          </div>
          <div className="p-3 rounded-lg bg-muted/50 border border-border/30">
            <p className="text-foreground font-semibold text-xs">Cloudflare Turnstile — contact form only</p>
            <p className="text-xs mt-1">The human-verification widget loads from challenges.cloudflare.com when you open the contact form. Turnstile is cookieless; the verification token is checked server-side against Cloudflare&apos;s API (see Section 3).</p>
          </div>
          <div className="p-3 rounded-lg bg-muted/50 border border-border/30">
            <p className="text-foreground font-semibold text-xs">Tesseract language data — /pdf-ocr/</p>
            <p className="text-xs mt-1">The OCR engine itself (tesseract.js worker and core) is served from this website&apos;s own files, so no third-party code runs. Recognition language data is fetched from tessdata.projectnaptha.com (the official tesseract.js data CDN) on first use and cached by your browser. Your PDF pages are processed in your browser after these files load; the document content itself is never sent anywhere.</p>
          </div>
          <div className="p-3 rounded-lg bg-muted/50 border border-border/30">
            <p className="text-foreground font-semibold text-xs">jsDelivr CDN — /image-upscaler/</p>
            <p className="text-xs mt-1">The ESRGAN upscaling model weights are fetched from cdn.jsdelivr.net. The model then runs on your device; your images are never uploaded.</p>
          </div>
          <div className="p-3 rounded-lg bg-muted/50 border border-border/30">
            <p className="text-foreground font-semibold text-xs">Public product databases — /barcode-lookup/</p>
            <p className="text-xs mt-1">When you look up a barcode, your browser sends the barcode number directly to world.openfoodfacts.org (food products) or openlibrary.org (books with ISBN-13 978/979 prefixes). The request goes from your browser to those databases — we do not proxy, log, or store the barcodes you search. Your recent lookups are saved only in your own browser local storage.</p>
          </div>
          <div className="p-3 rounded-lg bg-muted/50 border border-border/30">
            <p className="text-foreground font-semibold text-xs">Addresses you give us — user-initiated fetches</p>
            <p className="text-xs mt-1">A few tools fetch an address only when you ask them to, straight from your browser to that address (not through us): the QR Expiry Checker and QR Scanner/Decoder contact the exact URL encoded in a QR code to check whether it works; Bulk QR can import rows from a Google Sheets CSV link you paste; HTML-to-PDF can fetch images from URLs you provide. What happens at that address is governed by that site, and your own IP address is visible to it — as with any direct web request.</p>
          </div>
          <div className="p-3 rounded-lg bg-muted/50 border border-border/30">
            <p className="text-foreground font-semibold text-xs">What we do NOT use</p>
            <p className="text-xs mt-1">No ad networks other than Google AdSense, no social-media pixels or trackers, no data brokers, no analytics tools other than Google Analytics and Cloudflare Web Analytics, and no external APIs beyond the ones listed above. The currency calculator, for example, uses built-in European Central Bank reference rates stored in the page — it makes no network request at all.</p>
          </div>
        </div>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">7. How We Handle Ads &amp; Cookie Consent</h3>
        <p>We show ads through Google AdSense to keep our site free for everyone. We use <strong className="text-foreground">Google&apos;s certified Consent Management Platform (CMP)</strong> — the consent dialogs are built, hosted, and kept up to date by Google — together with <strong className="text-foreground">Google Consent Mode v2</strong>, which applies your choices to ads and analytics:</p>

        <div className="mt-4 space-y-3">
          <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200/50 dark:border-emerald-800/50">
            <p className="text-foreground font-semibold text-xs">Visitors outside EU/EEA/UK/Switzerland</p>
            <p className="text-xs mt-1">We show personalized ads based on your browsing. No consent dialog is shown because your region does not require it by law. This gives us better ad revenue to keep the site free.</p>
          </div>
          <div className="p-3 rounded-lg bg-blue-50 dark:bg-blue-950/30 border border-blue-200/50 dark:border-blue-800/50">
            <p className="text-foreground font-semibold text-xs">EU/EEA/UK/CH visitors — You Consent</p>
            <p className="text-xs mt-1">If you click &quot;Consent&quot; in Google&apos;s consent message, we show personalized ads. These are more relevant to your interests.</p>
          </div>
          <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200/50 dark:border-amber-800/50">
            <p className="text-foreground font-semibold text-xs">EU/EEA/UK/CH visitors — You Do Not Consent</p>
            <p className="text-xs mt-1">If you click &quot;Do not consent&quot;, Google serves only non-personalized ads — based on the page content, not on you — or no ads at all, depending on the granular choices you make under &quot;Manage options&quot;. No profile is built about you.</p>
          </div>
          <div className="p-3 rounded-lg bg-muted/50 border border-border/30">
            <p className="text-foreground font-semibold text-xs">EU/EEA/UK/CH visitors — No choice yet</p>
            <p className="text-xs mt-1">Until you make a choice, Google Consent Mode keeps ads and analytics denied. We wait for your consent first.</p>
          </div>
          <div className="p-3 rounded-lg bg-muted/50 border border-border/30">
            <p className="text-foreground font-semibold text-xs">Regulated US states (e.g., California)</p>
            <p className="text-xs mt-1">Google automatically shows a &quot;Do Not Sell or Share My Personal Information&quot; link that lets you opt out of the sale or sharing of your personal data. You can also manage US-state privacy choices anytime from this link.</p>
          </div>
        </div>

        <p className="mt-4">You can change or withdraw your consent anytime via the <strong className="text-foreground">Privacy Options</strong> link in our footer (EU/EEA/UK/CH) — see our <Link href="/cookies/" className="text-primary underline">Cookie Policy</Link> for details. This setup is fully compliant with GDPR and ePrivacy laws. <a href="https://policies.google.com/technologies/ads" className="text-primary underline" target="_blank" rel="noopener noreferrer">Learn more about Google AdSense NPA →</a></p>

        <p className="mt-3">You can opt out of personalized ads anytime through these links:</p>
        <ul className="list-disc pl-5 mt-2 space-y-1">
          <li><a href="https://www.google.com/settings/ads" className="text-primary underline" target="_blank" rel="noopener noreferrer">Google Ads Settings</a> — control your ad preferences</li>
          <li><a href="https://www.networkadvertising.org/choices/" className="text-primary underline" target="_blank" rel="noopener noreferrer">Network Advertising Initiative</a> — opt out of interest-based ads</li>
          <li><a href="https://www.aboutads.info/choices/" className="text-primary underline" target="_blank" rel="noopener noreferrer">Digital Advertising Alliance</a> — another opt-out option</li>
        </ul>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">8. Your Rights (GDPR)</h3>
        <p>If you are in the EU/EEA/UK/CH, you have these rights under data protection laws:</p>
        <ul className="list-disc pl-5 mt-3 space-y-2">
          <li><strong className="text-foreground">See your data:</strong> You can ask what data Google has about you. For Google Analytics, you can use the <a href="https://tools.google.com/dlpage/gaoptout" className="text-primary underline" target="_blank" rel="noopener noreferrer">Google Analytics opt-out browser add-on</a> to disable tracking</li>
          <li><strong className="text-foreground">Delete your data:</strong> You can ask for your data to be removed</li>
          <li><strong className="text-foreground">Say no to ads:</strong> You can object to your data being used for ads</li>
          <li><strong className="text-foreground">Get a copy:</strong> You can ask for a copy of your data in a readable format</li>
        </ul>
        <p className="mt-3">To use these rights for Google, visit <a href="https://www.google.com/account/about/" className="text-primary underline" target="_blank" rel="noopener noreferrer">your Google Account</a> or <a href="https://policies.google.com/technologies/partner-sites" className="text-primary underline" target="_blank" rel="noopener noreferrer">Google Privacy Controls</a>.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">9. Children&apos;s Privacy</h3>
        <p>Our site is safe for all ages. We do not knowingly collect data from children under 13. Google ads are not targeted at children under 13, and we do not allow Google to personalize ads for users under 13.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">10. Data Storage &amp; Transfers</h3>
        <p>Google may store data on servers outside your country. Google follows approved data transfer rules (like the EU-US Data Privacy Framework). See <a href="https://policies.google.com/privacy/frameworks" className="text-primary underline" target="_blank" rel="noopener noreferrer">Google Data Transfer Frameworks →</a>.</p>
        <p className="mt-2">All QR code creation and file processing happens in your browser — we do not have a server-side database for QR data or documents. Only three features store data on our server (Cloudflare D1 / R2):</p>
        <ul className="list-disc pl-5 mt-2 space-y-1">
          <li><strong className="text-foreground">Contact form</strong> — your name, email, message, IP address and timestamp stored in D1, deleted permanently within 90 days and never used for marketing (see Section 3)</li>
          <li><strong className="text-foreground">Large QR Share Links</strong> — only for very complex designs that cannot fit in a URL. Compressed design state stored in D1, auto-deleted after 30 days (see Section 2). Most share links do not use the server at all</li>
          <li><strong className="text-foreground">Self-hosted crash reports</strong> — if a tool crashes, our own error monitor (not a third-party service) receives a technical report with personal data scrubbed before storage. Raw reports are sampled and expire after 7 days; they are used only to fix bugs</li>
        </ul>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">11. Security</h3>
        <p>All QR code creation, scanning, decoding, file processing, and enhancement happens on your device — nothing is sent to our servers unless you use a feature listed in Section 10. The site is served over HTTPS through Cloudflare, insecure requests are upgraded to HTTPS, and our server APIs (contact form, share links, crash reports) only accept same-origin requests from this site. Google services use their own security measures as described in their policies.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">12. Changes to This Policy</h3>
        <p>We may update this page from time to time. We will always show the latest date at the top. If you keep using the site after changes, that means you accept the updated policy.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">13. Questions?</h3>
        <p>Email us at <strong className="text-foreground">hello@qrendless.pro</strong> — we are happy to help.</p>
        <p className="mt-2">For Google privacy questions, you can also contact <a href="https://support.google.com/policies/" className="text-primary underline" target="_blank" rel="noopener noreferrer">Google Privacy Support →</a>.</p>
      </section>
    </div>
  );
}

export function TermsOfServiceContent() {
  return (
    <div className="space-y-6 text-sm sm:text-base font-medium leading-relaxed text-muted-foreground break-words">
      <h1 className="text-foreground font-bold text-2xl sm:text-3xl mb-2">Terms of Service</h1>
      <p className="text-foreground font-semibold">Last updated: October 28, 2026</p>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">1. Using Our Site</h3>
        <p>By using QREndless, you agree to these simple terms. If you do not agree, please do not use the site.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">2. What We Offer</h3>
        <p>QREndless is a free toolkit that works in your browser. You can create, customize, scan, decode, enhance, and check the expiry of QR codes — all without signing up or paying anything. We support 1,420+ QR types across 39 categories, 260+ free tools, and 7 QR download formats (PNG, SVG, PDF, JPG, WebP, EPS, Transparent PNG).</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">3. Chrome Extension &amp; WordPress Plugin</h3>
        <p>These Terms also cover the QREndless <Link href="/chrome-extension/" className="text-primary underline">Chrome extension</Link> and <Link href="/wordpress-plugin/" className="text-primary underline">WordPress plugin</Link>:</p>
        <ul className="list-disc pl-5 mt-3 space-y-2">
          <li><strong className="text-foreground">Chrome Extension</strong> — free, GPL open-source, provided &quot;as is&quot;. Install it at your own risk and follow your browser&apos;s extension policies.</li>
          <li><strong className="text-foreground">WordPress Plugin</strong> — free, GPL v2, listed on WordPress.org. You are responsible for your own WordPress site, backups, and compatibility with other plugins and themes.</li>
          <li><strong className="text-foreground">Same rules apply</strong> — everything in Section 5 (What You Should Not Do) applies to both products.</li>
        </ul>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">4. It&apos;s Free</h3>
        <p>QREndless is completely free. No hidden charges, no paid plans, no subscriptions. Every feature is available to everyone at no cost.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">5. What You Should Not Do</h3>
        <p>When using our site, please:</p>
        <ul className="list-disc pl-5 mt-3 space-y-2">
          <li>Do not use it for anything illegal</li>
          <li>Do not create QR codes with harmful content (malware, phishing)</li>
          <li>Do not try to break or overload the site</li>
          <li>Do not use QR codes to mislead or harm others</li>
          <li>Respect other people&apos;s intellectual property</li>
        </ul>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">6. Your QR Codes Belong to You</h3>
        <p>All QR codes you create are yours. You own them fully. We do not claim any rights over your QR codes or the data they contain. The QREndless name, logo, and site design belong to us.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">7. No Guarantees</h3>
        <p>We offer the site &quot;as is&quot; without any guarantees. We do not promise that:</p>
        <ul className="list-disc pl-5 mt-3 space-y-2">
          <li>The site will always work without errors</li>
          <li>Your QR codes will scan perfectly on every device</li>
          <li>The results will always be accurate</li>
        </ul>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">8. We Are Not Liable</h3>
        <p>We are not responsible for any problems that come from using our site. This includes lost data, lost profits, or anything else. Use the site at your own risk.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">9. Third-Party Services</h3>
        <p>We use these services to run and improve our site:</p>
        <ul className="list-disc pl-5 mt-3 space-y-2">
          <li><strong className="text-foreground">Google Analytics 4</strong> — helps us understand site usage, traffic sources, and popular pages. Gated by consent for EU/EEA/UK/CH visitors via Google&apos;s consent message (Consent Mode v2)</li>
          <li><strong className="text-foreground">Google Search Console</strong> — helps us understand how Google sees our site</li>
          <li><strong className="text-foreground">Google AdSense</strong> — shows ads to keep the site free. Non-EU visitors see personalized ads. EU/EEA/UK/CH visitors decide in Google&apos;s consent message: those who consent see personalized ads; those who do not consent see non-personalized (or no) ads. See our <Link href="/cookies/" className="text-primary underline">Cookie Policy</Link> for details</li>
        </ul>
        <p className="mt-3">Some features also load libraries, fonts, AI models, or public product data from the third parties disclosed in full (with exact domains and triggers) in Section 6 of our <Link href="/privacy/" className="text-primary underline">Privacy Policy</Link> — for example Google Fonts for design tools, the jsDelivr CDN for the OCR engine and image upscaler, and OpenFoodFacts / Open Library for barcode lookup.</p>
        <p className="mt-3">By using our site, you also agree to <a href="https://policies.google.com/privacy" className="text-primary underline" target="_blank" rel="noopener noreferrer">Google Privacy Policy</a> and <a href="https://policies.google.com/terms" className="text-primary underline" target="_blank" rel="noopener noreferrer">Google Terms of Service</a>.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">10. Changes</h3>
        <p>We may update these Terms at any time. If you keep using the site after changes, you accept the new terms.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">11. Stopping Use</h3>
        <p>You can stop using the site anytime. No account is needed, so there is nothing to cancel.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">12. Governing Law</h3>
        <p>These Terms follow Indian law because QREndless is operated from India by Digital Tools Inc. If there is a dispute, please contact us first at <strong className="text-foreground">hello@qrendless.pro</strong> — we will try to resolve it.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">13. Questions?</h3>
        <p>Email us at <strong className="text-foreground">hello@qrendless.pro</strong></p>
      </section>
    </div>
  );
}

export function AboutUsContent() {
  return (
    /* WAVE text design (FONT_LOCK/COLOR_LOCK parity, token-mapped):
       bodyCopy → text-sm sm:text-base font-medium text-muted-foreground,
       section cards → bg-card rounded-3xl p-6 sm:p-8 shadow-sm,
       headings → font-black uppercase tracking-tighter text-foreground,
       sub-cards → bg-muted/50 rounded-2xl (Wave subCard mapping).
       Original content text below is 100% verbatim — design-only pass. */
    <div className="space-y-8 sm:space-y-10 text-sm sm:text-base font-medium leading-relaxed text-muted-foreground break-words">
      {/* ─── WAVE lead copy (original hero sentence, verbatim) ─── */}
      <p className="text-sm min-[380px]:text-base md:text-lg font-medium leading-relaxed text-muted-foreground max-w-3xl">
        A privacy-first toolkit of 260+ free browser tools — QR codes, barcodes, PDF, image and calculator utilities. 100% free, browser-based, no sign-up.
      </p>

      {/* ─── Stats Row — WAVE stat cards (label top · big black value) ─── */}
      <dl className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {[
          { value: '1,420+', label: 'QR Code Types' },
          { value: '260+', label: 'Free Tools' },
          { value: '7', label: 'Export Formats' },
          { value: '100%', label: 'Free Forever' },
        ].map((stat) => (
          <div key={stat.label} className="bg-card rounded-2xl sm:rounded-3xl border border-border p-4 sm:p-6 shadow-sm min-w-0">
            <dt className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60 mb-2">
              {stat.label}
            </dt>
            <dd className="text-2xl min-[380px]:text-3xl md:text-4xl font-black tracking-tighter text-primary-600 dark:text-primary-400">
              {stat.value}
            </dd>
          </div>
        ))}
      </dl>

      {/* ─── Two-column: Who We Are + Our Mission — WAVE section cards ─── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
        <div className="bg-card rounded-3xl border border-border p-6 sm:p-8 shadow-sm min-w-0">
          <h3 className="text-xl sm:text-2xl font-black uppercase tracking-tighter text-foreground leading-tight break-words mb-4">
            Who We Are
          </h3>
          <p>QREndless is a free, browser-based QR code toolkit designed for individuals, businesses, and developers who need a reliable, privacy-respecting way to create, customize, scan, decode, and enhance QR codes — all 100% free, no sign-up, no watermarks.</p>
        </div>
        <div className="bg-card rounded-3xl border border-border p-6 sm:p-8 shadow-sm min-w-0">
          <h3 className="text-xl sm:text-2xl font-black uppercase tracking-tighter text-foreground leading-tight break-words mb-4">
            Our Mission
          </h3>
          <p>We believe powerful tools should be free and accessible to everyone. Our mission is to keep privacy-respecting tools free for everyone — 1,420+ QR types across 39 categories, 260+ free tools, 7 export formats — without compromises, without data collection, without server processing.</p>
        </div>
      </div>

      {/* ─── Founder's Note — first-person E-E-A-T signal (real facts only) ─── */}
      <div className="bg-card rounded-3xl border border-border p-6 sm:p-8 shadow-sm min-w-0">
        <h3 className="text-2xl sm:text-3xl font-black uppercase tracking-tighter text-foreground leading-tight break-words mb-4">
          Why I Built QREndless
        </h3>
        <p>
          I built QREndless because I kept running into the same trade-off on every free QR code generator I
          tried: a watermark on the download, an account wall before exporting, or my data sent to a server
          just to render a simple code. I wanted the opposite — a tool that runs quietly in the browser tab,
          never asks who I am, and hands me a clean file. So I built one, and then I kept building: bulk
          generation, full design customization, scanning, decoding, enhancement, and an expiry checker.
        </p>
        <p className="mt-3">
          Everything on this site is tested before it ships. The QR library ships with ready sample values for all 1,420+ types, every barcode sample is verified to render without error, and the Chrome extension runs fully locally. When something breaks, fixing it
          and re-testing is the first job on my list. That is the standard I hold this platform to — free,
          private, and reliable, with no sign-up between you and the file you came for.
        </p>
      </div>

      {/* ─── What Makes Us Different — WAVE sub-card grid ─── */}
      <div>
        <h3 className="text-2xl sm:text-3xl font-black uppercase tracking-tighter text-foreground leading-tight break-words mb-4 sm:mb-6">
          What Makes Us Different
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[
            { title: '1,420+ QR Types', desc: 'A comprehensive QR code type library covering everything from URLs and WiFi to UPI payments, vCards, geo location, and 39 specialized categories.' },
            { title: '7 Free Tools', desc: 'Generator, Bulk QR (up to 5,000 codes), Customize, Scanner, Decoder (9 code formats), Enhancer (4K upscale), and Expiry Checker (static vs dynamic) — all in one platform.' },
            { title: 'Premium Customization', desc: '65+ dot styles, 85+ finder & eye styles, 140+ frame templates, gradient colors (linear, radial, conic), logo overlay with Smart ECC H, and Scannability Score (0–100%).' },
            { title: '7 Export Formats', desc: 'PNG, SVG, PDF, JPG, WebP, EPS, and Transparent PNG. Download all formats as ZIP in one click.' },
            { title: '100% Browser-Based', desc: 'All QR code generation, scanning, decoding, and enhancement happens in your browser. No data ever leaves your device (unless you use the optional Share feature, which temporarily stores your design for 30 days so others can view it via a link).' },
            { title: 'No Signup Required', desc: 'Just visit and start creating. No accounts, no emails, no watermarks — and none of your QR input data is tracked or uploaded. Free forever — no premium tiers, no hidden charges, no feature gates.' },
          ].map((item) => (
            <div key={item.title} className="rounded-2xl bg-muted/50 border border-border p-5 min-w-0">
              <p className="text-xs font-black uppercase tracking-tight text-foreground break-words mb-1.5">
                {item.title}
              </p>
              <p className="text-xs sm:text-sm font-medium text-muted-foreground leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* ─── Our 7 Free Tools — WAVE sub-card grid (1-col mobile → 2-col) ─── */}
      <div>
        <h3 className="text-2xl sm:text-3xl font-black uppercase tracking-tighter text-foreground leading-tight break-words mb-4 sm:mb-6">
          Our 7 Free Tools
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[
            { name: 'QR Generator', desc: 'Create any of 1,420+ QR code types across 39 categories with real-time preview and smart forms' },
            { name: 'Bulk QR', desc: 'Generate up to 5,000 QR codes at once from CSV import, Power Paste, and UTM Sequencer' },
            { name: 'Customize', desc: 'Design with 65+ dot styles, 85+ finder & eye styles, 140+ frames, gradient colors, and logo overlay' },
            { name: 'Scanner', desc: 'Scan QR codes & barcodes from camera or images with triple-engine decoding (13+ formats)' },
            { name: 'Decoder', desc: 'Decode any QR/barcode to 9 code formats: JSON, Python, JavaScript, SVG, HTML, CSS, Markdown, Base64, Raw' },
            { name: 'Enhancer', desc: 'Fix blurry QR codes, upscale to 4K resolution, repair damaged codes with ECC Level H' },
            { name: 'Expiry Checker', desc: 'Check if any QR code is static (never expires) or dynamic (may expire) — 100% browser-based, PII masked' },
          ].map((tool) => (
            <div key={tool.name} className="p-5 rounded-2xl bg-muted/50 border border-border min-w-0">
              <p className="text-xs font-black uppercase tracking-tight text-foreground break-words mb-1.5">{tool.name}</p>
              <p className="text-xs sm:text-sm font-medium text-muted-foreground leading-relaxed">{tool.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* ─── Export Formats + Privacy (two-column WAVE cards) ─── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
        <div className="bg-card rounded-3xl border border-border p-6 sm:p-8 shadow-sm min-w-0">
          <h3 className="text-xl sm:text-2xl font-black uppercase tracking-tighter text-foreground leading-tight break-words mb-4">
            Export Formats
          </h3>
          <p>Every QR code can be downloaded in 7 formats: <strong className="text-foreground">PNG</strong>, <strong className="text-foreground">SVG</strong>, <strong className="text-foreground">PDF</strong>, <strong className="text-foreground">JPG</strong>, <strong className="text-foreground">WebP</strong>, <strong className="text-foreground">EPS</strong>, and <strong className="text-foreground">Transparent PNG</strong>. Bulk QR codes can also be exported as print-ready Grid PDFs (3×3, 4×4, 5×5 layouts) or ZIP archives.</p>
        </div>
        <div className="bg-card rounded-3xl border border-border p-6 sm:p-8 shadow-sm min-w-0">
          <h3 className="text-xl sm:text-2xl font-black uppercase tracking-tighter text-foreground leading-tight break-words mb-4">
            Privacy Commitment
          </h3>
          <p>We built QREndless with a privacy-first architecture. Unlike other QR code generators that process data on their servers, our entire application runs in your browser. All QR code generation, customization, bulk processing, scanning, decoding, and enhancement happens locally — your data never leaves your device.</p>
        </div>
      </div>

      {/* ─── Beyond the Website — WAVE sub-card links ─── */}
      <div>
        <h3 className="text-2xl sm:text-3xl font-black uppercase tracking-tighter text-foreground leading-tight break-words mb-4 sm:mb-6">
          Beyond the Website
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Link href="/chrome-extension/" className="block p-4 sm:p-5 rounded-2xl bg-muted/50 border border-border hover:border-primary-500 transition-colors no-underline group min-w-0">
            <p className="text-xs font-black uppercase tracking-tight text-foreground break-words mb-1">
              Chrome Extension
            </p>
            <p className="text-xs sm:text-sm font-medium text-muted-foreground leading-relaxed">QREndless QR Toolkit for Chrome, Edge, and Brave — generate and scan QR codes from any page. 100% local, no tracking, 96KB.</p>
          </Link>
          <Link href="/wordpress-plugin/" className="block p-4 sm:p-5 rounded-2xl bg-muted/50 border border-border hover:border-primary-500 transition-colors no-underline group min-w-0">
            <p className="text-xs font-black uppercase tracking-tight text-foreground break-words mb-1">
              WordPress Plugin
            </p>
            <p className="text-xs sm:text-sm font-medium text-muted-foreground leading-relaxed">QREndless QR Tools for WordPress — 6 tools, Gutenberg blocks, shortcodes, and auto-created SEO pages. Free download from our WordPress plugin page.</p>
          </Link>
        </div>
      </div>

      {/* ─── Contact — WAVE soft primary tint card ─── */}
      <div className="rounded-3xl bg-primary-50 dark:bg-primary-900/30 border border-primary-100 dark:border-primary-800 p-6 sm:p-8 text-center min-w-0">
        <h3 className="text-xl sm:text-2xl font-black uppercase tracking-tighter text-foreground leading-tight break-words mb-3">
          Contact Us
        </h3>
        <p>Have questions, suggestions, or feedback? We&apos;d love to hear from you at <strong className="text-primary-600 dark:text-primary-400">hello@qrendless.pro</strong></p>
      </div>
    </div>
  );
}



export function DisclaimerContent() {
  return (
    <div className="space-y-6 text-sm sm:text-base font-medium leading-relaxed text-muted-foreground break-words">
      <h1 className="text-foreground font-bold text-2xl sm:text-3xl mb-2">Disclaimer</h1>
      <p className="text-foreground font-semibold">Last updated: December 11, 2026</p>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">1. General Disclaimer</h3>
        <p>We try our best to make everything work correctly, but we do not promise that the site will be perfect, complete, or always right for every purpose.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">2. QR Code Scannability</h3>
        <p>QR codes may not scan perfectly in all cases. This depends on:</p>
        <ul className="list-disc pl-5 mt-3 space-y-2">
          <li>The device and app you use to scan</li>
          <li>How much you customized the QR code (heavily customized ones may scan less reliably)</li>
          <li>Print quality and size</li>
          <li>Lighting, angle, and other conditions</li>
          <li>How much data is encoded</li>
        </ul>
        <p className="mt-3">Always test your QR codes before sharing them widely.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">3. You Are Responsible for Your Content</h3>
        <p>You are responsible for what you put in your QR codes. We do not check, approve, or take responsibility for any content you encode. Make sure your QR codes do not break any laws or contain harmful content.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">4. Not Professional Advice</h3>
        <p>Any tips or information on our site is for general use only. It is not professional advice, so do not rely on it as such.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">5. Third-Party Services</h3>
        <p>We use third-party services (Google Analytics 4, Google Search Console, Google AdSense) to run and improve the site, and some features load libraries, fonts, AI models, or public product data from other third parties (such as Google Fonts, the jsDelivr CDN, Tesseract language data, and the OpenFoodFacts / Open Library databases). The full list, with exact domains and when each is used, is in Section 6 of our <Link href="/privacy/" className="text-primary underline">Privacy Policy</Link>. We do not control these services. Check their policies for details:</p>
        <ul className="list-disc pl-5 mt-3 space-y-2">
          <li><a href="https://policies.google.com/privacy" className="text-primary underline" target="_blank" rel="noopener noreferrer">Google Privacy Policy</a></li>
          <li><a href="https://policies.google.com/terms" className="text-primary underline" target="_blank" rel="noopener noreferrer">Google Terms of Service</a></li>
          <li><a href="https://policies.google.com/technologies/cookies" className="text-primary underline" target="_blank" rel="noopener noreferrer">How Google Uses Cookies</a></li>
        </ul>
        <p className="mt-3">Accessing and using these services through our site is at your own risk. These services may collect data as described in their policies.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">6. Chrome Extension &amp; WordPress Plugin</h3>
        <p>The QREndless <Link href="/chrome-extension/" className="text-primary underline">Chrome extension</Link> and <Link href="/wordpress-plugin/" className="text-primary underline">WordPress plugin</Link> are provided free of charge, &quot;as is&quot;, without any guarantee of perfect functioning on every browser, device, or WordPress setup.</p>
        <ul className="list-disc pl-5 mt-3 space-y-2">
          <li>Always test QR codes created with the extension or plugin before relying on them in production.</li>
          <li>We are not responsible for conflicts between the WordPress plugin and other plugins, themes, or hosting configurations.</li>
          <li>Chrome, WordPress, and WordPress.org are properties of their respective owners; QREndless is not affiliated with or endorsed by Google, the WordPress Foundation, or Automattic.</li>
        </ul>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">7. Site Availability</h3>
        <p>We do not promise the site will always be available or error-free. We may change or stop the site at any time without notice.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">8. We Are Not Liable</h3>
        <p>We are not responsible for any problems from using the site, including lost data, lost profits, or QR codes not working as expected.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">9. Trademarks &amp; Non-Affiliation</h3>
        <p>All product names, service names, logos, and trademarks mentioned on this site (such as WhatsApp, Google, Apple, Microsoft, PayPal, Instagram, Facebook, Zoom, Slack, Shopify, WordPress, and others) are the property of their respective owners. Their use on this site is for identification purposes only — to describe the type of QR code being generated (e.g., a &ldquo;WhatsApp QR&rdquo; creates a QR code that links to WhatsApp).</p>
        <p className="mt-3">QREndless is <strong className="text-foreground">not affiliated with, endorsed by, or officially connected to</strong> any of these companies, brands, or services. We are an independent QR code generator tool. No sponsorship, partnership, or approval is implied by the use of these names.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">10. Changes</h3>
        <p>We may update this Disclaimer at any time. Continued use of the Service after changes constitutes acceptance of the updated Disclaimer.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">11. Questions?</h3>
        <p>Email us at <strong className="text-foreground">hello@qrendless.pro</strong></p>
      </section>
    </div>
  );
}

// ─── Cookie Policy Content ──────────────────────────────────────────────────

export function CookiePolicyContent() {
  return (
    <div className="space-y-6 text-sm sm:text-base font-medium leading-relaxed text-muted-foreground break-words">
      <h1 className="text-foreground font-bold text-2xl sm:text-3xl mb-2">Cookie Policy</h1>
      <p className="text-foreground font-semibold">Last updated: October 28, 2026</p>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">1. What Are Cookies?</h3>
        <p>Cookies are small text files that websites store on your device (computer, phone, or tablet) when you visit. They help the site remember your preferences, keep you safe, and show you relevant content. Some cookies are set by us (first-party), and some are set by other services we use (third-party).</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">2. How We Use Cookies — Consent by Location</h3>
        <p>We use <strong className="text-foreground">Google&apos;s certified Consent Management Platform (CMP)</strong> (Google AdSense — Privacy &amp; messaging) to collect your choices, and <strong className="text-foreground">Google Consent Mode v2</strong> to apply them:</p>

        <div className="mt-4 space-y-3">
          <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200/50 dark:border-emerald-800/50">
            <p className="text-foreground font-semibold text-xs">Outside EU/EEA/UK/Switzerland</p>
            <p className="text-xs mt-1">Your region does not require consent by law, so ads and analytics are granted automatically and you see personalized ads. No consent dialog is shown.</p>
          </div>
          <div className="p-3 rounded-lg bg-blue-50 dark:bg-blue-950/30 border border-blue-200/50 dark:border-blue-800/50">
            <p className="text-foreground font-semibold text-xs">Inside EU/EEA/UK/Switzerland</p>
            <p className="text-xs mt-1">Google shows a consent message and waits for your choice. Only essential functionality runs before you choose. <strong className="text-foreground">Consent</strong> = personalized ads + analytics. <strong className="text-foreground">Do not consent</strong> = non-personalized (or no) ads. <strong className="text-foreground">Manage options</strong> = your granular choice, applied instantly.</p>
          </div>
          <div className="p-3 rounded-lg bg-muted/50 border border-border/30">
            <p className="text-foreground font-semibold text-xs">Regulated US states</p>
            <p className="text-xs mt-1">Google automatically shows a &quot;Do Not Sell or Share My Personal Information&quot; link so you can opt out of the sale or sharing of your personal data.</p>
          </div>
        </div>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">3. Types of Cookies We Use</h3>

        {/* ── Essential Cookies ── */}
        <div className="mt-4">
          <h4 className="text-foreground font-semibold text-sm mb-2">Essential Cookies (Always Active)</h4>
          <p className="text-xs mb-2">These are required for the site to work. You cannot turn them off.</p>
          <div className="overflow-x-auto">
            <table className="w-full text-xs border border-border/30 rounded-lg overflow-hidden">
              <thead>
                <tr className="bg-muted/50">
                  <th className="text-left p-2 text-foreground font-semibold">Cookie</th>
                  <th className="text-left p-2 text-foreground font-semibold">Purpose</th>
                  <th className="text-left p-2 text-foreground font-semibold">Duration</th>
                  <th className="text-left p-2 text-foreground font-semibold">Type</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/20">
                <tr>
                  <td className="p-2 font-mono text-[11px]">qrendless-country</td>
                  <td className="p-2">Caches your general region (country code) so consent behavior matches your location</td>
                  <td className="p-2">30 days</td>
                  <td className="p-2">First-party</td>
                </tr>
                <tr>
                  <td className="p-2 font-mono text-[11px]">FCCDCF, FCNEC (Google)</td>
                  <td className="p-2">Google&apos;s Consent Management Platform stores your consent choices</td>
                  <td className="p-2">Up to 13 months</td>
                  <td className="p-2">Third-party (Google)</td>
                </tr>
                <tr>
                  <td className="p-2 font-mono text-[11px]">Local Storage keys</td>
                  <td className="p-2">Theme choice, QR settings, app mode, legacy consent cache</td>
                  <td className="p-2">Until cleared</td>
                  <td className="p-2">First-party</td>
                </tr>
                <tr>
                  <td className="p-2 font-mono text-[11px]">__cf_bm</td>
                  <td className="p-2">Cloudflare bot protection — keeps the site safe from attacks</td>
                  <td className="p-2">30 minutes</td>
                  <td className="p-2">Third-party (Cloudflare)</td>
                </tr>
                <tr>
                  <td className="p-2 font-mono text-[11px]">Service Worker (sw.js)</td>
                  <td className="p-2">App shell only — enables app installation. It does not cache or store any page content or assets.</td>
                  <td className="p-2">Until updated</td>
                  <td className="p-2">First-party</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* ── Performance / Analytics Cookies ── */}
        <div className="mt-5">
          <h4 className="text-foreground font-semibold text-sm mb-2">Performance Cookies (Optional)</h4>
          <p className="text-xs mb-2">These help us understand how the site is used so we can improve it. They are off by default for EU/EEA/UK/CH visitors until you allow them in Google&apos;s consent message.</p>
          <div className="overflow-x-auto">
            <table className="w-full text-xs border border-border/30 rounded-lg overflow-hidden">
              <thead>
                <tr className="bg-muted/50">
                  <th className="text-left p-2 text-foreground font-semibold">Cookie</th>
                  <th className="text-left p-2 text-foreground font-semibold">Purpose</th>
                  <th className="text-left p-2 text-foreground font-semibold">Duration</th>
                  <th className="text-left p-2 text-foreground font-semibold">Type</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/20">
                <tr>
                  <td className="p-2 font-mono text-[11px]">_ga</td>
                  <td className="p-2">Google Analytics 4 — distinguishes unique visitors for traffic analytics</td>
                  <td className="p-2">2 years</td>
                  <td className="p-2">Third-party (Google)</td>
                </tr>
                <tr>
                  <td className="p-2 font-mono text-[11px]">_ga_*</td>
                  <td className="p-2">Google Analytics 4 — maintains session state and collects engagement metrics (page views, scrolls, downloads, etc.)</td>
                  <td className="p-2">2 years</td>
                  <td className="p-2">Third-party (Google)</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* ── Advertising Cookies ── */}
        <div className="mt-5">
          <h4 className="text-foreground font-semibold text-sm mb-2">Advertising Cookies (Optional)</h4>
          <p className="text-xs mb-2">These are used by Google AdSense to show ads. Their use depends on your consent choice (EU/EEA/UK/CH) or your region&apos;s default (elsewhere) — see Section 2.</p>
          <div className="overflow-x-auto">
            <table className="w-full text-xs border border-border/30 rounded-lg overflow-hidden">
              <thead>
                <tr className="bg-muted/50">
                  <th className="text-left p-2 text-foreground font-semibold">Cookie</th>
                  <th className="text-left p-2 text-foreground font-semibold">Purpose</th>
                  <th className="text-left p-2 text-foreground font-semibold">Duration</th>
                  <th className="text-left p-2 text-foreground font-semibold">Type</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/20">
                <tr>
                  <td className="p-2 font-mono text-[11px]">__gads</td>
                  <td className="p-2">Google AdSense — identifies your browser for ad delivery</td>
                  <td className="p-2">13 months</td>
                  <td className="p-2">Third-party (Google)</td>
                </tr>
                <tr>
                  <td className="p-2 font-mono text-[11px]">__gpi</td>
                  <td className="p-2">Google AdSense — stores ad personalization info</td>
                  <td className="p-2">13 months</td>
                  <td className="p-2">Third-party (Google)</td>
                </tr>
                <tr>
                  <td className="p-2 font-mono text-[11px]">__eoi</td>
                  <td className="p-2">Google AdSense — cookie opt-in status for EU consent</td>
                  <td className="p-2">13 months</td>
                  <td className="p-2">Third-party (Google)</td>
                </tr>
                <tr>
                  <td className="p-2 font-mono text-[11px]">IDE, DSID</td>
                  <td className="p-2">Google DoubleClick — used for ad targeting and measurement</td>
                  <td className="p-2">1–2 years</td>
                  <td className="p-2">Third-party (Google)</td>
                </tr>
                <tr>
                  <td className="p-2 font-mono text-[11px]">NID</td>
                  <td className="p-2">Google — stores user preferences for ad serving</td>
                  <td className="p-2">6 months</td>
                  <td className="p-2">Third-party (Google)</td>
                </tr>
                <tr>
                  <td className="p-2 font-mono text-[11px]">1P_JAR</td>
                  <td className="p-2">Google — rolls cookies into monthly buckets for analytics</td>
                  <td className="p-2">1 month</td>
                  <td className="p-2">Third-party (Google)</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="text-xs mt-2">For a full list of Google ad cookies, see <a href="https://policies.google.com/technologies/cookies" className="text-primary underline" target="_blank" rel="noopener noreferrer">How Google Uses Cookies →</a>.</p>
        </div>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">4. Non-Personalized Ads (NPA)</h3>
        <p>If you are in the EU/EEA/UK/CH and you reject advertising cookies, we serve <strong className="text-foreground">non-personalized ads</strong> instead. These ads are based on the content of the page you are viewing, not on your browsing history or personal profile. No tracking cookies are used for NPA ads. <a href="https://policies.google.com/technologies/ads" className="text-primary underline" target="_blank" rel="noopener noreferrer">Learn more about Google NPA →</a></p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">5. How to Control Cookies</h3>
        <p>You have several options to control or delete cookies:</p>
        <ul className="list-disc pl-5 mt-3 space-y-2">
          <li><strong className="text-foreground">Google&apos;s consent message:</strong> Visitors from the EU/EEA/UK/CH can Consent, Do not consent, or Manage options when the message appears</li>
          <li><strong className="text-foreground">Privacy Options link:</strong> Click &quot;Privacy Options&quot; in the footer anytime to reopen Google&apos;s consent message and change your preferences (EU/EEA/UK/CH)</li>
          <li><strong className="text-foreground">US state opt-out:</strong> Visitors in regulated US states can use the &quot;Do Not Sell or Share My Personal Information&quot; link shown automatically by Google</li>
          <li><strong className="text-foreground">Browser settings:</strong> Most browsers let you block or delete cookies in their settings</li>
          <li><strong className="text-foreground">Google Ads Settings:</strong> <a href="https://www.google.com/settings/ads" className="text-primary underline" target="_blank" rel="noopener noreferrer">Control your ad personalization</a></li>
          <li><strong className="text-foreground">Network Advertising Initiative:</strong> <a href="https://www.networkadvertising.org/choices/" className="text-primary underline" target="_blank" rel="noopener noreferrer">Opt out of interest-based ads</a></li>
          <li><strong className="text-foreground">Digital Advertising Alliance:</strong> <a href="https://www.aboutads.info/choices/" className="text-primary underline" target="_blank" rel="noopener noreferrer">Another opt-out option</a></li>
        </ul>
        <p className="mt-3">Note: Blocking all cookies may affect how some parts of the site work.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">6. Consent Withdrawal</h3>
        <p>Under GDPR, you can withdraw your consent at any time — it should be as easy as giving it. To change your cookie preferences after your initial choice:</p>
        <ul className="list-disc pl-5 mt-3 space-y-2">
          <li>Click the <strong className="text-foreground">Privacy Options</strong> link in the page footer — Google&apos;s consent message reopens so you can change or withdraw your choice</li>
          <li>Or clear your browser&apos;s cookies and storage for this site and reload the page — the consent message will appear again</li>
        </ul>
        <p className="mt-3">When you withdraw consent, Google Consent Mode applies it immediately: no new advertising or analytics cookies are set, and non-personalized ads (or no ads) apply.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">7. Do Not Track</h3>
        <p>If your browser sends a Do Not Track (DNT) or Global Privacy Control (GPC) signal, we honor it: GPC keeps ad and analytics signals denied regardless of region (see Section 2). Third-party services like Google AdSense may not recognize DNT — you should use their opt-out tools listed above for full control.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">8. Chrome Extension &amp; WordPress Plugin — No Cookies</h3>
        <p>The QREndless <Link href="/chrome-extension/" className="text-primary underline">Chrome extension</Link> and <Link href="/wordpress-plugin/" className="text-primary underline">WordPress plugin</Link> do <strong className="text-foreground">not</strong> set any cookies and do not include analytics or advertising. The extension saves your settings in your browser&apos;s local storage; the plugin saves settings in your own WordPress database. Neither product sends data to us.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">9. Changes to This Policy</h3>
        <p>We may update this Cookie Policy from time to time. We will always show the latest date at the top. If we add new cookies, we will ask for your consent again (if you are in the EU).</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">10. Questions?</h3>
        <p>Email us at <strong className="text-foreground">hello@qrendless.pro</strong> or visit our <Link href="/privacy/" className="text-primary underline">Privacy Policy</Link> for more details.</p>
      </section>
    </div>
  );
}

// ─── Contact Page Content ───────────────────────────────────────────────────

interface ContactUsContentProps {
  contactForm: React.ReactNode;
}

export function ContactUsContent({ contactForm }: ContactUsContentProps) {
  const faqs = [
    { q: 'QR Code not generating?', a: 'Check that your input data is valid and within the character limit for the selected QR type. URL-type QR codes hold up to 2,953 bytes, so very long URLs may not fit. If your data is too long, try shortening it or using a URL shortener first.' },
    { q: 'Scanner not detecting codes?', a: 'Ensure good lighting and a clear, unobstructed view of the QR code. High-resolution codes scan more reliably. If scanning from a screen, increase the QR code size and avoid glare. Our scanner supports 13+ barcode formats including QR, EAN-13, UPC-A, Code 128, Data Matrix, Aztec, and PDF417.' },
    { q: 'Bulk download issues?', a: 'Large batches (100+) may take a few moments. Each QR is generated individually for quality. If your download doesn\'t start, check your browser\'s download settings and popup blocker. Bulk exports are available as Grid PDFs for printing and ZIP archives for digital use.' },
    { q: 'Customize tool not saving?', a: 'Your settings are auto-saved locally using browser storage. If you cleared browser data or are using incognito mode, settings may need to be reconfigured. Customized designs (colors, logos, frames) are saved per session and can be re-applied anytime.' },
    { q: 'Decoder showing wrong data?', a: 'Some QR codes use custom encoding or encryption. Our decoder extracts raw data and attempts to parse common formats (vCard, WiFi, UPI, URL). If parsing fails, you can view the raw byte content in the "Raw Text" export format.' },
    { q: 'Enhancer not improving quality?', a: 'For best results, the input image should be at least 100×100 pixels. Extremely blurry or damaged QR codes may need error correction boosting before upscaling. Try increasing the error correction level to H (30%) first, then upscale to your target resolution.' },
    { q: 'Chrome extension or WordPress plugin issue?', a: 'For the Chrome extension, remove it and re-load it via chrome://extensions/ (Developer mode → Load unpacked). For the WordPress plugin, deactivate and re-activate it, then clear any caching plugin. Still stuck? Mention your browser version or WordPress version in your message and we will help.' },
  ];

  const helpItems = [
    { title: 'Technical issues', desc: 'If a tool isn\'t working as expected, describe the steps you took and what happened. Include your browser name and version if possible.' },
    { title: 'Feature requests', desc: 'We\'re always improving QREndless. Let us know what QR code types, export formats, or features you\'d like to see added.' },
    { title: 'Bug reports', desc: 'Found something broken? Tell us the page URL, what you expected to happen, and what actually happened. Screenshots help too.' },
    { title: 'Business inquiries', desc: 'Questions about using QREndless for your organization, custom deployments, or partnership opportunities.' },
    { title: 'Extension & plugin support', desc: 'Issues with the Chrome extension or WordPress plugin? Tell us the product version, your browser or WordPress version, and what went wrong.' },
  ];

  return (
    /* WAVE text design (FONT_LOCK/COLOR_LOCK parity, token-mapped) —
       original content text 100% verbatim, design-only pass. */
    <div className="space-y-8 sm:space-y-10 text-sm sm:text-base font-medium leading-relaxed text-muted-foreground break-words">
      {/* ─── WAVE lead copy (original hero sentence, verbatim) ─── */}
      <p className="text-sm min-[380px]:text-base md:text-lg font-medium leading-relaxed text-muted-foreground max-w-3xl">
        We&apos;re here to help. Whether you have a question about our QR code tools, need technical support, or want to report a bug — our team is ready to assist.
      </p>

      {/* ─── Quick Answers — FAQ Accordion ─── */}
      <div>
        <h3 className="text-2xl sm:text-3xl font-black uppercase tracking-tighter text-foreground leading-tight break-words mb-4 sm:mb-6">Quick Answers</h3>
        <Accordion type="single" collapsible className="space-y-2">
          {faqs.map((faq, idx) => (
            <AccordionItem
              key={idx}
              value={`faq-${idx}`}
              className="bg-card border border-border rounded-2xl shadow-sm px-4 sm:px-5 data-[state=open]:shadow-md transition-shadow"
            >
              <AccordionTrigger className="text-left text-sm sm:text-base font-medium text-foreground hover:no-underline py-4">
                {faq.q}
              </AccordionTrigger>
              <AccordionContent className="text-sm text-muted-foreground leading-relaxed pb-4">
                {faq.a}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>

      {/* ─── What We Can Help With — WAVE sub-card grid ─── */}
      <div>
        <h3 className="text-2xl sm:text-3xl font-black uppercase tracking-tighter text-foreground leading-tight break-words mb-4 sm:mb-6">What We Can Help With</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {helpItems.map((item) => (
            <div key={item.title} className="rounded-2xl bg-muted/50 border border-border p-5 min-w-0">
              <p className="text-xs font-black uppercase tracking-tight text-foreground break-words mb-1.5">
                {item.title}
              </p>
              <p className="text-xs sm:text-sm font-medium text-muted-foreground leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
        <div className="mt-4 rounded-2xl bg-primary-50 dark:bg-primary-900/30 border border-primary-100 dark:border-primary-800 p-4 sm:p-5 text-center">
          <p className="text-xs sm:text-sm text-muted-foreground">
            <strong className="text-foreground">Privacy &amp; data:</strong> Questions about how we handle your data. Your QR data is never uploaded — the tools run entirely in your browser. Full details in our <Link href="/privacy/" className="text-primary-600 dark:text-primary-400 underline underline-offset-4">Privacy Policy</Link>.
          </p>
        </div>
      </div>

      {/* ─── Other Ways to Reach Us — WAVE metadata cards ─── */}
      <dl className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {[
          { label: 'Email', value: 'hello@qrendless.pro', href: 'mailto:hello@qrendless.pro' },
          { label: 'Response time', value: 'Within 48 hours' },
          { label: 'Languages', value: 'English' },
          { label: 'Support hours', value: 'Mon–Fri, 9–6 IST' },
        ].map((info) => (
          <div key={info.label} className="bg-card rounded-2xl sm:rounded-3xl border border-border p-4 sm:p-6 shadow-sm min-w-0">
            <dt className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60 mb-1.5">{info.label}</dt>
            <dd className={`text-sm font-black tracking-tight text-foreground ${info.href ? 'break-all' : 'break-words'}`}>
              {info.href ? (
                <Link href={info.href} className="text-primary-600 dark:text-primary-400 hover:underline underline-offset-4">{info.value}</Link>
              ) : (
                info.value
              )}
            </dd>
          </div>
        ))}
      </dl>

      {/* ─── Before You Write — WAVE section card ─── */}
      <div className="bg-card rounded-3xl border border-border p-6 sm:p-8 shadow-sm min-w-0">
        <h3 className="text-xl sm:text-2xl font-black uppercase tracking-tighter text-foreground leading-tight break-words mb-4">Before You Write</h3>
        <div className="space-y-1.5">
          <p className="flex items-start gap-2"><span className="text-primary shrink-0 mt-0.5">•</span> Check the Quick Answers above — your question may already be answered.</p>
          <p className="flex items-start gap-2"><span className="text-primary shrink-0 mt-0.5">•</span> Try refreshing the page or clearing your browser cache — many issues resolve with a fresh load.</p>
          <p className="flex items-start gap-2"><span className="text-primary shrink-0 mt-0.5">•</span> Make sure you&apos;re using a modern browser (Chrome, Firefox, Safari, Edge) — QREndless works best on the latest versions.</p>
          <p className="flex items-start gap-2"><span className="text-primary shrink-0 mt-0.5">•</span> If you installed QREndless as an app (PWA), make sure you have an internet connection and open the site once — the installed app always loads the newest version from the network.</p>
        </div>
      </div>

      {contactForm}
    </div>
  );
}
