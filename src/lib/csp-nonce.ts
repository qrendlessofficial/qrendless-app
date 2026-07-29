/**
 * CSP Nonce Utility for Client Components
 * ─────────────────────────────────────────────────────────────────────────────
 * Reads the CSP nonce from the <meta name="csp-nonce"> tag injected by the
 * server layout. This allows client components (like ThemeProvider) to pass
 * the nonce to their inline <script> tags, ensuring compliance with the
 * nonce-based Content-Security-Policy.
 *
 * The nonce is already visible in the HTML source (it's in the <html> tag's
 * nonce attribute and the CSP header), so exposing it via a meta tag adds
 * no additional security risk.
 */

/**
 * Get the CSP nonce from the <meta name="csp-nonce"> tag.
 * Returns undefined if the meta tag doesn't exist (e.g., during SSR).
 */
export function getCspNonce(): string | undefined {
  if (typeof document === 'undefined') return undefined;
  const meta = document.querySelector('meta[name="csp-nonce"]');
  return meta?.getAttribute('content') ?? undefined;
}
