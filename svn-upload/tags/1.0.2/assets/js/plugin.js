/* QREndlessPro QR Tools — Plugin JavaScript
 * Lightweight frontend JS for iframe lazy-loading and analytics
 * Version: 1.0.0
 */

(function() {
  'use strict';

  // ─── Lazy-load iframes when they enter the viewport ──────────────
  function initLazyIframes() {
    var iframes = document.querySelectorAll('.qrendlesspro-iframe[loading="lazy"], .qrendlesspro-iframe-shortcode[loading="lazy"]');

    if (!iframes.length) return;

    // If IntersectionObserver is available, use it
    if ('IntersectionObserver' in window) {
      var observer = new IntersectionObserver(function(entries) {
        entries.forEach(function(entry) {
          if (entry.isIntersecting) {
            var iframe = entry.target;
            // Iframe already has loading="lazy" — browser handles it
            // Just add a loaded class for styling
            iframe.addEventListener('load', function() {
              iframe.classList.add('qrendlesspro-loaded');
            });
            observer.unobserve(iframe);
          }
        });
      }, {
        rootMargin: '200px 0px',
        threshold: 0.01
      });

      iframes.forEach(function(iframe) {
        observer.observe(iframe);
      });
    }
  }

  // ─── Track page view via AJAX (if analytics enabled) ───────────
  function trackPageView() {
    if (typeof qrendlesspro === 'undefined' || !qrendlesspro.ajaxUrl) return;

    // Check if this is a tool page
    var toolPage = document.querySelector('.qrendlesspro-tool-page');
    if (!toolPage) return;

    // Determine which tool from the page content
    var toolKey = '';
    var iframes = document.querySelectorAll('.qrendlesspro-iframe');
    for (var i = 0; i < iframes.length; i++) {
      var src = iframes[i].getAttribute('src') || '';
      if (src.indexOf('qr-generator') > -1) toolKey = 'qr-generator';
      else if (src.indexOf('bulk-qr') > -1) toolKey = 'bulk-qr';
      else if (src.indexOf('qr-customize') > -1) toolKey = 'qr-customize';
      else if (src.indexOf('qr-scanner') > -1) toolKey = 'qr-scanner';
      else if (src.indexOf('qr-enhancer') > -1) toolKey = 'qr-enhancer';
      else if (src.indexOf('qr-decoder') > -1) toolKey = 'qr-decoder';
    }

    if (!toolKey) return;

    // Send AJAX request
    var xhr = new XMLHttpRequest();
    xhr.open('POST', qrendlesspro.ajaxUrl);
    xhr.setRequestHeader('Content-Type', 'application/x-www-form-urlencoded');
    xhr.send(
      'action=qrendlesspro_track_scan' +
      '&nonce=' + encodeURIComponent(qrendlesspro.nonce) +
      '&tool=' + encodeURIComponent(toolKey) +
      '&post_id=' + encodeURIComponent(qrendlesspro.postId || 0) +
      '&url=' + encodeURIComponent(window.location.href)
    );
  }

  // ─── Init on DOM ready ──────────────────────────────────────────
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function() {
      initLazyIframes();
      setTimeout(trackPageView, 1000); // Delay tracking to avoid bounce
    });
  } else {
    initLazyIframes();
    setTimeout(trackPageView, 1000);
  }
})();
