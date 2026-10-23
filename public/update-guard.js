/* QREndless Update Guard v3 - detects a new deploy and offers to refresh.
   Probe: /version.json (static, _routes.json-excluded => zero counted load).
   Toast-only: never auto-reloads (tools hold unsaved user state). */
(function () {
  var mine = null, last = 0, GAP = 5 * 60 * 1000; // one check per 5 minutes max

  function showToast() {
    if (document.getElementById('ug-toast')) return;
    var t = document.createElement('div');
    t.id = 'ug-toast';
    t.setAttribute('role', 'status');
    t.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:24px;z-index:2147483647;background:#111827;color:#fff;padding:12px 18px;border-radius:9999px;font:500 14px system-ui;box-shadow:0 8px 24px rgba(0,0,0,.35);cursor:pointer;';
    t.textContent = 'New version available - tap to update';
    t.onclick = function () { location.reload(); };
    document.body.appendChild(t);
  }

  function check(force) {
    var now = Date.now();
    if (!force && now - last < GAP) return;
    last = now;
    fetch('/version.json?ug=' + now, { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        var sig = (j && j.buildId) ? j.buildId : null;
        if (!sig) return;
        if (mine === null) { mine = sig; return; } // first fetch = this tab's version
        if (sig !== mine) showToast();
      })
      .catch(function () {});
  }

  document.addEventListener('visibilitychange', function () { if (!document.hidden) check(false); });
  window.addEventListener('pageshow', function (e) { if (e.persisted) check(false); });
  window.addEventListener('focus', function () { check(false); });
  setInterval(function () { check(false); }, 10 * 60 * 1000);
  setTimeout(function () { check(true); }, 15000);
})();
