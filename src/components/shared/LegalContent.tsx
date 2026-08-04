'use client';

import {
  QrCode,
  Shield,
  Lock,
  Mail,
} from 'lucide-react';

// ─── Types & Constants ───────────────────────────────────────────────────

export type LegalPage =
  | 'privacy'
  | 'terms'
  | 'about'
  | 'disclaimer'
  | 'contact';

export const LEGAL_TITLES: Record<LegalPage, string> = {
  privacy: 'Privacy Policy',
  terms: 'Terms of Service',
  about: 'About Us',
  disclaimer: 'Disclaimer',
  contact: 'Contact Us',
};

export const LEGAL_ICONS: Record<LegalPage, React.ElementType> = {
  privacy: Lock,
  terms: Shield,
  about: QrCode,
  disclaimer: Shield,
  contact: Mail,
};

// ─── Legal Page Content Components ───────────────────────────────────────

export function PrivacyPolicyContent() {
  return (
    <div className="space-y-6 text-sm text-muted-foreground leading-relaxed">
      <p className="text-foreground font-semibold">Last updated: March 5, 2026</p>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">1. Introduction</h3>
        <p>Welcome to QREndlessPro (&quot;we,&quot; &quot;our,&quot; or &quot;us&quot;). We are committed to protecting your privacy. This Privacy Policy explains how we handle information when you use our website and services at QREndlessPro (the &quot;Service&quot;).</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">2. Data Collection</h3>
        <p>QREndlessPro is a 100% browser-based application. All QR code generation, customization, scanning, and processing happens entirely within your web browser. We do <strong className="text-foreground">not</strong> collect, store, transmit, or process any of your QR code data on our servers.</p>
        <ul className="list-disc pl-5 mt-3 space-y-2">
          <li>We do not collect QR code content or data you enter into the tools</li>
          <li>We do not track your usage patterns or behavior beyond privacy-first Cloudflare Analytics (see Section 5)</li>
          <li>We use essential local storage for site functionality</li>
          <li>For visitors outside the EU/EEA/UK/Switzerland, we may serve personalized ads through Google AdSense. For EU/EEA/UK/CH visitors, we only serve non-personalized ads unless you explicitly consent (see Section 6)</li>
        </ul>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">2a. Contact Form Data</h3>
        <p>If you choose to contact us through our Contact Form, we collect the following information voluntarily provided by you:</p>
        <ul className="list-disc pl-5 mt-3 space-y-2">
          <li><strong className="text-foreground">Name:</strong> To address you in our response</li>
          <li><strong className="text-foreground">Email address:</strong> To reply to your inquiry</li>
          <li><strong className="text-foreground">Message:</strong> Your question, feedback, or support request</li>
        </ul>
        <p className="mt-3">This data is stored securely in our Cloudflare D1 database and is used solely to respond to your inquiry. We retain contact submissions for up to 90 days, after which they are automatically deleted. We do not use contact form data for marketing, profiling, or any purpose other than responding to your message. Submission is entirely voluntary — if you prefer not to share this data, you may email us directly at <strong className="text-foreground">hello@qrendless.pro</strong> instead.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">3. Browser-Only Processing</h3>
        <p>Our Service operates entirely client-side. This means:</p>
        <p>All QR code generation, customization (61 dot styles, 46 finder patterns, 25 frames), bulk generation (up to 5,000 codes), scanning (camera and image processing), decoding (9 code format conversion), and enhancement (4K/8K upscaling) happens entirely within your browser.</p>
        <ul className="list-disc pl-5 mt-3 space-y-2">
          <li>All QR codes are generated in your browser using JavaScript</li>
          <li>Uploaded images for scanning are processed locally and never sent to a server</li>
          <li>CSV files for bulk generation stay on your device</li>
          <li>Downloaded QR codes are created locally and never pass through our servers</li>
          <li>Session data is stored only in your browser&apos;s memory and cleared when you leave</li>
        </ul>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">4. Local Storage</h3>
        <p>We use your browser&apos;s local storage and session storage solely to maintain your preferences and session state (such as theme preference and current work state). This data never leaves your device and can be cleared at any time through your browser settings.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">5. Third-Party Services</h3>
        <p>Our website uses certain third-party services to operate, analyze traffic, and display advertisements. These services may collect information sent by your browser as part of a web page request, such as cookies or your IP address. We do not control the data collected by these third-party services.</p>
        <div className="mt-3 space-y-3">
          <div className="p-3 rounded-lg bg-muted/50 border border-border/30">
            <p className="text-foreground font-semibold text-xs">Cloudflare Analytics</p>
            <p className="text-xs mt-1">We use Cloudflare Analytics to monitor website traffic, performance, and security. Cloudflare collects aggregated, anonymized data such as page views, bandwidth, and threat analytics. Cloudflare does not use tracking cookies for analytics — it uses privacy-first, server-side analytics that do not track individual users across sites. <a href="https://www.cloudflare.com/privacypolicy/" className="text-primary underline" target="_blank" rel="noopener noreferrer">Cloudflare Privacy Policy</a></p>
          </div>
          <div className="p-3 rounded-lg bg-muted/50 border border-border/30">
            <p className="text-foreground font-semibold text-xs">Google Search Console</p>
            <p className="text-xs mt-1">We use Google Search Console to monitor and maintain our site&apos;s presence in Google Search results. It helps us understand how Google indexes our pages and identify technical issues. Google may collect your IP address and browser data when you visit our site for this purpose. <a href="https://policies.google.com/privacy" className="text-primary underline" target="_blank" rel="noopener noreferrer">Google Privacy Policy</a></p>
          </div>
          <div className="p-3 rounded-lg bg-muted/50 border border-border/30">
            <p className="text-foreground font-semibold text-xs">Google AdSense (Geo-Targeted)</p>
            <p className="text-xs mt-1">We use Google AdSense to display advertisements that support our free service. For visitors outside the EU/EEA/UK/Switzerland, we serve personalized ads based on browsing context. For EU/EEA/UK/CH visitors, we serve non-personalized ads unless you consent to advertising cookies via our cookie banner. See Section 6 for full details. <a href="https://policies.google.com/privacy" className="text-primary underline" target="_blank" rel="noopener noreferrer">Google Privacy Policy</a></p>
          </div>
        </div>
        <p className="mt-3">Our website may also contain links to other third-party websites or services. We are not responsible for the privacy practices of these external sites. We encourage you to review their privacy policies before providing any personal information.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">6. Advertising &amp; Cookie Consent (Geo-Targeted)</h3>
        <p>To support our free service, we display advertisements through Google AdSense. We use a <strong className="text-foreground">geo-targeted cookie consent</strong> approach — the same method used by major tool websites like iLovePDF and Smallpdf:</p>
        <ul className="list-disc pl-5 mt-3 space-y-2">
          <li><strong className="text-foreground">Non-EU/EEA/UK/CH visitors:</strong> We serve personalized ads based on your browsing context. No cookie consent banner is shown because your region does not require it under law</li>
          <li><strong className="text-foreground">EU/EEA/UK/CH visitors — Accept:</strong> If you consent to advertising cookies, we serve personalized ads for a more relevant experience</li>
          <li><strong className="text-foreground">EU/EEA/UK/CH visitors — Reject:</strong> If you reject advertising cookies, we serve non-personalized ads (NPA) that are contextual only — no tracking cookies, no user profiling, based on page content only</li>
        </ul>
        <p className="mt-3">This approach is fully GDPR/ePrivacy compliant. Non-EU regions (India, US, etc.) do not require cookie consent for personalized advertising. EU regions require consent, which we obtain via our cookie banner. <a href="https://support.google.com/adsense/answer/7670384" className="text-primary underline" target="_blank" rel="noopener noreferrer">Google AdSense NPA Guide</a></p>
        <p className="mt-2">If you wish to opt out of personalized advertising, you can visit:</p>
        <ul className="list-disc pl-5 mt-2 space-y-1">
          <li>Google Ads Settings: <a href="https://www.google.com/settings/ads" className="text-primary underline" target="_blank" rel="noopener noreferrer">https://www.google.com/settings/ads</a></li>
          <li>Network Advertising Initiative: <a href="http://www.networkadvertising.org/choices/" className="text-primary underline" target="_blank" rel="noopener noreferrer">http://www.networkadvertising.org/choices/</a></li>
          <li>Digital Advertising Alliance: <a href="http://www.aboutads.info/choices/" className="text-primary underline" target="_blank" rel="noopener noreferrer">http://www.aboutads.info/choices/</a></li>
        </ul>
        <p className="mt-3">AdSense ads are served by Google based on their own policies. For more information, see <a href="https://policies.google.com/privacy" className="text-primary underline" target="_blank" rel="noopener noreferrer">Google&apos;s Privacy Policy</a>.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">7. Third-Party Services &amp; Your Rights</h3>
        <p>The third-party services we use (Cloudflare Analytics, Google Search Console, Google AdSense) each have their own privacy policies. Under applicable data protection laws (including GDPR), you have the following rights:</p>
        <ul className="list-disc pl-5 mt-3 space-y-2">
          <li><strong className="text-foreground">Right to Access:</strong> You can request information about the personal data these services process about you</li>
          <li><strong className="text-foreground">Right to Erasure:</strong> You can request deletion of your personal data</li>
          <li><strong className="text-foreground">Right to Object:</strong> You can object to processing of your data for advertising purposes</li>
          <li><strong className="text-foreground">Right to Data Portability:</strong> You can request a copy of your data in a machine-readable format</li>
        </ul>
        <p className="mt-3">To exercise these rights for Google services, visit <a href="https://myaccount.google.com/" className="text-primary underline" target="_blank" rel="noopener noreferrer">your Google Account settings</a> or Google&apos;s <a href="https://policies.google.com/privacy/partners" className="text-primary underline" target="_blank" rel="noopener noreferrer">Privacy Controls</a>. For Cloudflare, visit <a href="https://www.cloudflare.com/privacypolicy/" className="text-primary underline" target="_blank" rel="noopener noreferrer">Cloudflare Privacy Policy</a>. You can opt out of Google advertising through the options listed in Section 6.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">8. Children&apos;s Privacy</h3>
        <p>Our Service is suitable for users of all ages. We do not knowingly collect personal information from children under 13. Google&apos;s advertising services are not directed at children under 13, and we do not allow Google to personalize ads for users we know are under 13. No parental consent is required to use our Service.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">9. Data Retention &amp; Transfers</h3>
        <p>Google services may store data on servers located outside your country of residence. Google adheres to appropriate data transfer frameworks (such as EU-US Data Privacy Framework). For details on how Google handles data transfers, see <a href="https://policies.google.com/privacy/frameworks" className="text-primary underline" target="_blank" rel="noopener noreferrer">Google&apos;s Data Transfer Frameworks</a>.</p>
        <p className="mt-2">We do not maintain any server-side database for QR code data — all QR processing happens in your browser. Contact form submissions are stored in Cloudflare D1 as described in Section 2a.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">10. Security</h3>
        <p>While no method of transmission over the Internet is 100% secure, we take pride in our zero-data architecture. Your QR code data never leaves your device — no data is ever transmitted to our servers. Google services use encryption and security measures as described in their respective policies.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">11. Changes to This Policy</h3>
        <p>We may update this Privacy Policy from time to time. Changes will be posted on this page with an updated revision date. Your continued use of the Service after changes constitutes acceptance of the updated policy.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">12. Contact Us</h3>
        <p>If you have questions about this Privacy Policy or your data rights, please contact us at <strong className="text-foreground">hello@qrendless.pro</strong></p>
        <p className="mt-2">For Google-specific privacy concerns, you can also contact Google directly at <a href="https://support.google.com/policies/" className="text-primary underline" target="_blank" rel="noopener noreferrer">Google Privacy Support</a>.</p>
      </section>
    </div>
  );
}

