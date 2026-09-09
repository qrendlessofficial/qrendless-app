'use client';

/**
 * ExpiryCheckerLandingPage — Landing page for QR Expiry Checker
 * ─────────────────────────────────────────────────────────────────────────────
 * Wraps the QRExpiryChecker tool in a scrollable container with SEO content,
 * following the same pattern as ScannerLandingPage, EnhancerLandingPage, etc.
 *
 * This makes the Expiry Checker look and feel exactly like the other 6 tools.
 */

import QRExpiryChecker from '@/components/qr/QRExpiryChecker';
import ToolSeoContent from '@/components/shared/ToolSeoContent';
import Link from 'next/link';

export default function ExpiryCheckerLandingPage() {
  return (
    <div className="h-full overflow-y-auto overscroll-y-contain" style={{ touchAction: 'pan-y' }}>
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 pb-[max(5rem,env(safe-area-inset-bottom)+5rem)]">
        {/* The Tool */}
        <QRExpiryChecker />

        {/* SEO Content — same as other tool landing pages */}
        <ToolSeoContent
          h1="QR Code Expiry Checker — Is My QR Code Static or Dynamic?"
          description="Upload any QR code image to check if it is static (never expires) or dynamic (may expire). This tool decodes your QR code in the browser, detects the type, checks URL reachability, and shows the expiry risk. 100% browser-based — your image never leaves your device. Free, no sign-up, no watermark."
          features={[
            'Static vs dynamic detection',
            'URL reachability check',
            'PII masking for privacy',
            'Supports PNG, JPG, WebP, SVG, PDF',
            '10+ QR type detection',
            '100% browser-based',
          ]}
          useCases={[
            'Check if printed QR codes will expire',
            'Verify if a QR code is static or dynamic',
            'Test if a dynamic QR URL is still working',
            'Audit QR codes before printing',
            'Check competitor QR codes',
            'Verify event ticket QR codes',
          ]}
        />

        {/* FAQ Section */}
        <section className="mt-8 border-t border-border/40 pt-6">
          <h2 className="text-lg sm:text-xl font-bold text-foreground mb-4">Frequently Asked Questions</h2>

          <h3 className="text-sm font-bold text-foreground mt-4">Does this tool upload my QR code to a server?</h3>
          <p className="text-sm text-muted-foreground mb-3">No. The QR code image is processed entirely in your browser using JavaScript. No image data is sent to any server.</p>

          <h3 className="text-sm font-bold text-foreground mt-4">Can this tool tell me when my dynamic QR code will expire?</h3>
          <p className="text-sm text-muted-foreground mb-3">It cannot predict the exact expiration date because that depends on the QR service subscription. But it can tell you if the QR code is dynamic (may expire) or static (will not expire), and whether the URL is currently working.</p>

          <h3 className="text-sm font-bold text-foreground mt-4">What types of QR codes never expire?</h3>
          <p className="text-sm text-muted-foreground mb-3">Static QR codes never expire. These include WiFi QR codes, contact QR codes, text QR codes, and direct URL QR codes. Create free static QR codes with <Link href="/qr-generator/" className="text-primary underline">QREndlessPro&apos;s QR Generator</Link>.</p>

          <h3 className="text-sm font-bold text-foreground mt-4">My QR code is dynamic and expired. What do I do?</h3>
          <p className="text-sm text-muted-foreground mb-3">If your dynamic QR code has expired, you need to create a new QR code. Use <Link href="/qr-generator/" className="text-primary underline">QREndlessPro&apos;s free QR generator</Link> to create a static QR code that will never expire.</p>
        </section>
      </div>
    </div>
  );
}
