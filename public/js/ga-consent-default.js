// ═══════════════════════════════════════════════════════════════════════════
// GA4 Consent Default — Google Consent Mode v2 (v51-parity port)
// ═══════════════════════════════════════════════════════════════════════════
// ⚠️ SOURCE OF TRUTH: the INLINE consent script in src/app/layout.tsx <head>.
//    Since v50 the production path is INLINE (the external <script src> was
//    render-blocking — Lighthouse wasted ~500ms on throttled mobile — and the
//    unminified-javascript audit flagged it). This file is the v51-PARITY
//    back-compat copy kept on disk ONLY so long-cached HTML / offline PWA
//    snapshots from the v40-era (which reference it via <script src>) keep
//    working with today's semantics.
//
// v3 (old content of this file) was DANGEROUSLY STALE: it had no /cdn-cgi/
// trace geo-fallback, no cookie write-back, no XX/T1 guards and never fired
// the 'qre-geo-settled' event / window.__qreGeoSettled that
// GoogleAnalytics.tsx (whenGeoSettled) waits for. Anyone switching layout.tsx
// back to this file would have silently regressed the v51 GA4 data-loss fix
// (every non-EU pageview sent as gcs=G100). This port eliminates that trap:
// the file is now semantically identical to the inline script.
//
// v51 GEO FALLBACK (GA4 data-loss fix) — ported verbatim from layout.tsx:
//   When the qrendless-country cookie is missing (CDN-cache bypasses any edge
//   cookie-setter), fetch same-origin /cdn-cgi/trace (Cloudflare edge
//   endpoint, never cached, zero Functions quota), read loc=XX, write the
//   cookie client-side (same 30-day spec) and apply the same geo auto-grant
//   rules (non-EU only, GPC respected, XX/T1 ignored, legacy stored choices
//   never overridden). EU visitors stay denied. Then dispatch
//   'qre-geo-settled' + set window.__qreGeoSettled so GoogleAnalytics holds
//   the first page_view until the geo decision is final.
//
// MUST remain the FIRST Google tag on any page that loads it (synchronous,
// before gtag.js / AdSense). Covered by CSP script-src 'self' (no inline
// hash needed).
// ═══════════════════════════════════════════════════════════════════════════
(function () {
  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { window.dataLayer.push(arguments); };

  // ── GDPR country list (EU/EEA/UK/CH) — identical to layout.tsx inline ──
  var GDPR_COUNTRIES = {
    AT: 1, BE: 1, BG: 1, HR: 1, CY: 1, CZ: 1, DK: 1, EE: 1, FI: 1, FR: 1,
    DE: 1, GR: 1, HU: 1, IE: 1, IT: 1, LV: 1, LT: 1, LU: 1, MT: 1, NL: 1,
    PL: 1, PT: 1, RO: 1, SK: 1, SI: 1, ES: 1, SE: 1, IS: 1, LI: 1, NO: 1,
    GB: 1, CH: 1,
  };

  // ── 1. Consent Mode v2 default: everything denied (fail-closed) ──
  gtag('consent', 'default', {
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
    analytics_storage: 'denied',
    functionality_storage: 'granted',
    security_storage: 'granted',
    wait_for_update: 500,
    url_passthrough: true,
    ads_data_redaction: true,
    cookie_flags: 'SameSite=None;Secure',
  });

  // ── 2. GPC (Global Privacy Control) — overrides even non-EU auto-grant ──
  var gpcActive = false;
  try { if (navigator.globalPrivacyControl === true) gpcActive = true; } catch (e) {}

  // ── 3. Read qrendless-country cookie if the edge/trace already set it ──
  var visitorCountry = '';
  try {
    var m = document.cookie.match(/qrendless-country=([A-Z]{2})/);
    if (m) visitorCountry = m[1];
  } catch (e) {}

  // ── 4. Synchronous auto-grant for known non-GDPR countries ──
  // XX (unknown) and T1 (Cloudflare tor exit label) are NOT trusted here —
  // only a real 2-letter country code grants consent before gtag.js loads.
  if (!gpcActive && visitorCountry && visitorCountry !== 'XX' && visitorCountry !== 'T1' && !GDPR_COUNTRIES[visitorCountry]) {
    gtag('consent', 'update', {
      ad_storage: 'granted',
      ad_user_data: 'granted',
      ad_personalization: 'granted',
      analytics_storage: 'granted',
    });
  }

  // ── 5. Honor previously-saved banner choice (localStorage override) ──
  // Legacy stored choices are never overridden by the geo auto-grant.
  try {
    var stored = localStorage.getItem('qrendless-cookie-consent');
    if (stored) {
      var p = JSON.parse(stored);
      if (p && typeof p === 'object') {
        if (p.analytics === true) {
          gtag('consent', 'update', { analytics_storage: 'granted' });
        } else if (p.analytics === false) {
          gtag('consent', 'update', { analytics_storage: 'denied' });
        }
        if (p.advertising === true) {
          gtag('consent', 'update', {
            ad_storage: 'granted',
            ad_user_data: 'granted',
            ad_personalization: 'granted',
          });
        } else if (p.advertising === false) {
          gtag('consent', 'update', {
            ad_storage: 'denied',
            ad_user_data: 'denied',
            ad_personalization: 'denied',
          });
        }
      }
    }
  } catch (e) {}

  // ── 6. Geo settle signal (GoogleAnalytics.whenGeoSettled depends on it) ──
  function __qreGeoDone() {
    if (!window.__qreGeoSettled) {
      window.__qreGeoSettled = true;
      try { window.dispatchEvent(new Event('qre-geo-settled')); } catch (e) {}
    }
  }

  // ── 7. v51 geo fallback: cookie missing → /cdn-cgi/trace → cookie + grant ──
  if (visitorCountry) {
    __qreGeoDone();
  } else {
    try {
      fetch('/cdn-cgi/trace')
        .then(function (r) { return r.text(); })
        .then(function (t) {
          try {
            var m2 = t.match(/loc=([A-Z]{2})/);
            var c2 = m2 ? m2[1] : '';
            if (c2 && c2 !== 'XX' && c2 !== 'T1') {
              // Same 30-day cookie spec as the (historical) edge setter.
              document.cookie = 'qrendless-country=' + c2 + '; Path=/; Max-Age=2592000; SameSite=Lax; Secure';
              var p2 = null;
              try {
                var l2 = localStorage.getItem('qrendless-cookie-consent');
                p2 = l2 ? JSON.parse(l2) : null;
              } catch (e2) {}
              if (!gpcActive && !GDPR_COUNTRIES[c2]) {
                var up = {};
                if (!p2 || p2.analytics !== false) { up.analytics_storage = 'granted'; }
                if (!p2 || p2.advertising !== false) {
                  up.ad_storage = 'granted';
                  up.ad_user_data = 'granted';
                  up.ad_personalization = 'granted';
                }
                if (Object.keys(up).length) { gtag('consent', 'update', up); }
              }
            }
          } catch (e3) {}
          __qreGeoDone();
        })
        .catch(function () { __qreGeoDone(); });
    } catch (e4) {
      __qreGeoDone();
    }
  }
})();