export function TermsOfServiceContent() {
  return (
    <div className="space-y-6 text-sm text-muted-foreground leading-relaxed">
      <p className="text-foreground font-semibold">Last updated: March 5, 2026</p>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">1. Acceptance of Terms</h3>
        <p>By accessing and using QREndlessPro (the &quot;Service&quot;), you agree to be bound by these Terms of Service. If you do not agree with any part of these terms, please do not use the Service.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">2. Description of Service</h3>
        <p>QREndlessPro is a free, browser-based QR code generation platform that allows users to create, customize, scan, and manage QR codes entirely within their web browser. The Service supports 1,469+ QR code types across 38 categories including URL, WiFi, Payment, vCard, and many more. We provide 6 free tools — Generator (1,469+ types), Bulk QR (up to 5,000 codes), Customize (61 dot styles, 46 finder patterns, 25 frames), Scanner (13+ barcode formats), Decoder (9 code formats), and Enhancer (4K/8K upscale). Download in 7 formats: PNG, SVG, PDF, JPG, WebP, EPS, Transparent PNG.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">3. Free to Use</h3>
        <p>QREndlessPro is completely free to use. There are no hidden charges, premium tiers, or subscription requirements. All features are available to all users at no cost.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">4. User Responsibilities</h3>
        <p>When using our Service, you agree to:</p>
        <ul className="list-disc pl-5 mt-3 space-y-2">
          <li>Not use the Service for any illegal or unauthorized purpose</li>
          <li>Not generate QR codes that contain malware, phishing links, or harmful content</li>
          <li>Not attempt to interfere with or disrupt the Service&apos;s functionality</li>
          <li>Comply with all applicable local, state, national, and international laws</li>
          <li>Not use QR codes generated to mislead, defraud, or harm others</li>
          <li>Respect intellectual property rights of others</li>
        </ul>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">5. Intellectual Property</h3>
        <p>QR codes you generate using our Service belong to you. You retain full ownership and rights to all QR codes you create. QREndlessPro does not claim any ownership over your generated QR codes or the data they contain.</p>
        <p className="mt-2">The QREndlessPro name, logo, website design, and source code are protected by intellectual property laws and belong to QREndlessPro.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">6. No Warranty</h3>
        <p>The Service is provided &quot;as is&quot; and &quot;as available&quot; without warranties of any kind, either express or implied. We do not guarantee that:</p>
        <ul className="list-disc pl-5 mt-3 space-y-2">
          <li>The Service will be uninterrupted or error-free</li>
          <li>Generated QR codes will be scannable by all devices</li>
          <li>The results obtained from the Service will be accurate or reliable</li>
          <li>Any defects in the Service will be corrected</li>
        </ul>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">7. Limitation of Liability</h3>
        <p>In no event shall QREndlessPro be liable for any indirect, incidental, special, consequential, or punitive damages arising out of your use of the Service. This includes, but is not limited to, damages for loss of profits, data, or other intangible losses.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">8. Third-Party Services</h3>
        <p>Our Service uses the following third-party services to operate and improve:</p>
        <ul className="list-disc pl-5 mt-3 space-y-2">
          <li><strong className="text-foreground">Cloudflare Analytics:</strong> Privacy-first, server-side analytics to monitor traffic, performance, and security (no tracking cookies)</li>
          <li><strong className="text-foreground">Google Search Console:</strong> To monitor our site&apos;s indexing and search performance</li>
          <li><strong className="text-foreground">Google AdSense (Geo-Targeted):</strong> To display advertisements that support our free service. Personalized ads for non-EU visitors, non-personalized for EU visitors who reject cookies</li>
        </ul>
        <p className="mt-3">Cloudflare is governed by <a href="https://www.cloudflare.com/privacypolicy/" className="text-primary underline" target="_blank" rel="noopener noreferrer">Cloudflare&apos;s Privacy Policy</a>. Google services are governed by <a href="https://policies.google.com/privacy" className="text-primary underline" target="_blank" rel="noopener noreferrer">Google&apos;s Privacy Policy</a>. By using our Service, you also agree to these services&apos; applicable terms.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">9. Modifications</h3>
        <p>We reserve the right to modify these Terms at any time. Changes will be effective immediately upon posting. Your continued use of the Service after modifications constitutes acceptance of the revised Terms.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">10. Termination</h3>
        <p>You may stop using the Service at any time. We reserve the right to modify or discontinue the Service at any time without notice. Since no accounts are required, there is nothing to terminate.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">11. Governing Law</h3>
        <p>These Terms are governed by the laws of India. This means:</p>
        <ul className="list-disc pl-5 mt-3 space-y-2">
          <li>Indian law applies to these Terms, regardless of where you are located</li>
          <li>If any dispute arises, we encourage you to contact us first at <strong className="text-foreground">hello@qrendless.pro</strong> — we will try to resolve it informally</li>
          <li>If a dispute cannot be resolved informally, it will be handled under Indian law in the courts of India</li>
        </ul>
        <p className="mt-3">This applies because QREndlessPro is operated from India by Digital Tools Inc.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">12. Contact</h3>
        <p>For questions about these Terms, please contact us at <strong className="text-foreground">hello@qrendless.pro</strong></p>
      </section>
    </div>
  );
}

