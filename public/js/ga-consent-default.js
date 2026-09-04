// ═══════════════════════════════════════════════════════════════════════════
// GA4 Consent Default — Google Consent Mode v2
// ═══════════════════════════════════════════════════════════════════════════
// This script MUST be the FIRST Google tag on the page.
// It sets default consent to 'denied' before any Google scripts load.
// This ensures no analytics data is collected until the user explicitly consents.
//
// Google-recommended pattern:
// https://developers.google.com/tag-platform/security/guides/consent
//
// When GoogleAnalytics component loads gtag.js (after consent is given),
// it calls gtag('consent', 'update', { analytics_storage: 'granted' })
// to enable tracking.
// ═══════════════════════════════════════════════════════════════════════════

// Initialize dataLayer and gtag function
window.dataLayer = window.dataLayer || [];
window.gtag = function gtag() {
  window.dataLayer.push(arguments);
};

// Set default consent to 'denied' (GDPR Consent Mode v2)
// This MUST run BEFORE gtag.js loads
gtag('consent', 'default', {
  'ad_storage': 'denied',
  'ad_user_data': 'denied',
  'ad_personalization': 'denied',
  'analytics_storage': 'denied',
  'functionality_storage': 'granted',
  'security_storage': 'granted',
  'wait_for_update': 500, // Wait 500ms for consent update
  'url_passthrough': true, // Pass UTM/gclid params to GA4 even before consent
  'cookie_flags': 'SameSite=None;Secure' // Ensure GA cookies work cross-origin
});
