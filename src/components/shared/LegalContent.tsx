'use client';

import {
  QrCode,
  Shield,
  Mail,
  Lock,
  Scale,
  Cookie,
} from 'lucide-react';

// ─── Types & Constants ───────────────────────────────────────────────────

export type LegalPage =
  | 'privacy'
  | 'terms'
  | 'about'
  | 'contact'
  | 'disclaimer'
  | 'dmca'
  | 'cookies';

export const LEGAL_TITLES: Record<LegalPage, string> = {
  privacy: 'Privacy Policy',
  terms: 'Terms of Service',
  about: 'About Us',
  contact: 'Contact Us',
  disclaimer: 'Disclaimer',
  dmca: 'DMCA / Copyright',
  cookies: 'Cookie Policy',
};

export const LEGAL_ICONS: Record<LegalPage, React.ElementType> = {
  privacy: Lock,
  terms: Shield,
  about: QrCode,
  contact: Mail,
  disclaimer: Shield,
  dmca: Scale,
  cookies: Cookie,
};

// ─── Legal Page Content Components ───────────────────────────────────────

export function PrivacyPolicyContent() {
  return (
    <div className="space-y-6 text-sm text-muted-foreground leading-relaxed">
      <p className="text-foreground font-semibold">Last updated: {new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</p>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">1. Introduction</h3>
        <p>Welcome to QREndlessPro (&quot;we,&quot; &quot;our,&quot; or &quot;us&quot;). We are committed to protecting your privacy. This Privacy Policy explains how we handle information when you use our website and services at QREndlessPro (the &quot;Service&quot;).</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">2. Data Collection — We Don&apos;t</h3>
        <p>QREndlessPro is a 100% browser-based application. All QR code generation, customization, scanning, and processing happens entirely within your web browser. We do <strong className="text-foreground">not</strong> collect, store, transmit, or process any of your data on our servers.</p>
        <ul className="list-disc pl-5 mt-3 space-y-2">
          <li>We do not collect personal information (names, emails, phone numbers)</li>
          <li>We do not collect QR code content or data you enter</li>
          <li>We do not track your usage patterns or behavior</li>
          <li>We use essential local storage for site functionality, and with your consent, we may use advertising cookies to support our free service</li>
          <li>We may share anonymized data with advertising partners as described in our Cookie Policy</li>
        </ul>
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
        <p>Our website uses certain Google services to operate, analyze traffic, and display advertisements. These services may collect information sent by your browser as part of a web page request, such as cookies or your IP address. We do not control the data collected by these third-party services.</p>
        <div className="mt-3 space-y-3">
          <div className="p-3 rounded-lg bg-muted/50 border border-border/30">
            <p className="text-foreground font-semibold text-xs">Google Search Console</p>
            <p className="text-xs mt-1">We use Google Search Console to monitor and maintain our site&apos;s presence in Google Search results. It helps us understand how Google indexes our pages and identify technical issues. Google may collect your IP address and browser data when you visit our site for this purpose. <a href="https://policies.google.com/privacy" className="text-primary underline" target="_blank" rel="noopener noreferrer">Google Privacy Policy</a></p>
          </div>
          <div className="p-3 rounded-lg bg-muted/50 border border-border/30">
            <p className="text-foreground font-semibold text-xs">Google Analytics</p>
            <p className="text-xs mt-1">We use Google Analytics to understand how visitors interact with our website. It collects data such as pages visited, time spent on site, and traffic sources. This data is aggregated and anonymized — we cannot identify individual users. Google Analytics uses cookies to collect this data. <a href="https://policies.google.com/privacy" className="text-primary underline" target="_blank" rel="noopener noreferrer">Google Privacy Policy</a> | <a href="https://tools.google.com/dlpage/gaoptout" className="text-primary underline" target="_blank" rel="noopener noreferrer">Opt Out of Google Analytics</a></p>
          </div>
          <div className="p-3 rounded-lg bg-muted/50 border border-border/30">
            <p className="text-foreground font-semibold text-xs">Google Tag Manager</p>
            <p className="text-xs mt-1">We use Google Tag Manager to manage the deployment of tracking and analytics scripts on our website. Tag Manager itself does not collect personal data — it only delivers tags (like Google Analytics and AdSense) to your browser. The data collection is governed by the individual services. <a href="https://policies.google.com/privacy" className="text-primary underline" target="_blank" rel="noopener noreferrer">Google Privacy Policy</a></p>
          </div>
        </div>
        <p className="mt-3">Our website may also contain links to other third-party websites or services. We are not responsible for the privacy practices of these external sites. We encourage you to review their privacy policies before providing any personal information.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">6. Advertising &amp; Google AdSense</h3>
        <p>To support our free service, we may display advertisements through Google AdSense. When you consent to advertising cookies:</p>
        <ul className="list-disc pl-5 mt-3 space-y-2">
          <li>Google may serve personalized ads based on your browsing activity</li>
          <li>Google uses cookies to serve ads based on your prior visits to this or other websites</li>
          <li>Google&apos;s use of advertising cookies enables it and its partners to serve ads based on your visit and/or visits to other websites</li>
          <li>You may opt out of personalized advertising by visiting Google&apos;s Ads Settings (<a href="https://www.google.com/settings/ads" className="text-primary underline" target="_blank" rel="noopener noreferrer">https://www.google.com/settings/ads</a>)</li>
          <li>You can also opt out of personalized advertising through the Network Advertising Initiative opt-out page (<a href="http://www.networkadvertising.org/choices/" className="text-primary underline" target="_blank" rel="noopener noreferrer">http://www.networkadvertising.org/choices/</a>) or the Digital Advertising Alliance opt-out page (<a href="http://www.aboutads.info/choices/" className="text-primary underline" target="_blank" rel="noopener noreferrer">http://www.aboutads.info/choices/</a>)</li>
        </ul>
        <p className="mt-3">We do not control Google&apos;s ad targeting. AdSense ads are served by Google based on their own policies. For more information, see Google&apos;s Privacy Policy: <a href="https://policies.google.com/privacy" className="text-primary underline" target="_blank" rel="noopener noreferrer">https://policies.google.com/privacy</a></p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">7. Google Services &amp; Your Rights</h3>
        <p>The Google services we use (Search Console, Analytics, Tag Manager, AdSense) are provided by Google LLC and are subject to Google&apos;s Privacy Policy. Under applicable data protection laws (including GDPR), you have the following rights:</p>
        <ul className="list-disc pl-5 mt-3 space-y-2">
          <li><strong className="text-foreground">Right to Access:</strong> You can request information about the personal data Google processes about you</li>
          <li><strong className="text-foreground">Right to Erasure:</strong> You can request Google to delete your personal data</li>
          <li><strong className="text-foreground">Right to Object:</strong> You can object to Google&apos;s processing of your data for advertising purposes</li>
          <li><strong className="text-foreground">Right to Data Portability:</strong> You can request a copy of your data in a machine-readable format</li>
        </ul>
        <p className="mt-3">To exercise these rights, visit <a href="https://myaccount.google.com/" className="text-primary underline" target="_blank" rel="noopener noreferrer">your Google Account settings</a> or Google&apos;s <a href="https://policies.google.com/privacy/partners" className="text-primary underline" target="_blank" rel="noopener noreferrer">Privacy Controls</a>. You can also opt out of Google Analytics by installing the <a href="https://tools.google.com/dlpage/gaoptout" className="text-primary underline" target="_blank" rel="noopener noreferrer">Google Analytics Opt-out Browser Add-on</a>.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">8. Children&apos;s Privacy</h3>
        <p>Our Service is suitable for users of all ages. We do not knowingly collect personal information from children under 13. Google&apos;s advertising services are not directed at children under 13, and we do not allow Google to personalize ads for users we know are under 13. No parental consent is required to use our Service.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">9. Data Retention &amp; Transfers</h3>
        <p>Google services may store data on servers located outside your country of residence. Google adheres to appropriate data transfer frameworks (such as EU-US Data Privacy Framework). For details on how Google handles data transfers, see <a href="https://policies.google.com/privacy/frameworks" className="text-primary underline" target="_blank" rel="noopener noreferrer">Google&apos;s Data Transfer Frameworks</a>.</p>
        <p className="mt-2">We do not maintain any server-side database. All data is processed in your browser and never transmitted to our servers.</p>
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
        <p>If you have questions about this Privacy Policy or your data rights, please contact us at <strong className="text-foreground">privacy@qrendless.pro</strong></p>
        <p className="mt-2">For Google-specific privacy concerns, you can also contact Google directly at <a href="https://support.google.com/policies/" className="text-primary underline" target="_blank" rel="noopener noreferrer">Google Privacy Support</a>.</p>
      </section>
    </div>
  );
}

export function TermsOfServiceContent() {
  return (
    <div className="space-y-6 text-sm text-muted-foreground leading-relaxed">
      <p className="text-foreground font-semibold">Last updated: {new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</p>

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
        <h3 className="text-foreground font-bold text-lg mb-3">8. Third-Party Services &amp; Google</h3>
        <p>Our Service uses the following Google services to operate and improve:</p>
        <ul className="list-disc pl-5 mt-3 space-y-2">
          <li><strong className="text-foreground">Google Search Console:</strong> To monitor our site&apos;s indexing and search performance</li>
          <li><strong className="text-foreground">Google Analytics:</strong> To understand how visitors use our site (data is anonymized and aggregated)</li>
          <li><strong className="text-foreground">Google Tag Manager:</strong> To manage analytics and advertising script deployment</li>
          <li><strong className="text-foreground">Google AdSense:</strong> To display advertisements that support our free service</li>
        </ul>
        <p className="mt-3">These services are governed by Google&apos;s Terms of Service and Privacy Policy (<a href="https://policies.google.com/privacy" className="text-primary underline" target="_blank" rel="noopener noreferrer">https://policies.google.com/privacy</a>). By using our Service, you also agree to Google&apos;s applicable terms for these services. You can manage your Google privacy settings at <a href="https://myaccount.google.com/" className="text-primary underline" target="_blank" rel="noopener noreferrer">your Google Account</a>.</p>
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
        <p>These Terms shall be governed by and construed in accordance with applicable laws. Any disputes arising from these Terms or the Service shall be resolved through appropriate legal channels.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">12. Contact</h3>
        <p>For questions about these Terms, please contact us at <strong className="text-foreground">legal@qrendless.pro</strong></p>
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

export function ContactUsContent({ contactForm }: { contactForm?: React.ReactNode }) {
  return (
    <div className="space-y-6 text-sm text-muted-foreground leading-relaxed">
      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">Get in Touch</h3>
        <p>We value your feedback and are here to help. Choose the appropriate channel below to reach us.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">Contact Channels</h3>
        <div className="space-y-3">
          <div className="p-4 rounded-lg bg-muted/50 border border-border/30">
            <p className="text-foreground font-semibold text-sm">General Inquiries</p>
            <p className="text-sm mt-1">hello@qrendless.pro</p>
          </div>
          <div className="p-4 rounded-lg bg-muted/50 border border-border/30">
            <p className="text-foreground font-semibold text-sm">Privacy & Data Questions</p>
            <p className="text-sm mt-1">privacy@qrendless.pro</p>
          </div>
          <div className="p-4 rounded-lg bg-muted/50 border border-border/30">
            <p className="text-foreground font-semibold text-sm">Legal & DMCA</p>
            <p className="text-sm mt-1">legal@qrendless.pro</p>
          </div>
          <div className="p-4 rounded-lg bg-muted/50 border border-border/30">
            <p className="text-foreground font-semibold text-sm">Bug Reports & Technical Issues</p>
            <p className="text-sm mt-1">support@qrendless.pro</p>
          </div>
        </div>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">Response Time</h3>
        <p>We aim to respond to all inquiries within 48 hours during business days. For urgent matters, please include &quot;URGENT&quot; in your email subject line.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">Frequently Asked Questions</h3>
        <div className="space-y-4">
          <div>
            <p className="text-foreground font-semibold text-sm">Is QREndlessPro really free?</p>
            <p className="text-sm mt-1">Yes, 100% free. No hidden charges, no premium plans, no feature gates.</p>
          </div>
          <div>
            <p className="text-foreground font-semibold text-sm">Is my data safe?</p>
            <p className="text-sm mt-1">Absolutely. All processing happens in your browser. We never see, store, or transmit your data.</p>
          </div>
          <div>
            <p className="text-foreground font-semibold text-sm">Do I need to create an account?</p>
            <p className="text-sm mt-1">No. Just visit the website and start creating QR codes immediately.</p>
          </div>
          <div>
            <p className="text-foreground font-semibold text-sm">Can I use QR codes commercially?</p>
            <p className="text-sm mt-1">Yes. QR codes you generate belong to you. Use them however you like.</p>
          </div>
        </div>
      </section>

      {contactForm}

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">Business Address</h3>
        <p>QREndlessPro<br />Digital Tools Inc.<br />Email: hello@qrendless.pro<br />Web: qrendless.pro</p>
      </section>
    </div>
  );
}

export function DisclaimerContent() {
  return (
    <div className="space-y-6 text-sm text-muted-foreground leading-relaxed">
      <p className="text-foreground font-semibold">Last updated: {new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</p>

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
        <h3 className="text-foreground font-bold text-lg mb-3">5. Third-Party Services &amp; Google</h3>
        <p>Our website uses Google services (Search Console, Analytics, Tag Manager, AdSense) to operate and improve. We do not control these third-party services and are not responsible for their availability, accuracy, or content. Your use of these services is governed by Google&apos;s respective policies:</p>
        <ul className="list-disc pl-5 mt-3 space-y-2">
          <li><a href="https://policies.google.com/privacy" className="text-primary underline" target="_blank" rel="noopener noreferrer">Google Privacy Policy</a></li>
          <li><a href="https://policies.google.com/terms" className="text-primary underline" target="_blank" rel="noopener noreferrer">Google Terms of Service</a></li>
          <li><a href="https://policies.google.com/technologies/cookies" className="text-primary underline" target="_blank" rel="noopener noreferrer">How Google Uses Cookies</a></li>
        </ul>
        <p className="mt-3">Accessing and using Google services through our site is at your own risk. Google may collect data as described in their policies.</p>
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
        <p>Questions about this Disclaimer? Contact us at <strong className="text-foreground">legal@qrendless.pro</strong></p>
      </section>
    </div>
  );
}

export function DMCAContent() {
  return (
    <div className="space-y-6 text-sm text-muted-foreground leading-relaxed">
      <p className="text-foreground font-semibold">Last updated: {new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</p>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">1. Copyright Notice</h3>
        <p>QREndlessPro respects the intellectual property rights of others and expects its users to do the same. We take copyright infringement seriously and will respond to notices of alleged copyright infringement that comply with the Digital Millennium Copyright Act (&quot;DMCA&quot;).</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">2. Reporting Copyright Infringement</h3>
        <p>If you believe that your copyrighted work has been copied in a way that constitutes copyright infringement and is accessible through our Service, please notify our copyright agent with the following information:</p>
        <ul className="list-disc pl-5 mt-3 space-y-2">
          <li>A physical or electronic signature of a person authorized to act on behalf of the owner of the copyright</li>
          <li>Identification of the copyrighted work claimed to have been infringed</li>
          <li>Identification of the material that is claimed to be infringing and that is to be removed, and information reasonably sufficient to permit us to locate the material</li>
          <li>Your address, telephone number, and email address</li>
          <li>A statement that you have a good faith belief that the use of the material in the manner complained of is not authorized by the copyright owner, its agent, or the law</li>
          <li>A statement, under penalty of perjury, that the information in the notification is accurate and that you are authorized to act on behalf of the owner of the exclusive right that is allegedly infringed</li>
        </ul>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">3. DMCA Agent Contact</h3>
        <div className="p-4 rounded-lg bg-muted/50 border border-border/30">
          <p className="text-foreground font-semibold text-sm">DMCA Agent</p>
          <p className="text-sm mt-1">Email: dmca@qrendless.pro</p>
          <p className="text-sm">QREndlessPro — Digital Tools Inc.</p>
          <p className="text-sm">Web: qrendless.pro</p>
        </div>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">4. Counter-Notification</h3>
        <p>If you believe that your content was removed or disabled as a result of a mistake or misidentification, you may send a counter-notification. The counter-notification must include:</p>
        <ul className="list-disc pl-5 mt-3 space-y-2">
          <li>Your physical or electronic signature</li>
          <li>Identification of the material that has been removed or to which access has been disabled</li>
          <li>A statement under penalty of perjury that you have a good faith belief that the material was removed as a result of mistake or misidentification</li>
          <li>Your name, address, telephone number, and a statement consenting to jurisdiction</li>
        </ul>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">5. Repeat Infringers</h3>
        <p>In accordance with the DMCA, we will terminate access for users who are repeat infringers of copyright. Since our Service does not require accounts, we may block IP addresses associated with repeated copyright violations.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">6. User-Generated Content</h3>
        <p>QREndlessPro does not store, host, or distribute QR codes or their content. Since all QR code generation happens in the user&apos;s browser, we have no access to or control over the content users encode. Users are solely responsible for ensuring their use of the Service does not infringe on any copyright.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">7. Fair Use</h3>
        <p>We acknowledge the doctrine of fair use and will consider it when evaluating DMCA notifications. Uses such as criticism, comment, news reporting, teaching, scholarship, or research may qualify as fair use.</p>
      </section>
    </div>
  );
}

export function CookiePolicyContent() {
  return (
    <div className="space-y-6 text-sm text-muted-foreground leading-relaxed">
      <p className="text-foreground font-semibold">Last updated: {new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</p>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">1. What Are Cookies?</h3>
        <p>Cookies are small text files stored on your device when you visit a website. They are widely used to make websites work more efficiently and to provide information to website owners.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">2. Our Cookie Usage</h3>
        <p>QREndlessPro has a minimal cookie footprint. We believe in privacy by design.</p>
        <div className="mt-3 space-y-3">
          <div className="p-3 rounded-lg bg-muted/50 border border-border/30">
            <p className="text-foreground font-semibold text-xs mb-2">Essential Local Storage (Not Cookies):</p>
            <ul className="list-disc pl-5 space-y-1">
              <li>Theme Preference: Stores your light/dark mode preference</li>
              <li>Tool State: Remembers your last-used tool and settings</li>
              <li>Session Data: Maintains your current session state</li>
              <li>Cookie Consent: Remembers your cookie preferences</li>
            </ul>
          </div>
          <div className="p-3 rounded-lg bg-muted/50 border border-border/30">
            <p className="text-foreground font-semibold text-xs mb-2">Analytics Cookies (with your consent):</p>
            <ul className="list-disc pl-5 space-y-1">
              <li><strong className="text-foreground">Google Analytics (_ga, _ga_*):</strong> Used to distinguish users and measure site interaction. Expires after 2 years.</li>
              <li><strong className="text-foreground">Google Tag Manager:</strong> Manages the loading of Analytics and AdSense tags. Does not set its own cookies.</li>
            </ul>
          </div>
          <div className="p-3 rounded-lg bg-muted/50 border border-border/30">
            <p className="text-foreground font-semibold text-xs mb-2">Advertising Cookies (with your consent):</p>
            <ul className="list-disc pl-5 space-y-1">
              <li><strong className="text-foreground">Google AdSense (__gads, __gpi):</strong> Used to serve relevant ads based on your visits. Expires after 13 months.</li>
              <li><strong className="text-foreground">Google DoubleClick (IDE, DSID):</strong> Used for ad targeting, frequency capping, and measurement. Expires after 1-2 weeks.</li>
              <li><strong className="text-foreground">Google Ads Preferences (NID):</strong> Stores your ad preferences and settings. Expires after 6 months.</li>
            </ul>
          </div>
          <div className="p-3 rounded-lg bg-muted/50 border border-border/30">
            <p className="text-foreground font-semibold text-xs mb-2">We DO NOT Use Cookies For:</p>
            <ul className="list-disc pl-5 space-y-1">
              <li>Cross-site tracking without your consent</li>
              <li>Behavioral profiling beyond ad personalization (with consent)</li>
              <li>Social media tracking (no Facebook Pixel, Twitter Pixel, etc.)</li>
            </ul>
          </div>
        </div>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">3. Google Services &amp; Cookies</h3>
        <p>We use the following Google services, each of which may set cookies as described above:</p>
        <div className="mt-3 space-y-3">
          <div className="p-3 rounded-lg bg-muted/50 border border-border/30">
            <p className="text-foreground font-semibold text-xs">Google Search Console</p>
            <p className="text-xs mt-1">Does not set cookies on your browser. It uses server-side data from Google&apos;s crawl of our site. We use it to monitor indexing, search performance, and technical issues. No personal data is collected from you through Search Console.</p>
          </div>
          <div className="p-3 rounded-lg bg-muted/50 border border-border/30">
            <p className="text-foreground font-semibold text-xs">Google Analytics</p>
            <p className="text-xs mt-1">Sets first-party cookies (_ga, _ga_*) on your browser to collect anonymized usage data (pages visited, session duration, traffic source). We use this data in aggregate to improve our site. We have enabled IP anonymization. <a href="https://policies.google.com/privacy" className="text-primary underline" target="_blank" rel="noopener noreferrer">Google Privacy Policy</a> | <a href="https://tools.google.com/dlpage/gaoptout" className="text-primary underline" target="_blank" rel="noopener noreferrer">Download Opt-out Add-on</a></p>
          </div>
          <div className="p-3 rounded-lg bg-muted/50 border border-border/30">
            <p className="text-foreground font-semibold text-xs">Google Tag Manager</p>
            <p className="text-xs mt-1">Does not set its own cookies. It is a tag management system that loads other Google scripts (Analytics, AdSense) on our pages. The cookies are set by the individual services, not by Tag Manager itself.</p>
          </div>
          <div className="p-3 rounded-lg bg-muted/50 border border-border/30">
            <p className="text-foreground font-semibold text-xs">Google AdSense</p>
            <p className="text-xs mt-1">Sets third-party cookies (__gads, __gpi, IDE, DSID, NID) to serve relevant advertisements and measure ad effectiveness. These cookies enable Google and its partners to serve ads based on your visits to this and other websites. <a href="https://policies.google.com/privacy" className="text-primary underline" target="_blank" rel="noopener noreferrer">Google Privacy Policy</a> | <a href="https://www.google.com/settings/ads" className="text-primary underline" target="_blank" rel="noopener noreferrer">Ad Settings</a></p>
          </div>
        </div>
        <p className="mt-3">All Google cookies are subject to Google&apos;s Privacy Policy: <a href="https://policies.google.com/privacy" className="text-primary underline" target="_blank" rel="noopener noreferrer">https://policies.google.com/privacy</a></p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">4. Your Consent Choices</h3>
        <p>When you first visit our site, you will see a cookie consent banner. You can:</p>
        <ul className="list-disc pl-5 mt-3 space-y-2">
          <li><strong className="text-foreground">Accept All:</strong> Consent to essential, analytics, and advertising cookies</li>
          <li><strong className="text-foreground">Essential Only:</strong> Only allow essential cookies needed for site functionality</li>
          <li><strong className="text-foreground">Manage Preferences:</strong> Choose which cookie categories to accept individually</li>
        </ul>
        <p className="mt-3">You can change your consent at any time by clearing your browser&apos;s local storage and refreshing the page, which will show the consent banner again.</p>
        <p className="mt-2">You can also opt out of Google Analytics specifically by installing the <a href="https://tools.google.com/dlpage/gaoptout" className="text-primary underline" target="_blank" rel="noopener noreferrer">Google Analytics Opt-out Browser Add-on</a>, or opt out of personalized ads via <a href="https://www.google.com/settings/ads" className="text-primary underline" target="_blank" rel="noopener noreferrer">Google Ads Settings</a>.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">5. Managing Cookies &amp; Local Storage</h3>
        <p>You can manage or delete cookies and local storage data through your browser settings:</p>
        <ul className="list-disc pl-5 mt-3 space-y-2">
          <li><strong className="text-foreground">Chrome:</strong> Settings → Privacy → Clear browsing data</li>
          <li><strong className="text-foreground">Firefox:</strong> Settings → Privacy & Security → Clear Data</li>
          <li><strong className="text-foreground">Safari:</strong> Preferences → Privacy → Manage Website Data</li>
          <li><strong className="text-foreground">Edge:</strong> Settings → Privacy → Clear browsing data</li>
        </ul>
        <p className="mt-3">Note: Blocking all cookies may affect the functionality of our site and the Google services we use.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">6. Changes to This Policy</h3>
        <p>We may update this Cookie Policy from time to time. Any changes will be reflected on this page with an updated revision date.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">7. Contact</h3>
        <p>For questions about this Cookie Policy or how Google services use cookies, please contact us at <strong className="text-foreground">privacy@qrendless.pro</strong></p>
        <p className="mt-2">For Google-specific cookie questions, visit <a href="https://policies.google.com/technologies/cookies" className="text-primary underline" target="_blank" rel="noopener noreferrer">How Google Uses Cookies</a>.</p>
      </section>
    </div>
  );
}