export function AboutUsContent() {
  return (
    <div className="space-y-6 text-sm text-muted-foreground leading-relaxed">
      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">Who We Are</h3>
        <p>QREndlessPro is a free, browser-based QR code toolkit designed for individuals, businesses, and developers who need a reliable, privacy-respecting way to create, customize, scan, decode, and enhance QR codes — all 100% free, no sign-up, no watermarks.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">Our Mission</h3>
        <p>We believe powerful tools should be free and accessible to everyone. Our mission is to provide the most comprehensive, privacy-first QR code platform on the web — 1,469+ QR types, 6 free tools, 7 export formats — without compromises, without data collection, without server processing.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">What Makes Us Different</h3>
        <ul className="list-disc pl-5 space-y-2">
          <li><strong className="text-foreground">1,469+ QR Types:</strong> The largest QR code type library available, covering everything from URLs and WiFi to UPI payments, vCards, geo location, and 38 specialized categories.</li>
          <li><strong className="text-foreground">6 Free Tools:</strong> Generator, Bulk QR (up to 5,000 codes), Customize, Scanner, Decoder (9 code formats), and Enhancer (4K/8K upscale) — all in one platform.</li>
          <li><strong className="text-foreground">Premium Customization:</strong> 61 dot styles, 46 finder/eye patterns, 25 frame templates, gradient colors (linear, radial, conic), logo overlay with Smart ECC H, and Scannability Score (0–100%).</li>
          <li><strong className="text-foreground">7 Export Formats:</strong> PNG, SVG, PDF, JPG, WebP, EPS, and Transparent PNG. Download all formats as ZIP in one click.</li>
          <li><strong className="text-foreground">100% Browser-Based:</strong> All processing happens in your browser. No data ever leaves your device. Zero server processing means zero privacy risks.</li>
          <li><strong className="text-foreground">No Signup Required:</strong> Just visit and start creating. No accounts, no emails, no tracking, no watermarks.</li>
          <li><strong className="text-foreground">Free Forever:</strong> No premium tiers, no hidden charges, no feature gates. Everything is free.</li>
        </ul>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">Our 6 Free Tools</h3>
        <div className="grid grid-cols-2 gap-3">
          {[
            { name: 'QR Generator', desc: 'Create any of 1,469+ QR code types across 38 categories with real-time preview and smart forms' },
            { name: 'Bulk QR', desc: 'Generate up to 5,000 QR codes at once from CSV import, Power Paste, and UTM Sequencer' },
            { name: 'Customize', desc: 'Design with 61 dot styles, 46 finder patterns, 25 frames, gradient colors, and logo overlay' },
            { name: 'Scanner', desc: 'Scan QR codes & barcodes from camera or images with triple-engine decoding (13+ formats)' },
            { name: 'Decoder', desc: 'Decode any QR/barcode to 9 code formats: JSON, Python, JavaScript, SVG, HTML, CSS, Markdown, Base64, Raw' },
            { name: 'Enhancer', desc: 'Fix blurry QR codes, upscale to 4K/8K resolution, repair damaged codes with ECC Level H' },
          ].map((tool) => (
            <div key={tool.name} className="p-3 rounded-lg bg-muted/50 border border-border/30">
              <p className="text-foreground font-semibold text-xs">{tool.name}</p>
              <p className="text-[10px] text-muted-foreground/70 mt-0.5">{tool.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">Export Formats</h3>
        <p>Every QR code can be downloaded in 7 formats: <strong className="text-foreground">PNG</strong>, <strong className="text-foreground">SVG</strong>, <strong className="text-foreground">PDF</strong>, <strong className="text-foreground">JPG</strong>, <strong className="text-foreground">WebP</strong>, <strong className="text-foreground">EPS</strong>, and <strong className="text-foreground">Transparent PNG</strong>. Bulk QR codes can also be exported as print-ready Grid PDFs (3×3, 4×4, 5×5 layouts) or ZIP archives.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">Privacy Commitment</h3>
        <p>We built QREndlessPro with a privacy-first architecture. Unlike other QR code generators that process data on their servers, our entire application runs in your browser. All QR code generation, customization, bulk processing, scanning, decoding, and enhancement happens locally — your data never leaves your device. We literally cannot see your data — and that&apos;s by design.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">Contact Us</h3>
        <p>Have questions, suggestions, or feedback? We&apos;d love to hear from you at <strong className="text-foreground">hello@qrendless.pro</strong></p>
      </section>
    </div>
  );
}



export function DisclaimerContent() {
  return (
    <div className="space-y-6 text-sm text-muted-foreground leading-relaxed">
      <p className="text-foreground font-semibold">Last updated: March 5, 2026</p>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">1. General Disclaimer</h3>
        <p>The information and tools provided by QREndlessPro are for general informational and utility purposes only. While we strive to provide accurate and functional QR code generation services, we make no representations or warranties of any kind, express or implied, about the completeness, accuracy, reliability, or suitability of the Service.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">2. QR Code Scannability</h3>
        <p>While we use industry-standard QR code generation algorithms, the scannability of generated QR codes may vary depending on:</p>
        <ul className="list-disc pl-5 mt-3 space-y-2">
          <li>The scanning device and application used</li>
          <li>Customization level (highly customized QR codes may scan less reliably)</li>
          <li>Print quality and size</li>
          <li>Environmental conditions (lighting, angle, etc.)</li>
          <li>The amount of data encoded</li>
        </ul>
        <p className="mt-3">We recommend always testing your QR codes before distributing them.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">3. Content Responsibility</h3>
        <p>Users are solely responsible for the content encoded in QR codes generated using our Service. QREndlessPro does not endorse, verify, or take responsibility for any content encoded in QR codes. Users must ensure their QR codes comply with applicable laws and do not contain harmful, misleading, or illegal content.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">4. No Professional Advice</h3>
        <p>The Service does not provide professional advice of any kind. Information related to QR code best practices, use cases, or technical specifications is provided for informational purposes only and should not be relied upon as professional advice.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">5. Third-Party Services</h3>
        <p>Our website uses third-party services (Cloudflare Analytics, Google Search Console, Google AdSense with geo-targeted consent) to operate and improve. We do not control these third-party services and are not responsible for their availability, accuracy, or content. These services are governed by their respective policies:</p>
        <ul className="list-disc pl-5 mt-3 space-y-2">
          <li><a href="https://www.cloudflare.com/privacypolicy/" className="text-primary underline" target="_blank" rel="noopener noreferrer">Cloudflare Privacy Policy</a></li>
          <li><a href="https://policies.google.com/privacy" className="text-primary underline" target="_blank" rel="noopener noreferrer">Google Privacy Policy</a></li>
          <li><a href="https://policies.google.com/terms" className="text-primary underline" target="_blank" rel="noopener noreferrer">Google Terms of Service</a></li>
          <li><a href="https://policies.google.com/technologies/cookies" className="text-primary underline" target="_blank" rel="noopener noreferrer">How Google Uses Cookies</a></li>
        </ul>
        <p className="mt-3">Accessing and using these services through our site is at your own risk. These services may collect data as described in their policies.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">6. Service Availability</h3>
        <p>We do not guarantee uninterrupted or error-free operation of the Service. We reserve the right to modify, suspend, or discontinue any part of the Service at any time without notice.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">7. Limitation of Liability</h3>
        <p>To the fullest extent permitted by law, QREndlessPro shall not be liable for any direct, indirect, incidental, special, consequential, or punitive damages arising from your use of the Service, including but not limited to:</p>
        <ul className="list-disc pl-5 mt-3 space-y-2">
          <li>Loss of data or profits</li>
          <li>Business interruption</li>
          <li>Failure of QR codes to function as expected</li>
          <li>Any unauthorized access to or alteration of your data</li>
        </ul>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">8. Changes</h3>
        <p>We may update this Disclaimer at any time. Continued use of the Service after changes constitutes acceptance of the updated Disclaimer.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">9. Contact</h3>
        <p>Questions about this Disclaimer? Contact us at <strong className="text-foreground">hello@qrendless.pro</strong></p>
      </section>
    </div>
  );
}

// ─── Contact Page Content ───────────────────────────────────────────────────

interface ContactUsContentProps {
  contactForm: React.ReactNode;
}

export function ContactUsContent({ contactForm }: ContactUsContentProps) {
  return (
    <div className="space-y-6 text-sm text-muted-foreground leading-relaxed">
      <div className="flex items-center gap-2">
        <Mail className="h-5 w-5 text-primary shrink-0" />
        <h2 className="text-foreground font-bold text-xl">Contact Us</h2>
      </div>

      <p className="text-foreground/80">We&apos;re here to help. Whether you have a question about our QR code tools, need technical support, or want to report a bug — our team is ready to assist.</p>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">Quick Answers</h3>
        <div className="space-y-2">
          <p><strong className="text-foreground">QR Code not generating?</strong> Check that your input data is valid and within the character limit for the selected QR type.</p>
          <p><strong className="text-foreground">Scanner not detecting codes?</strong> Ensure good lighting and a clear, unobstructed view of the QR code. High-resolution codes scan more reliably.</p>
          <p><strong className="text-foreground">Bulk download issues?</strong> Large batches (100+) may take a few moments. Each QR is generated individually for quality.</p>
          <p><strong className="text-foreground">Customize tool not saving?</strong> Your settings are auto-saved locally. If you cleared browser data, they may need to be reconfigured.</p>
        </div>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">Other Ways to Reach Us</h3>
        <div className="space-y-1">
          <p><strong className="text-foreground">Email:</strong> hello@qrendless.pro</p>
          <p><strong className="text-foreground">Response time:</strong> Within 48 hours (usually much faster)</p>
        </div>
      </section>

      {contactForm}
    </div>
  );
}
