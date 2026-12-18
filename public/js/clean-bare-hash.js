// ═══════════════════════════════════════════════════════════════════════════
// clean-bare-hash — permanently kills bare in-page hash URLs (owner request)
// ═══════════════════════════════════════════════════════════════════════════
// The owner removed every crawlable in-page hash link (#qre-main,
// #qr-code-comparison, #tool, ...). This script is the permanent guarantee
// layer so hash URLs can never appear again, anywhere:
//
//   1) ADDRESS-BAR SCRUB — if the page is opened with a bare fragment
//      (old bookmark, legacy link, typo), the URL is replaced with the clean
//      URL via history.replaceState: no reload, no redirect, no 404, no
//      history entry, scroll position kept.
//
//   2) CLICK INTERCEPTION — any remaining in-page anchor (<a href="#...">,
//      e.g. "Open the tool" CTAs) still jumps smoothly, but the fragment is
//      NEVER written into the address bar.
//
// Safety rules:
//   • ONLY bare word fragments are touched: /^#[A-Za-z][A-Za-z0-9_-]*$/
//     (e.g. "#tool", "#qre-main"). Real app hashes like "#design=..." or
//     "#...&design=..." contain '=' or '&' and are NEVER scrubbed.
//   • External file (like clean-dead-hash.js): covered by CSP script-src
//     'self' forever — no hash-mode CSP changes needed.
//   • Zero behavior change otherwise; failures are fully try/caught.
// ═══════════════════════════════════════════════════════════════════════════
(function () {
  var BARE = /^#[A-Za-z][A-Za-z0-9_-]*$/;
  function cleanUrl() {
    return window.location.pathname + window.location.search;
  }
  function scrub() {
    try {
      if (BARE.test(window.location.hash)) {
        window.history.replaceState(null, '', cleanUrl());
      }
    } catch (e) { /* never break the page */ }
  }
  scrub();
  window.addEventListener('hashchange', scrub);
  document.addEventListener(
    'click',
    function (ev) {
      try {
        var t = ev.target;
        var a = t && t.closest ? t.closest('a[href^="#"]') : null;
        if (!a) return;
        var href = a.getAttribute('href');
        if (!href || !BARE.test(href)) return;
        ev.preventDefault();
        var el = document.getElementById(href.slice(1));
        if (el && el.scrollIntoView) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
        if (BARE.test(window.location.hash)) {
          window.history.replaceState(null, '', cleanUrl());
        }
      } catch (e) { /* never break the page */ }
    },
    false
  );
})();
