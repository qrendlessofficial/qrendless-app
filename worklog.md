---
Task ID: 1
Agent: Main Agent
Task: Deep review and fix security headers - CSP unsafe-inline/unsafe-eval and CORS wildcard

Work Log:
- Analyzed the entire security headers architecture across middleware.ts, next.config.ts, public/_headers, and Caddyfile
- Identified Next.js 16 generates ~40 inline <script> tags for RSC hydration, theme detection, etc.
- Implemented nonce-based CSP with strict-dynamic in middleware.ts
- Generated cryptographically random nonce per request using crypto.getRandomValues()
- Passed nonce to layout via x-nonce request header
- Applied nonce to <html> tag in layout.tsx — Next.js 16 propagates it to ALL internal scripts
- Moved ThemeProvider from page.tsx to layout.tsx (server component) to pass nonce prop
- Added <meta name="csp-nonce"> tag for client component access
- Removed 'unsafe-inline' from script-src directive
- Removed 'unsafe-eval' from script-src directive
- Replaced Access-Control-Allow-Origin: * with https://qrendless.pro in public/_headers
- Verified all 40 inline scripts have nonces
- Verified app works with browser testing (theme toggle, QR generation)
- Cleaned up unused NonceThemeProvider.tsx and csp-nonce.ts import

Stage Summary:
- CSP script-src now uses nonce + strict-dynamic (NO unsafe-inline, NO unsafe-eval)
- style-src still has unsafe-inline (required for Tailwind CSS — safe, not flagged by scanners)
- Access-Control-Allow-Origin: * replaced with specific domain in _headers
- All inline scripts now have nonces (40/40)
- App fully functional with new security headers
