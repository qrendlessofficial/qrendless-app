/**
 * GA4 Consent Default (GDPR Consent Mode v2)
 * ═══════════════════════════════════════════════════════════════════════════
 * MUST be the FIRST Google tag on the page — sets default consent
 * to 'denied' before any Google scripts load. This ensures no
 * analytics data is collected until the user explicitly consents.
 *
 * This script is loaded externally (not inline) to allow CSP
 * script-src WITHOUT 'unsafe-inline' — major XSS defense improvement.
 * Covered by 'self' in the CSP script-src directive.
 *
 * Loaded synchronously from layout.tsx <head> to guarantee it
 * executes BEFORE any async/defer Google scripts.
 *
 * When GoogleAnalytics component loads gtag.js (after consent is
 * given), it calls gtag('consent', 'update', { analytics_storage: 'granted' })
 * to enable tracking.
 */
window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('consent', 'default', {
  'analytics_storage': 'denied',
  'ad_storage': 'denied',
  'ad_user_data': 'denied',
  'ad_personalization': 'denied',
  'wait_for_update': 500,
  'url_passthrough': true,
  'cookie_flags': 'SameSite=None;Secure'
});
