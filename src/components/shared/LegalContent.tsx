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
        <p>Welcome to QREndless (&quot;we,&quot; &quot;our,&quot; or &quot;us&quot;). We are committed to protecting your privacy. This Privacy Policy explains how we handle information when you use our website and services at QREndless (the &quot;Service&quot;).</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">2. Data Collection — We Don&apos;t</h3>
        <p>QREndless is a 100% browser-based application. All QR code generation, customization, scanning, and processing happens entirely within your web browser. We do <strong className="text-foreground">not</strong> collect, store, transmit, or process any of your data on our servers.</p>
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
        <p>Our website may contain links to third-party websites or services. We are not responsible for the privacy practices of these external sites. We encourage you to review their privacy policies before providing any personal information.</p>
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
        <h3 className="text-foreground font-bold text-lg mb-3">7. Children&apos;s Privacy</h3>
        <p>Our Service is suitable for users of all ages. Since we do not collect personal information, we do not knowingly collect data from children under 13. No parental consent is required to use our Service.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">8. Security</h3>
        <p>While no method of transmission over the Internet is 100% secure, we take pride in our zero-data architecture. Since we never receive or store your data, there is nothing to breach, leak, or hack on our end. Your data remains on your device at all times.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">9. Changes to This Policy</h3>
        <p>We may update this Privacy Policy from time to time. Changes will be posted on this page with an updated revision date. Your continued use of the Service after changes constitutes acceptance of the updated policy.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">10. Contact Us</h3>
        <p>If you have questions about this Privacy Policy, please contact us at <strong className="text-foreground">privacy@qrendless.pro</strong></p>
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
        <p>By accessing and using QREndless (the &quot;Service&quot;), you agree to be bound by these Terms of Service. If you do not agree with any part of these terms, please do not use the Service.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">2. Description of Service</h3>
        <p>QREndless is a free, browser-based QR code generation platform that allows users to create, customize, scan, and manage QR codes entirely within their web browser. The Service supports 1,469+ QR code types across multiple categories including URL, WiFi, Payment, vCard, and many more.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">3. Free to Use</h3>
        <p>QREndless is completely free to use. There are no hidden charges, premium tiers, or subscription requirements. All features are available to all users at no cost.</p>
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
        <p>QR codes you generate using our Service belong to you. You retain full ownership and rights to all QR codes you create. QREndless does not claim any ownership over your generated QR codes or the data they contain.</p>
        <p className="mt-2">The QREndless name, logo, website design, and source code are protected by intellectual property laws and belong to QREndless.</p>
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
        <p>In no event shall QREndless be liable for any indirect, incidental, special, consequential, or punitive damages arising out of your use of the Service. This includes, but is not limited to, damages for loss of profits, data, or other intangible losses.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">8. Modifications</h3>
        <p>We reserve the right to modify these Terms at any time. Changes will be effective immediately upon posting. Your continued use of the Service after modifications constitutes acceptance of the revised Terms.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">9. Termination</h3>
        <p>You may stop using the Service at any time. We reserve the right to modify or discontinue the Service at any time without notice. Since no accounts are required, there is nothing to terminate.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">10. Governing Law</h3>
        <p>These Terms shall be governed by and construed in accordance with applicable laws. Any disputes arising from these Terms or the Service shall be resolved through appropriate legal channels.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">11. Contact</h3>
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
        <p>QREndless is a free, open-platform QR code generation tool designed for individuals, businesses, and developers who need a reliable, privacy-respecting way to create QR codes.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">Our Mission</h3>
        <p>We believe powerful tools should be free and accessible to everyone. Our mission is to provide the most comprehensive, privacy-first QR code generation platform on the web — without compromises.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">What Makes Us Different</h3>
        <ul className="list-disc pl-5 space-y-2">
          <li><strong className="text-foreground">1,469+ QR Types:</strong> The largest QR code type library available, covering everything from URLs and WiFi to UPI payments, vCards, and 38 specialized categories.</li>
          <li><strong className="text-foreground">100% Browser-Based:</strong> All processing happens in your browser. No data ever leaves your device. Zero server processing means zero privacy risks.</li>
          <li><strong className="text-foreground">Premium Customization:</strong> Custom colors, gradients, dot styles, embedded logos, frames, shadows, and glow effects — all free.</li>
          <li><strong className="text-foreground">Bulk Generation:</strong> Create hundreds of QR codes at once with CSV import and batch ZIP export.</li>
          <li><strong className="text-foreground">No Signup Required:</strong> Just visit and start creating. No accounts, no emails, no tracking.</li>
          <li><strong className="text-foreground">Free Forever:</strong> No premium tiers, no hidden charges, no feature gates. Everything is free.</li>
        </ul>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">Our Tools</h3>
        <div className="grid grid-cols-2 gap-3">
          {[
            { name: 'QR Generator', desc: 'Create any of 1,469+ QR code types' },
            { name: 'Customize', desc: 'Design QR codes with custom styles' },
            { name: 'Bulk QR', desc: 'Generate hundreds at once' },
            { name: 'Scanner', desc: 'Scan & decode QR codes' },
            { name: 'Enhancer', desc: 'Upgrade quality & resolution' },
            { name: 'Decoder', desc: 'Decode QR to raw data' },
            { name: 'Renamer', desc: 'Batch rename QR files' },
          ].map((tool) => (
            <div key={tool.name} className="p-3 rounded-lg bg-muted/50 border border-border/30">
              <p className="text-foreground font-semibold text-xs">{tool.name}</p>
              <p className="text-[10px] text-muted-foreground/70 mt-0.5">{tool.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">Privacy Commitment</h3>
        <p>We built QREndless with a privacy-first architecture. Unlike other QR code generators that process data on their servers, our entire application runs in your browser. We literally cannot see your data — and that&apos;s by design.</p>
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
            <p className="text-foreground font-semibold text-sm">Is QREndless really free?</p>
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
        <p>QREndless<br />Digital Tools Inc.<br />Email: hello@qrendless.pro<br />Web: qrendless.pro</p>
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
        <p>The information and tools provided by QREndless are for general informational and utility purposes only. While we strive to provide accurate and functional QR code generation services, we make no representations or warranties of any kind, express or implied, about the completeness, accuracy, reliability, or suitability of the Service.</p>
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
        <p>Users are solely responsible for the content encoded in QR codes generated using our Service. QREndless does not endorse, verify, or take responsibility for any content encoded in QR codes. Users must ensure their QR codes comply with applicable laws and do not contain harmful, misleading, or illegal content.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">4. No Professional Advice</h3>
        <p>The Service does not provide professional advice of any kind. Information related to QR code best practices, use cases, or technical specifications is provided for informational purposes only and should not be relied upon as professional advice.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">5. Third-Party Links</h3>
        <p>Our Service may contain links to third-party websites or resources. We do not endorse and are not responsible for the availability, accuracy, or content of any third-party services. Accessing third-party links is at your own risk.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">6. Service Availability</h3>
        <p>We do not guarantee uninterrupted or error-free operation of the Service. We reserve the right to modify, suspend, or discontinue any part of the Service at any time without notice.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">7. Limitation of Liability</h3>
        <p>To the fullest extent permitted by law, QREndless shall not be liable for any direct, indirect, incidental, special, consequential, or punitive damages arising from your use of the Service, including but not limited to:</p>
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
        <p>QREndless respects the intellectual property rights of others and expects its users to do the same. We take copyright infringement seriously and will respond to notices of alleged copyright infringement that comply with the Digital Millennium Copyright Act (&quot;DMCA&quot;).</p>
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
          <p className="text-sm">QREndless — Digital Tools Inc.</p>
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
        <p>QREndless does not store, host, or distribute QR codes or their content. Since all QR code generation happens in the user&apos;s browser, we have no access to or control over the content users encode. Users are solely responsible for ensuring their use of the Service does not infringe on any copyright.</p>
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
        <p>QREndless has a minimal cookie footprint. We believe in privacy by design.</p>
        <div className="mt-3 space-y-3">
          <div className="p-3 rounded-lg bg-muted/50 border border-border/30">
            <p className="text-foreground font-semibold text-xs mb-2">Essential Local Storage (Not Cookies):</p>
            <ul className="list-disc pl-5 space-y-1">
              <li>Theme Preference: Stores your light/dark mode preference</li>
              <li>Tool State: Remembers your last-used tool and settings</li>
              <li>Session Data: Maintains your current session state</li>
            </ul>
          </div>
          <div className="p-3 rounded-lg bg-muted/50 border border-border/30">
            <p className="text-foreground font-semibold text-xs mb-2">We DO NOT Use Cookies For:</p>
            <ul className="list-disc pl-5 space-y-1">
              <li>Tracking or analytics</li>
              <li>Advertising or marketing (unless you consent via our cookie banner)</li>
              <li>Third-party data sharing (advertising partners only with your consent)</li>
              <li>Behavioral profiling (unless you consent to personalized ads)</li>
              <li>Cross-site tracking</li>
            </ul>
          </div>
        </div>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">3. Third-Party Cookies</h3>
        <p>When you consent to advertising cookies, Google AdSense may set third-party cookies to serve personalized advertisements. These cookies are set by Google&apos;s ad serving system and are subject to Google&apos;s privacy policy (<a href="https://policies.google.com/privacy" className="text-primary underline" target="_blank" rel="noopener noreferrer">https://policies.google.com/privacy</a>).</p>
        <p className="mt-2">Types of third-party cookies that may be set with your consent:</p>
        <ul className="list-disc pl-5 mt-2 space-y-1">
          <li><strong className="text-foreground">Google AdSense cookies:</strong> Used to serve relevant ads and measure ad effectiveness</li>
          <li><strong className="text-foreground">Google DoubleClick cookies:</strong> Used for ad targeting and frequency capping</li>
        </ul>
        <p className="mt-2">We do not use Google Analytics, Facebook Pixel, or other third-party tracking services beyond ad-serving.</p>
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
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">5. Managing Local Storage</h3>
        <p>You can clear local storage data at any time through your browser settings:</p>
        <ul className="list-disc pl-5 mt-3 space-y-2">
          <li><strong className="text-foreground">Chrome:</strong> Settings → Privacy → Clear browsing data</li>
          <li><strong className="text-foreground">Firefox:</strong> Settings → Privacy & Security → Clear Data</li>
          <li><strong className="text-foreground">Safari:</strong> Preferences → Privacy → Manage Website Data</li>
          <li><strong className="text-foreground">Edge:</strong> Settings → Privacy → Clear browsing data</li>
        </ul>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">6. Changes to This Policy</h3>
        <p>We may update this Cookie Policy from time to time. Any changes will be reflected on this page with an updated revision date.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-lg mb-3">7. Contact</h3>
        <p>For questions about this Cookie Policy, please contact us at <strong className="text-foreground">privacy@qrendless.pro</strong></p>
      </section>
    </div>
  );
}
