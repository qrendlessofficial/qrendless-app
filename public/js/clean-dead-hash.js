// ═══════════════════════════════════════════════════════════════════════════
// clean-dead-hash — removes dead "#main-content" URL fragments (owner request)
// ═══════════════════════════════════════════════════════════════════════════
// EXTERNALIZED from layout.tsx (previously next/script inline with
// dangerouslySetInnerHTML). Why external matters:
//   • next/script inline + strategy="afterInteractive" is injected at RUNTIME
//     — it never appears in static HTML, so build-time CSP hash scanners can
//     never see it. Under a hash-only script-src (A+ path) it would be
//     silently blocked. An external file is covered by CSP script-src 'self'
//     forever, no hash needed.
//   • Zero behavioral change: identical code, loaded after hydration exactly
//     as before (strategy="afterInteractive" in layout.tsx).
//
// The skip-link pattern was fully removed site-wide, but old links/bookmarks
// ending in #main-content kept the hash visible in the address bar. This swaps
// it to the clean URL (no reload, no history entry, no scroll). Exact-match
// only, so #design= hashes, tool modes and every real in-page anchor are
// untouched.
//
// NOTE: this file must stay byte-stable; /js/* is cached 24h (max-age=86400).
// ═══════════════════════════════════════════════════════════════════════════
(function(){var BAD='#main-content';function clean(){if(window.location.hash===BAD){window.history.replaceState(null,'',window.location.pathname+window.location.search);}}clean();window.addEventListener('hashchange',clean);})();
