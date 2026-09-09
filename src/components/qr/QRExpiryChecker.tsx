'use client';

/**
 * QRExpiryChecker — 100% Browser-Based QR Code Expiry Checker
 * ─────────────────────────────────────────────────────────────────────────────
 * Upload a QR code image → decode in browser → check if static or dynamic.
 *
 * How it works:
 * 1. User uploads a QR code image (PNG, JPG, WebP)
 * 2. jsQR decodes the QR code in the browser (no server)
 * 3. Tool analyzes the decoded data:
 *    - Direct data (WiFi, vCard, text, tel:, mailto:) → STATIC (never expires)
 *    - URL from known QR services (bit.ly, qrco.de, etc.) → DYNAMIC (may expire)
 *    - Regular URL → checks if reachable
 * 4. Shows clean results: QR Type | Content | Expiry Status
 */

import { useState, useCallback, useRef } from 'react';
import { Upload, Shield, AlertTriangle, CheckCircle, Loader2, FileImage, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';

// Dynamic QR service domains (these may expire)
const DYNAMIC_QR_DOMAINS = [
  'bit.ly', 'qrco.de', 'tinyurl.com', 't.co', 'goo.gl',
  'qr-code-generator.com', 'qrcode-monkey.com', 'scanova.io',
  'beaconstac.com', 'tecry.io', 'qr.io', 'qrcode.com',
  'flowcode.com', 'qrverse.com', 'qrfy.com', 'qr1.be',
  'cq.cc', 'qr.ae', 'tr.ee', 'po.st', 'shorturl.at',
  'cutt.ly', 'rebrand.ly', 'shorte.st', 'bc.vc',
];

interface CheckResult {
  status: 'idle' | 'decoding' | 'checking' | 'done' | 'error';
  decodedData: string;
  qrType: string;
  isStatic: boolean;
  isDynamic: boolean;
  urlReachable: boolean | null;
  expiryRisk: 'none' | 'low' | 'medium' | 'high';
  explanation: string;
}

export default function QRExpiryChecker() {
  const [result, setResult] = useState<CheckResult>({
    status: 'idle',
    decodedData: '',
    qrType: '',
    isStatic: false,
    isDynamic: false,
    urlReachable: null,
    expiryRisk: 'none',
    explanation: '',
  });
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Detect QR type from decoded data
  const detectQRType = (data: string): { type: string; isStatic: boolean; isDynamic: boolean; explanation: string } => {
    const lower = data.toLowerCase().trim();

    // WiFi
    if (lower.startsWith('wifi:')) {
      return { type: 'WiFi QR', isStatic: true, isDynamic: false, explanation: 'WiFi QR codes store the network name and password directly in the QR pattern. They never expire.' };
    }

    // Contact/vCard
    if (lower.startsWith('begin:vcard') || lower.startsWith('mecard:')) {
      return { type: 'Contact QR', isStatic: true, isDynamic: false, explanation: 'Contact QR codes store name, phone, and email directly. They never expire.' };
    }

    // Phone
    if (lower.startsWith('tel:')) {
      return { type: 'Phone QR', isStatic: true, isDynamic: false, explanation: 'Phone QR codes store the phone number directly. They never expire.' };
    }

    // Email
    if (lower.startsWith('mailto:')) {
      return { type: 'Email QR', isStatic: true, isDynamic: false, explanation: 'Email QR codes store the email address directly. They never expire.' };
    }

    // SMS
    if (lower.startsWith('sms:') || lower.startsWith('smsto:')) {
      return { type: 'SMS QR', isStatic: true, isDynamic: false, explanation: 'SMS QR codes store the phone number and message directly. They never expire.' };
    }

    // Location
    if (lower.startsWith('geo:')) {
      return { type: 'Location QR', isStatic: true, isDynamic: false, explanation: 'Location QR codes store coordinates directly. They never expire.' };
    }

    // Bitcoin/Crypto
    if (lower.startsWith('bitcoin:') || lower.startsWith('ethereum:')) {
      return { type: 'Crypto QR', isStatic: true, isDynamic: false, explanation: 'Crypto QR codes store the wallet address directly. They never expire.' };
    }

    // Calendar event
    if (lower.startsWith('begin:vevent') || lower.startsWith('begin:vcalendar')) {
      return { type: 'Event QR', isStatic: true, isDynamic: false, explanation: 'Event QR codes store event details directly. They never expire.' };
    }

    // URL — check if dynamic
    if (lower.startsWith('http://') || lower.startsWith('https://')) {
      // Check if it's a known dynamic QR service
      let isDynamic = false;
      for (const domain of DYNAMIC_QR_DOMAINS) {
        if (lower.includes(domain)) {
          isDynamic = true;
          break;
        }
      }

      // Also check for very short URLs (common with dynamic QR services)
      try {
        const url = new URL(data);
        const pathLength = url.pathname.length;
        if (pathLength <= 6 && url.hostname.length < 15) {
          isDynamic = true;
        }
      } catch {
        // Not a valid URL
      }

      if (isDynamic) {
        return {
          type: 'Dynamic URL QR',
          isStatic: false,
          isDynamic: true,
          explanation: 'This QR code uses a short redirect URL from a QR code service. The service controls where the QR code points. If the service shuts down or the subscription ends, this QR code will stop working.',
        };
      }

      return {
        type: 'URL QR',
        isStatic: true,
        isDynamic: false,
        explanation: 'This QR code stores a direct URL in the QR pattern. It will not expire unless the website at that URL is taken down.',
      };
    }

    // Plain text (pipe-separated or other)
    if (data.includes(' | ') || data.length > 0) {
      return { type: 'Text QR', isStatic: true, isDynamic: false, explanation: 'Text QR codes store information directly in the QR pattern. They never expire.' };
    }

    return { type: 'Unknown QR', isStatic: false, isDynamic: false, explanation: 'Could not determine the QR code type.' };
  };

  // Check URL reachability
  const checkUrlReachable = async (url: string): Promise<boolean | null> => {
    try {
      const response = await fetch(url, { method: 'HEAD', mode: 'no-cors', signal: AbortSignal.timeout(8000) });
      return true; // If no error, URL is reachable
    } catch {
      try {
        const response = await fetch(url, { method: 'GET', mode: 'no-cors', signal: AbortSignal.timeout(8000) });
        return true;
      } catch {
        return false;
      }
    }
  };

  // Process uploaded image
  const handleFile = useCallback(async (file: File) => {
    if (!file.type.startsWith('image/') && file.type !== 'application/pdf') {
      setResult({ ...result, status: 'error', explanation: 'Please upload an image file (PNG, JPG, WebP, SVG, or PDF).' });
      return;
    }

    setResult({ ...result, status: 'decoding' });

    // Create image preview
    const reader = new FileReader();
    reader.onload = async (e) => {
      const imageDataUrl = e.target?.result as string;
      setImagePreview(imageDataUrl);

      // Load image into canvas for jsQR
      const img = new Image();
      img.onload = async () => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          setResult({ ...result, status: 'error', explanation: 'Could not process the image. Try a different image.' });
          return;
        }

        canvas.width = img.width;
        canvas.height = img.height;
        ctx.drawImage(img, 0, 0);

        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);

        // Dynamically import jsQR
        try {
          const jsQR = (await import('jsqr')).default;
          const decoded = jsQR(imageData.data, imageData.width, imageData.height, {
            inversionAttempts: 'attemptBoth',
          });

          if (!decoded) {
            setResult({
              status: 'error',
              decodedData: '',
              qrType: '',
              isStatic: false,
              isDynamic: false,
              urlReachable: null,
              expiryRisk: 'none',
              explanation: 'No QR code found in this image. Make sure the image is clear and the QR code is visible.',
            });
            return;
          }

          const decodedData = decoded.data;
          const detection = detectQRType(decodedData);

          // If it's a URL, check reachability
          let urlReachable: boolean | null = null;
          if (decodedData.startsWith('http://') || decodedData.startsWith('https://')) {
            setResult({
              status: 'checking',
              decodedData,
              qrType: detection.type,
              isStatic: detection.isStatic,
              isDynamic: detection.isDynamic,
              urlReachable: null,
              expiryRisk: detection.isDynamic ? 'high' : 'low',
              explanation: detection.explanation,
            });

            urlReachable = await checkUrlReachable(decodedData);
          }

          const expiryRisk = detection.isDynamic ? 'high' : detection.isStatic ? 'none' : 'medium';

          setResult({
            status: 'done',
            decodedData,
            qrType: detection.type,
            isStatic: detection.isStatic,
            isDynamic: detection.isDynamic,
            urlReachable,
            expiryRisk,
            explanation: detection.explanation,
          });
        } catch (err) {
          setResult({
            status: 'error',
            decodedData: '',
            qrType: '',
            isStatic: false,
            isDynamic: false,
            urlReachable: null,
            expiryRisk: 'none',
            explanation: 'Could not decode the QR code. Try a clearer image.',
          });
        }
      };
      img.src = imageDataUrl;
    };
    reader.readAsDataURL(file);
  }, [result]);

  const handleReset = () => {
    setResult({
      status: 'idle',
      decodedData: '',
      qrType: '',
      isStatic: false,
      isDynamic: false,
      urlReachable: null,
      expiryRisk: 'none',
      explanation: '',
    });
    setImagePreview(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // Mask sensitive data (PII)
  const maskSensitive = (data: string): string => {
    // Mask phone numbers
    let masked = data.replace(/(\+\d{1,3})\s?\d{3,4}\s?\d{3,4}/g, '$1 *** ****');
    // Mask email addresses
    masked = masked.replace(/([a-zA-Z0-9._%+-]+@)([a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/g, '$1***.$2');
    // Mask passwords in WiFi
    masked = masked.replace(/(P:)([^;|]+)/gi, '$1********');
    return masked;
  };

  return (
    <div>
      <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground mb-3">
        QR Code Expiry Checker
      </h1>
      <p className="text-sm text-muted-foreground leading-relaxed mb-6">
        Upload any QR code image to check if it is static (never expires) or dynamic (may expire). 100% browser-based — your image never leaves your device.
      </p>

      {/* Upload Area */}
      {result.status === 'idle' && (
        <div
          onClick={() => fileInputRef.current?.click()}
          className="border-2 border-dashed border-border/50 rounded-2xl p-8 sm:p-12 text-center cursor-pointer hover:border-primary/40 hover:bg-primary/5 transition-all"
        >
          <div className="flex flex-col items-center gap-3">
            <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-primary/10">
              <Upload className="h-6 w-6 text-primary" />
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">Upload QR Code Image</p>
              <p className="text-xs text-muted-foreground mt-1">Click to select — PNG, JPG, WebP, SVG, or PDF</p>
            </div>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/svg+xml,application/pdf"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleFile(file);
            }}
          />
        </div>
      )}

      {/* Loading States */}
      {(result.status === 'decoding' || result.status === 'checking') && (
        <div className="flex flex-col items-center gap-3 py-12">
          <Loader2 className="h-8 w-8 text-primary animate-spin" />
          <p className="text-sm text-muted-foreground">
            {result.status === 'decoding' ? 'Decoding QR code...' : 'Checking URL reachability...'}
          </p>
          {imagePreview && (
            <img src={imagePreview} alt="QR code being checked" className="max-w-[200px] rounded-lg border border-border/30" />
          )}
        </div>
      )}

      {/* Error State */}
      {result.status === 'error' && (
        <div className="rounded-xl border border-red-200 dark:border-red-800/30 bg-red-50 dark:bg-red-950/20 p-4 sm:p-6">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-red-500 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-red-600 dark:text-red-400">Could not check QR code</p>
              <p className="text-xs text-muted-foreground mt-1">{result.explanation}</p>
            </div>
          </div>
          <Button onClick={handleReset} variant="outline" size="sm" className="mt-4">
            <RefreshCw className="h-4 w-4 mr-2" />
            Try Again
          </Button>
        </div>
      )}

      {/* Results */}
      {result.status === 'done' && (
        <div className="space-y-4">
          {/* Status Card */}
          <div className={`rounded-xl border p-4 sm:p-6 ${
            result.isStatic
              ? 'border-emerald-200 dark:border-emerald-800/30 bg-emerald-50 dark:bg-emerald-950/20'
              : result.isDynamic
              ? 'border-amber-200 dark:border-amber-800/30 bg-amber-50 dark:bg-amber-950/20'
              : 'border-border/40 bg-muted/30'
          }`}>
            <div className="flex items-start gap-3">
              {result.isStatic ? (
                <CheckCircle className="h-6 w-6 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              ) : result.isDynamic ? (
                <AlertTriangle className="h-6 w-6 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              ) : (
                <Shield className="h-6 w-6 text-muted-foreground shrink-0 mt-0.5" />
              )}
              <div className="flex-1">
                <p className="text-sm font-bold text-foreground">
                  {result.isStatic ? 'Static QR Code — Will Not Expire' : result.isDynamic ? 'Dynamic QR Code — May Expire' : 'Unknown QR Type'}
                </p>
                <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{result.explanation}</p>

                {/* URL reachability */}
                {result.urlReachable !== null && (
                  <div className="mt-3 flex items-center gap-2">
                    {result.urlReachable ? (
                      <>
                        <CheckCircle className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                        <span className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">URL is currently reachable</span>
                      </>
                    ) : (
                      <>
                        <AlertTriangle className="h-4 w-4 text-red-500" />
                        <span className="text-xs text-red-500 font-medium">URL is not reachable — this QR code may have expired</span>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Details */}
          <div className="rounded-xl border border-border/40 bg-card p-4 sm:p-6 space-y-3">
            <div className="flex items-center gap-2 mb-2">
              <FileImage className="h-4 w-4 text-muted-foreground" />
              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">QR Code Details</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <p className="text-[10px] font-semibold text-muted-foreground/70 uppercase tracking-wider mb-1">QR Type</p>
                <p className="text-sm text-foreground font-medium">{result.qrType}</p>
              </div>
              <div>
                <p className="text-[10px] font-semibold text-muted-foreground/70 uppercase tracking-wider mb-1">Expiry Risk</p>
                <p className={`text-sm font-medium ${
                  result.expiryRisk === 'none' ? 'text-emerald-600 dark:text-emerald-400' :
                  result.expiryRisk === 'low' ? 'text-emerald-600 dark:text-emerald-400' :
                  result.expiryRisk === 'medium' ? 'text-amber-600 dark:text-amber-400' :
                  'text-red-600 dark:text-red-400'
                }`}>
                  {result.expiryRisk === 'none' ? 'No risk (static)' :
                   result.expiryRisk === 'low' ? 'Low risk' :
                   result.expiryRisk === 'medium' ? 'Medium risk' :
                   'High risk (dynamic)'}
                </p>
              </div>
            </div>

            <div>
              <p className="text-[10px] font-semibold text-muted-foreground/70 uppercase tracking-wider mb-1">Decoded Content</p>
              <div className="rounded-lg bg-muted/50 border border-border/30 p-3">
                <pre className="text-xs text-foreground whitespace-pre-wrap break-all font-mono">
                  {maskSensitive(result.decodedData)}
                </pre>
              </div>
              <p className="text-[10px] text-muted-foreground/60 mt-1">Sensitive data (phone, email, passwords) is masked for privacy.</p>
            </div>
          </div>

          {/* Image preview */}
          {imagePreview && (
            <div className="rounded-xl border border-border/40 bg-card p-4 text-center">
              <img src={imagePreview} alt="Uploaded QR code" className="max-w-[200px] mx-auto rounded-lg" />
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-3">
            <Button onClick={handleReset} variant="outline" size="sm">
              <RefreshCw className="h-4 w-4 mr-2" />
              Check Another QR Code
            </Button>
          </div>
        </div>
      )}

      {/* Privacy note */}
      {result.status === 'idle' && (
        <div className="mt-6 flex items-start gap-2 p-3 rounded-lg bg-muted/30 border border-border/20">
          <Shield className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
          <p className="text-xs text-muted-foreground leading-relaxed">
            Your QR code image is processed entirely in your browser. No image data is sent to any server. Sensitive information like phone numbers and passwords is masked in the results.
          </p>
        </div>
      )}
    </div>
  );
}
