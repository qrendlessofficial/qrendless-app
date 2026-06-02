'use client';

import { useState, useCallback } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Button } from '@/components/ui/button';
import { X } from 'lucide-react';

export type LegalPage =
  | 'privacy'
  | 'terms'
  | 'about'
  | 'contact'
  | 'disclaimer'
  | 'dmca';

const LEGAL_TITLES: Record<LegalPage, string> = {
  privacy: 'Privacy Policy',
  terms: 'Terms of Service',
  about: 'About Us',
  contact: 'Contact Us',
  disclaimer: 'Disclaimer',
  dmca: 'DMCA / Copyright',
};

// ─── Legal Page Content ──────────────────────────────────────────────────

function PrivacyPolicyContent() {
  return (
    <div className="space-y-5 text-sm text-muted-foreground leading-relaxed">
      <p className="text-foreground font-semibold">Last updated: {new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</p>

      <section>
        <h3 className="text-foreground font-bold text-base mb-2">1. Introduction</h3>
        <p>Welcome to QRForge PRO (&quot;we,&quot; &quot;our,&quot; or &quot;us&quot;). We are committed to protecting your privacy. This Privacy Policy explains how we handle information when you use our website and services at QRForge PRO (the &quot;Service&quot;).</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-base mb-2">2. Data Collection — We Don&apos;t</h3>
        <p>QRForge PRO is a 100% browser-based application. All QR code generation, customization, scanning, and processing happens entirely within your web browser. We do <strong className="text-foreground">not</strong> collect, store, transmit, or process any of your data on our servers.</p>
        <ul className="list-disc pl-5 mt-2 space-y-1">
          <li>We do not collect personal information (names, emails, phone numbers)</li>
          <li>We do not collect QR code content or data you enter</li>
          <li>We do not track your usage patterns or behavior</li>
          <li>We do not use cookies for tracking or advertising</li>
          <li>We do not share any data with third parties — because we don&apos;t have any</li>
        </ul>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-base mb-2">3. Browser-Only Processing</h3>
        <p>Our Service operates entirely client-side. This means:</p>
        <ul className="list-disc pl-5 mt-2 space-y-1">
          <li>All QR codes are generated in your browser using JavaScript</li>
          <li>Uploaded images for scanning are processed locally and never sent to a server</li>
          <li>CSV files for bulk generation stay on your device</li>
          <li>Downloaded QR codes are created locally and never pass through our servers</li>
          <li>Session data is stored only in your browser&apos;s memory and cleared when you leave</li>
        </ul>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-base mb-2">4. Local Storage</h3>
        <p>We use your browser&apos;s local storage and session storage solely to maintain your preferences and session state (such as theme preference and current work state). This data never leaves your device and can be cleared at any time through your browser settings.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-base mb-2">5. Third-Party Services</h3>
        <p>Our website may contain links to third-party websites or services. We are not responsible for the privacy practices of these external sites. We encourage you to review their privacy policies before providing any personal information.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-base mb-2">6. Children&apos;s Privacy</h3>
        <p>Our Service is suitable for users of all ages. Since we do not collect personal information, we do not knowingly collect data from children under 13. No parental consent is required to use our Service.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-base mb-2">7. Security</h3>
        <p>While no method of transmission over the Internet is 100% secure, we take pride in our zero-data architecture. Since we never receive or store your data, there is nothing to breach, leak, or hack on our end. Your data remains on your device at all times.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-base mb-2">8. Changes to This Policy</h3>
        <p>We may update this Privacy Policy from time to time. Changes will be posted on this page with an updated revision date. Your continued use of the Service after changes constitutes acceptance of the updated policy.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-base mb-2">9. Contact Us</h3>
        <p>If you have questions about this Privacy Policy, please contact us at <strong className="text-foreground">privacy@qrforgepro.com</strong></p>
      </section>
    </div>
  );
}

function TermsOfServiceContent() {
  return (
    <div className="space-y-5 text-sm text-muted-foreground leading-relaxed">
      <p className="text-foreground font-semibold">Last updated: {new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</p>

      <section>
        <h3 className="text-foreground font-bold text-base mb-2">1. Acceptance of Terms</h3>
        <p>By accessing and using QRForge PRO (the &quot;Service&quot;), you agree to be bound by these Terms of Service. If you do not agree with any part of these terms, please do not use the Service.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-base mb-2">2. Description of Service</h3>
        <p>QRForge PRO is a free, browser-based QR code generation platform that allows users to create, customize, scan, and manage QR codes entirely within their web browser. The Service supports 1,469+ QR code types across multiple categories including URL, WiFi, Payment, vCard, and many more.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-base mb-2">3. Free to Use</h3>
        <p>QRForge PRO is completely free to use. There are no hidden charges, premium tiers, or subscription requirements. All features are available to all users at no cost.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-base mb-2">4. User Responsibilities</h3>
        <p>When using our Service, you agree to:</p>
        <ul className="list-disc pl-5 mt-2 space-y-1">
          <li>Not use the Service for any illegal or unauthorized purpose</li>
          <li>Not generate QR codes that contain malware, phishing links, or harmful content</li>
          <li>Not attempt to interfere with or disrupt the Service&apos;s functionality</li>
          <li>Comply with all applicable local, state, national, and international laws</li>
          <li>Not use QR codes generated to mislead, defraud, or harm others</li>
          <li>Respect intellectual property rights of others</li>
        </ul>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-base mb-2">5. Intellectual Property</h3>
        <p>QR codes you generate using our Service belong to you. You retain full ownership and rights to all QR codes you create. QRForge PRO does not claim any ownership over your generated QR codes or the data they contain.</p>
        <p className="mt-2">The QRForge PRO name, logo, website design, and source code are protected by intellectual property laws and belong to QRForge PRO.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-base mb-2">6. No Warranty</h3>
        <p>The Service is provided &quot;as is&quot; and &quot;as available&quot; without warranties of any kind, either express or implied. We do not guarantee that:</p>
        <ul className="list-disc pl-5 mt-2 space-y-1">
          <li>The Service will be uninterrupted or error-free</li>
          <li>Generated QR codes will be scannable by all devices</li>
          <li>The results obtained from the Service will be accurate or reliable</li>
          <li>Any defects in the Service will be corrected</li>
        </ul>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-base mb-2">7. Limitation of Liability</h3>
        <p>In no event shall QRForge PRO be liable for any indirect, incidental, special, consequential, or punitive damages arising out of your use of the Service. This includes, but is not limited to, damages for loss of profits, data, or other intangible losses.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-base mb-2">8. Modifications</h3>
        <p>We reserve the right to modify these Terms at any time. Changes will be effective immediately upon posting. Your continued use of the Service after modifications constitutes acceptance of the revised Terms.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-base mb-2">9. Termination</h3>
        <p>You may stop using the Service at any time. We reserve the right to modify or discontinue the Service at any time without notice. Since no accounts are required, there is nothing to terminate.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-base mb-2">10. Governing Law</h3>
        <p>These Terms shall be governed by and construed in accordance with applicable laws. Any disputes arising from these Terms or the Service shall be resolved through appropriate legal channels.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-base mb-2">11. Contact</h3>
        <p>For questions about these Terms, please contact us at <strong className="text-foreground">legal@qrforgepro.com</strong></p>
      </section>
    </div>
  );
}

function AboutUsContent() {
  return (
    <div className="space-y-5 text-sm text-muted-foreground leading-relaxed">
      <section>
        <h3 className="text-foreground font-bold text-base mb-2">Who We Are</h3>
        <p>QRForge PRO is a free, open-platform QR code generation tool designed for individuals, businesses, and developers who need a reliable, privacy-respecting way to create QR codes.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-base mb-2">Our Mission</h3>
        <p>We believe powerful tools should be free and accessible to everyone. Our mission is to provide the most comprehensive, privacy-first QR code generation platform on the web — without compromises.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-base mb-2">What Makes Us Different</h3>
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
        <h3 className="text-foreground font-bold text-base mb-2">Our Tools</h3>
        <div className="grid grid-cols-2 gap-2">
          {[
            { name: 'QR Generator', desc: 'Create any of 1,469+ QR code types' },
            { name: 'Customize', desc: 'Design QR codes with custom styles' },
            { name: 'Bulk QR', desc: 'Generate hundreds at once' },
            { name: 'Scanner', desc: 'Scan & decode QR codes' },
            { name: 'Enhancer', desc: 'Upgrade quality & resolution' },
            { name: 'Decoder', desc: 'Decode QR to raw data' },
            { name: 'Renamer', desc: 'Batch rename QR files' },
          ].map((tool) => (
            <div key={tool.name} className="p-2.5 rounded-lg bg-muted/50 border border-border/30">
              <p className="text-foreground font-semibold text-xs">{tool.name}</p>
              <p className="text-[10px] text-muted-foreground/70 mt-0.5">{tool.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-base mb-2">Privacy Commitment</h3>
        <p>We built QRForge PRO with a privacy-first architecture. Unlike other QR code generators that process data on their servers, our entire application runs in your browser. We literally cannot see your data — and that&apos;s by design.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-base mb-2">Contact Us</h3>
        <p>Have questions, suggestions, or feedback? We&apos;d love to hear from you at <strong className="text-foreground">hello@qrforgepro.com</strong></p>
      </section>
    </div>
  );
}

function ContactUsContent() {
  return (
    <div className="space-y-5 text-sm text-muted-foreground leading-relaxed">
      <section>
        <h3 className="text-foreground font-bold text-base mb-2">Get in Touch</h3>
        <p>We value your feedback and are here to help. Choose the appropriate channel below to reach us.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-base mb-2">Contact Channels</h3>
        <div className="space-y-3">
          <div className="p-3 rounded-lg bg-muted/50 border border-border/30">
            <p className="text-foreground font-semibold text-xs">General Inquiries</p>
            <p className="text-xs mt-1">hello@qrforgepro.com</p>
          </div>
          <div className="p-3 rounded-lg bg-muted/50 border border-border/30">
            <p className="text-foreground font-semibold text-xs">Privacy & Data Questions</p>
            <p className="text-xs mt-1">privacy@qrforgepro.com</p>
          </div>
          <div className="p-3 rounded-lg bg-muted/50 border border-border/30">
            <p className="text-foreground font-semibold text-xs">Legal & DMCA</p>
            <p className="text-xs mt-1">legal@qrforgepro.com</p>
          </div>
          <div className="p-3 rounded-lg bg-muted/50 border border-border/30">
            <p className="text-foreground font-semibold text-xs">Bug Reports & Technical Issues</p>
            <p className="text-xs mt-1">support@qrforgepro.com</p>
          </div>
        </div>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-base mb-2">Response Time</h3>
        <p>We aim to respond to all inquiries within 48 hours during business days. For urgent matters, please include &quot;URGENT&quot; in your email subject line.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-base mb-2">Frequently Asked Questions</h3>
        <div className="space-y-3">
          <div>
            <p className="text-foreground font-semibold text-xs">Is QRForge PRO really free?</p>
            <p className="text-xs mt-0.5">Yes, 100% free. No hidden charges, no premium plans, no feature gates.</p>
          </div>
          <div>
            <p className="text-foreground font-semibold text-xs">Is my data safe?</p>
            <p className="text-xs mt-0.5">Absolutely. All processing happens in your browser. We never see, store, or transmit your data.</p>
          </div>
          <div>
            <p className="text-foreground font-semibold text-xs">Do I need to create an account?</p>
            <p className="text-xs mt-0.5">No. Just visit the website and start creating QR codes immediately.</p>
          </div>
          <div>
            <p className="text-foreground font-semibold text-xs">Can I use QR codes commercially?</p>
            <p className="text-xs mt-0.5">Yes. QR codes you generate belong to you. Use them however you like.</p>
          </div>
        </div>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-base mb-2">Business Address</h3>
        <p>QRForge PRO<br />Digital Tools Inc.<br />123 Innovation Drive<br />San Francisco, CA 94105<br />United States</p>
      </section>
    </div>
  );
}

function DisclaimerContent() {
  return (
    <div className="space-y-5 text-sm text-muted-foreground leading-relaxed">
      <p className="text-foreground font-semibold">Last updated: {new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</p>

      <section>
        <h3 className="text-foreground font-bold text-base mb-2">1. General Disclaimer</h3>
        <p>The information and tools provided by QRForge PRO are for general informational and utility purposes only. While we strive to provide accurate and functional QR code generation services, we make no representations or warranties of any kind, express or implied, about the completeness, accuracy, reliability, or suitability of the Service.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-base mb-2">2. QR Code Scannability</h3>
        <p>While we use industry-standard QR code generation algorithms, the scannability of generated QR codes may vary depending on:</p>
        <ul className="list-disc pl-5 mt-2 space-y-1">
          <li>The scanning device and application used</li>
          <li>Customization level (highly customized QR codes may scan less reliably)</li>
          <li>Print quality and size</li>
          <li>Environmental conditions (lighting, angle, etc.)</li>
          <li>The amount of data encoded</li>
        </ul>
        <p className="mt-2">We recommend always testing your QR codes before distributing them.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-base mb-2">3. Content Responsibility</h3>
        <p>Users are solely responsible for the content encoded in QR codes generated using our Service. QRForge PRO does not endorse, verify, or take responsibility for any content encoded in QR codes. Users must ensure their QR codes comply with applicable laws and do not contain harmful, misleading, or illegal content.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-base mb-2">4. No Professional Advice</h3>
        <p>The Service does not provide professional advice of any kind. Information related to QR code best practices, use cases, or technical specifications is provided for informational purposes only and should not be relied upon as professional advice.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-base mb-2">5. Third-Party Links</h3>
        <p>Our Service may contain links to third-party websites or resources. We do not endorse and are not responsible for the availability, accuracy, or content of any third-party services. Accessing third-party links is at your own risk.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-base mb-2">6. Service Availability</h3>
        <p>We do not guarantee uninterrupted or error-free operation of the Service. We reserve the right to modify, suspend, or discontinue any part of the Service at any time without notice.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-base mb-2">7. Limitation of Liability</h3>
        <p>To the fullest extent permitted by law, QRForge PRO shall not be liable for any direct, indirect, incidental, special, consequential, or punitive damages arising from your use of the Service, including but not limited to:</p>
        <ul className="list-disc pl-5 mt-2 space-y-1">
          <li>Loss of data or profits</li>
          <li>Business interruption</li>
          <li>Failure of QR codes to function as expected</li>
          <li>Any unauthorized access to or alteration of your data</li>
        </ul>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-base mb-2">8. Changes</h3>
        <p>We may update this Disclaimer at any time. Continued use of the Service after changes constitutes acceptance of the updated Disclaimer.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-base mb-2">9. Contact</h3>
        <p>Questions about this Disclaimer? Contact us at <strong className="text-foreground">legal@qrforgepro.com</strong></p>
      </section>
    </div>
  );
}

function DMCAContent() {
  return (
    <div className="space-y-5 text-sm text-muted-foreground leading-relaxed">
      <p className="text-foreground font-semibold">Last updated: {new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</p>

      <section>
        <h3 className="text-foreground font-bold text-base mb-2">1. Copyright Notice</h3>
        <p>QRForge PRO respects the intellectual property rights of others and expects its users to do the same. We take copyright infringement seriously and will respond to notices of alleged copyright infringement that comply with the Digital Millennium Copyright Act (&quot;DMCA&quot;).</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-base mb-2">2. Reporting Copyright Infringement</h3>
        <p>If you believe that your copyrighted work has been copied in a way that constitutes copyright infringement and is accessible through our Service, please notify our copyright agent with the following information:</p>
        <ul className="list-disc pl-5 mt-2 space-y-1">
          <li>A physical or electronic signature of a person authorized to act on behalf of the owner of the copyright</li>
          <li>Identification of the copyrighted work claimed to have been infringed</li>
          <li>Identification of the material that is claimed to be infringing and that is to be removed, and information reasonably sufficient to permit us to locate the material</li>
          <li>Your address, telephone number, and email address</li>
          <li>A statement that you have a good faith belief that the use of the material in the manner complained of is not authorized by the copyright owner, its agent, or the law</li>
          <li>A statement, under penalty of perjury, that the information in the notification is accurate and that you are authorized to act on behalf of the owner of the exclusive right that is allegedly infringed</li>
        </ul>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-base mb-2">3. DMCA Agent Contact</h3>
        <div className="p-3 rounded-lg bg-muted/50 border border-border/30">
          <p className="text-foreground font-semibold text-xs">DMCA Agent</p>
          <p className="text-xs mt-1">Email: dmca@qrforgepro.com</p>
          <p className="text-xs">QRForge PRO — Digital Tools Inc.</p>
          <p className="text-xs">123 Innovation Drive, San Francisco, CA 94105</p>
        </div>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-base mb-2">4. Counter-Notification</h3>
        <p>If you believe that your content was removed or disabled as a result of a mistake or misidentification, you may send a counter-notification. The counter-notification must include:</p>
        <ul className="list-disc pl-5 mt-2 space-y-1">
          <li>Your physical or electronic signature</li>
          <li>Identification of the material that has been removed or to which access has been disabled</li>
          <li>A statement under penalty of perjury that you have a good faith belief that the material was removed as a result of mistake or misidentification</li>
          <li>Your name, address, telephone number, and a statement consenting to jurisdiction</li>
        </ul>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-base mb-2">5. Repeat Infringers</h3>
        <p>In accordance with the DMCA, we will terminate access for users who are repeat infringers of copyright. Since our Service does not require accounts, we may block IP addresses associated with repeated copyright violations.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-base mb-2">6. User-Generated Content</h3>
        <p>QRForge PRO does not store, host, or distribute QR codes or their content. Since all QR code generation happens in the user&apos;s browser, we have no access to or control over the content users encode. Users are solely responsible for ensuring their use of the Service does not infringe on any copyright.</p>
      </section>

      <section>
        <h3 className="text-foreground font-bold text-base mb-2">7. Fair Use</h3>
        <p>We acknowledge the doctrine of fair use and will consider it when evaluating DMCA notifications. Uses such as criticism, comment, news reporting, teaching, scholarship, or research may qualify as fair use.</p>
      </section>
    </div>
  );
}

// ─── Main Legal Page Dialog ──────────────────────────────────────────────

interface LegalPageDialogProps {
  page: LegalPage | null;
  open: boolean;
  onClose: () => void;
}

export default function LegalPageDialog({ page, open, onClose }: LegalPageDialogProps) {
  const title = page ? LEGAL_TITLES[page] : '';

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-2xl max-h-[85vh] p-0 gap-0">
        <DialogHeader className="px-5 pt-5 pb-3 border-b border-border/40 shrink-0">
          <div className="flex items-center justify-between pr-8">
            <DialogTitle className="text-lg font-bold">{title}</DialogTitle>
          </div>
          <DialogDescription className="sr-only">
            {title} page for QRForge PRO
          </DialogDescription>
        </DialogHeader>
        <ScrollArea className="max-h-[calc(85vh-80px)] px-5 py-4">
          {page === 'privacy' && <PrivacyPolicyContent />}
          {page === 'terms' && <TermsOfServiceContent />}
          {page === 'about' && <AboutUsContent />}
          {page === 'contact' && <ContactUsContent />}
          {page === 'disclaimer' && <DisclaimerContent />}
          {page === 'dmca' && <DMCAContent />}
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}

// ─── Hook for managing legal dialog state ────────────────────────────────

export function useLegalDialog() {
  const [page, setPage] = useState<LegalPage | null>(null);
  const [open, setOpen] = useState(false);

  const openPage = useCallback((p: LegalPage) => {
    setPage(p);
    setOpen(true);
  }, []);

  const close = useCallback(() => {
    setOpen(false);
    // Delay clearing page so dialog can animate out
    setTimeout(() => setPage(null), 200);
  }, []);

  return { page, open, openPage, close };
}
