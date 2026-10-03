/**
 * Client-side URL safety validator — prevents SSRF to localhost/private IPs.
 * Used by barcode-lookup and html-to-pdf tools.
 */

export function isUrlSafe(urlStr: string): boolean {
  try {
    const url = new URL(urlStr);
    // Only allow http/https
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return false;
    // Block localhost
    const host = url.hostname.toLowerCase();
    if (host === 'localhost' || host === '127.0.0.1' || host === '0.0.0.0') return false;
    if (host === '::1' || host === '[::1]') return false;
    // Block private IP ranges
    if (/^10\.\d+\.\d+\.\d+$/.test(host)) return false;
    if (/^192\.168\.\d+\.\d+$/.test(host)) return false;
    if (/^172\.(1[6-9]|2\d|3[01])\.\d+\.\d+$/.test(host)) return false;
    // Block .local and .internal TLDs
    if (host.endsWith('.local') || host.endsWith('.internal')) return false;
    return true;
  } catch {
    return false;
  }
}
