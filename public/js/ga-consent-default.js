// ═══════════════════════════════════════════════════════════════════════════
// GA4 Consent Default — Google Consent Mode v2 (v3 — race-condition-free)
// ═══════════════════════════════════════════════════════════════════════════
// This script MUST be the FIRST Google tag on the page.
// Loaded SYNCHRONOUSLY (no async/defer) in <head> via layout.tsx.
//
// v3 — fixes the GA4 tracking race condition that lost ~94% of visitors
// (CF shows ~500, GA4 showed ~20-30 = only returning visitors were counted).
//
// ROOT CAUSE OF THE OLD BUG:
//   <head> → consent:default = denied
//   gtag.js loads → page_view fires with consent=denied → GA4 drops it ❌
//   React hydrates → useEffect → fetch("/cdn-cgi/trace") → ~1-2s later
//     → consent granted ⏰ TOO LATE — bounce visitor already invisible
//
// v3 FIX (this script):
//   <head> → consent:default = denied
//   <head> → read qrendless-country cookie (set by Cloudflare Pages Function
//           at the edge, zero network cost, BEFORE HTML is served)
//   <head> → if non-GDPR country → consent GRANTED immediately
//   <head> → if GDPR country OR cookie missing → stay denied (fail-closed)
//   gtag.js loads → page_view fires with correct consent → COUNTED ✅
//
// SAFETY LAYERS (added in v3):
//   - ads_data_redaction: true → while consent is denied, ad IDs are
//     stripped from every ping (strongest GDPR posture, $0 cost)
//   - GPC support → if browser sends Global Privacy Control signal
//     (CCPA/CPRA/CPA/CTDPA), enforce deny-all regardless of geo
//   - fail-closed → if cookie missing (proxy, Tor, local dev), treat as
//     GDPR region (banner shown, no tracking) — never track without consent
// ═══════════════════════════════════════════════════════════════════════════

// Initialize dataLayer and gtag shim
window.dataLayer = window.dataLayer || [];
window.gtag = function gtag() {
  window.dataLayer.push(arguments);
};

// ─── GDPR country list (EU/EEA/UK/CH) ─────────────────────────────────────
// These regions require explicit consent before any tracking.
// All other countries (IN, US, BR, etc.) have no cookie consent requirement.
var GDPR_COUNTRIES = {
  AT: 1, BE: 1, BG: 1, HR: 1, CY: 1, CZ: 1, DK: 1, EE: 1, FI: 1, FR: 1,
  DE: 1, GR: 1, HU: 1, IE: 1, IT: 1, LV: 1, LT: 1, LU: 1, MT: 1, NL: 1,
  PL: 1, PT: 1, RO: 1, SK: 1, SI: 1, ES: 1, SE: 1,
  IS: 1, LI: 1, NO: 1, GB: 1, CH: 1,
};

// ─── 1. Default consent = denied (GDPR Consent Mode v2) ─────────────────────
// ads_data_redaction: true = while denied, strip ad IDs from all pings
//   → strongest privacy posture, no ad click attribution until consent
//   → recommended by Google for GDPR/CCPA compliance
// url_passthrough: true = pass UTM/gclid params through to GA4 even when
//   denied, so when consent IS granted later, the original ad attribution
//   is preserved (helps non-EU users who don't see a banner but for whom
//   the cookie hasn't been set yet on first request)
// wait_for_update: 500 = wait up to 500ms for a consent update before
//   firing the page_view (gives the banner a chance to be clicked on
//   slow connections; for non-EU users, consent is already granted in
//   this script, so the wait is irrelevant)
gtag('consent', 'default', {
  'ad_storage': 'denied',
  'ad_user_data': 'denied',
  'ad_personalization': 'denied',
  'analytics_storage': 'denied',
  'functionality_storage': 'granted',
  'security_storage': 'granted',
  'wait_for_update': 500,
  'url_passthrough': true,
  'ads_data_redaction': true,
  'cookie_flags': 'SameSite=None;Secure',
});

// ─── 2. GPC (Global Privacy Control) — US state privacy laws ───────────────
// CCPA/CPRA (California), CPA (Colorado), CTDPA (Connecticut), VCDPA
// (Virginia) all require honoring GPC signals. If the browser sends
// navigator.globalPrivacyControl === true, treat as a "do not sell/share"
// request and deny all advertising. Analytics can still be granted if the
// user explicitly accepts (via banner) — but no auto-grant.
var gpcActive = false;
try {
  if (navigator.globalPrivacyControl === true) {
    gpcActive = true;
  }
} catch (e) {
  // navigator.globalPrivacyControl not supported on old browsers — ignore
}

// ─── 3. Read country from cookie (set by Cloudflare Pages Function) ────────
// The cookie is set on EVERY request at the Cloudflare edge (see
// functions/_middleware.js). On a first-time visitor's first page load,
// the cookie is already in document.cookie by the time this script runs
// — no async fetch, no race condition.
var visitorCountry = '';
try {
  var cookieMatch = document.cookie.match(/qrendless-country=([A-Z]{2})/);
  if (cookieMatch) {
    visitorCountry = cookieMatch[1];
  }
} catch (e) {
  // document.cookie unavailable — leave empty, fail-closed below
}

// ─── 4. Auto-grant consent for non-GDPR visitors (synchronous, before gtag.js) ─
// Conditions:
//   - Country is known (cookie set by CF Function)
//   - Country is NOT in GDPR list (no consent law applies)
//   - GPC not active (GPC overrides even non-GDPR visitors)
// Result: page_view fires with consent=granted → GA4 counts the visitor ✅
if (!gpcActive && visitorCountry && !GDPR_COUNTRIES[visitorCountry]) {
  gtag('consent', 'update', {
    'ad_storage': 'granted',
    'ad_user_data': 'granted',
    'ad_personalization': 'granted',
    'analytics_storage': 'granted',
  });
}
// If visitorCountry is empty (no cookie) → fail-closed: stay denied.
// If visitorCountry is in GDPR list → fail-closed: stay denied until banner click.
// If GPC active → fail-closed: stay denied, banner (if any) decides.

// ─── 5. Honor previously-saved banner choice (localStorage override) ──────
// For EU visitors who already accepted via the banner, localStorage has
// their choice. Grant consent based on that (overrides the auto-grant above,
// which only ran for non-GDPR visitors).
//
// For non-EU visitors, the auto-grant at step 4 already fired; this step
// is a no-op (or sets the same granted state).
//
// For EU visitors who REJECTED via the banner, localStorage has
// analytics:false / advertising:false → we explicitly re-deny (in case
// the auto-grant somehow fired, e.g. cookie says non-EU but localStorage
// has an EU visitor's prior choice — belt-and-suspenders).
try {
  var stored = localStorage.getItem('qrendless-cookie-consent');
  if (stored) {
    var parsed = JSON.parse(stored);
    if (parsed && typeof parsed === 'object') {
      if (parsed.analytics === true) {
        gtag('consent', 'update', { 'analytics_storage': 'granted' });
      } else if (parsed.analytics === false) {
        gtag('consent', 'update', { 'analytics_storage': 'denied' });
      }
      if (parsed.advertising === true) {
        gtag('consent', 'update', {
          'ad_storage': 'granted',
          'ad_user_data': 'granted',
          'ad_personalization': 'granted',
        });
      } else if (parsed.advertising === false) {
        gtag('consent', 'update', {
          'ad_storage': 'denied',
          'ad_user_data': 'denied',
          'ad_personalization': 'denied',
        });
      }
    }
  }
} catch (e) {
  // localStorage unavailable or parse error — consent stays at default
}
