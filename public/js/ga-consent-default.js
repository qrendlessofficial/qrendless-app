// ═══════════════════════════════════════════════════════════════════════════
// GA4 Consent Default — Google Consent Mode v2
// ═══════════════════════════════════════════════════════════════════════════
// This script MUST be the FIRST Google tag on the page.
// It sets default consent to 'denied' before any Google scripts load.
//
// CRITICAL FIX: Also checks localStorage for existing consent.
// If the user already consented (non-EU auto-accept or previously accepted),
// consent is granted IMMEDIATELY — before gtag.js even loads.
// This fixes the bug where GA4 loaded but never sent data because consent
// was never updated from 'denied' to 'granted'.
// ═══════════════════════════════════════════════════════════════════════════

// Initialize dataLayer and gtag function
window.dataLayer = window.dataLayer || [];
window.gtag = function gtag() {
  window.dataLayer.push(arguments);
};

// Set default consent to 'denied' (GDPR Consent Mode v2)
gtag('consent', 'default', {
  'ad_storage': 'denied',
  'ad_user_data': 'denied',
  'ad_personalization': 'denied',
  'analytics_storage': 'denied',
  'functionality_storage': 'granted',
  'security_storage': 'granted',
  'wait_for_update': 500,
  'url_passthrough': true,
  'cookie_flags': 'SameSite=None;Secure'
});

// CRITICAL FIX: Check localStorage for existing consent IMMEDIATELY.
// This runs synchronously in the <head> BEFORE gtag.js loads.
// If the user already consented (non-EU auto-accept), grant consent now
// so GA4 starts tracking the moment gtag.js loads.
try {
  var stored = localStorage.getItem('qrendless-cookie-consent');
  if (stored) {
    var parsed = JSON.parse(stored);
    if (parsed.analytics) {
      gtag('consent', 'update', { 'analytics_storage': 'granted' });
    }
    if (parsed.advertising) {
      gtag('consent', 'update', {
        'ad_storage': 'granted',
        'ad_user_data': 'granted',
        'ad_personalization': 'granted'
      });
    }
  }
} catch (e) {
  // localStorage unavailable or parse error — consent stays 'denied'
}
