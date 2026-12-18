/* ═══════════════════════════════════════════════════════════════════════════
   QREndless Crash Monitor — Admin Dashboard logic (vanilla JS, zero deps)
   Endpoint auto-detect: production /api/crash/* first, sandbox gateway
   (?XTransformPort=3030) fallback. Auth: Bearer <key> — dedicated
   SITE_CRASH_MONITOR variable first, shared ADMIN_TOKEN fallback.
   ═══════════════════════════════════════════════════════════════════════════ */

(function () {
  'use strict';

  // ── State ──────────────────────────────────────────────────────────────
  var state = {
    base: null,            // e.g. '/api/crash/issues' (may carry XTransformPort)
    key: null,
    issues: [],
    stats: null,
    seen: {},              // fingerprints already seen (for NEW badges)
    expanded: {},          // fingerprint → card is open (survives auto-refresh)
    eventsCache: {},       // fingerprint → raw events (avoids refetch on re-render)
    firstLoad: true,
    timer: null,
    autoRefresh: true,
  };

  // ── Tiny DOM helpers ───────────────────────────────────────────────────
  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function relTime(ts) {
    if (!ts) return '—';
    var diff = Date.now() - Number(ts);
    if (diff < 60e3) return Math.max(1, Math.round(diff / 1e3)) + 's ago';
    if (diff < 3600e3) return Math.round(diff / 60e3) + 'm ago';
    if (diff < 86400e3) return Math.round(diff / 3600e3) + 'h ago';
    return Math.round(diff / 86400e3) + 'd ago';
  }

  var toastTimer = null;
  function toast(msg, kind) {
    var t = $('toast');
    t.textContent = msg;
    t.dataset.kind = kind || 'ok';
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.hidden = true; }, 4200);
  }

  // ── Endpoint detection ─────────────────────────────────────────────────
  function headers() {
    return { 'Authorization': 'Bearer ' + state.key, 'Content-Type': 'application/json' };
  }
  function probe(url) {
    return fetch(url, { headers: headers(), cache: 'no-store' })
      .then(function (r) { return r.status === 200 || r.status === 403; }) // 403 = endpoint exists, key checked separately
      .catch(function () { return false; });
  }
  function detectBase() {
    // Production Pages Function first, sandbox gateway mirror second.
    return probe('/api/crash/issues').then(function (ok) {
      if (ok) return '/api/crash/issues';
      return probe('/api/crash/issues?XTransformPort=3030').then(function (ok2) {
        return ok2 ? '/api/crash/issues?XTransformPort=3030' : null;
      });
    });
  }

  // ── Data loading ───────────────────────────────────────────────────────
  function apiQuery(name, params) {
    // '/api/crash/issues?XTransformPort=3030' + 'events' → '/api/crash/events?XTransformPort=3030'
    // (segment replace keeps the gateway query param in the right place)
    var base = state.base.replace('/issues', '/' + name);
    var sep = base.indexOf('?') !== -1 ? '&' : '?';
    return params ? base + sep + params : base;
  }

  function load(quiet) {
    if (!state.base) return;
    var status = $('statusFilter').value || 'active';
    fetch(apiQuery('issues', 'status=' + encodeURIComponent(status)), { headers: headers(), cache: 'no-store' })
      .then(function (r) {
        if (r.status === 403) throw new Error('forbidden');
        if (!r.ok) throw new Error('http ' + r.status);
        return r.json();
      })
      .then(function (data) {
        var prevIssues = state.firstLoad ? [] : state.issues;
        state.issues = data.issues || [];
        state.stats = data.stats || null;

        // Detect NEW issues (not present in the previous render).
        var prevFps = {};
        prevIssues.forEach(function (i) { prevFps[i.fingerprint] = true; });
        state.issues.forEach(function (i) {
          if (!state.seen[i.fingerprint]) {
            i.isNew = !state.firstLoad && Number(i.first_seen) > Date.now() - 120e3;
            state.seen[i.fingerprint] = true;
          }
          if (!prevFps[i.fingerprint] && !state.firstLoad && i.status !== 'resolved') {
            announceNew(i);
          }
        });

        render();
        state.firstLoad = false;
        failCount = 0; // verified authenticated load — lockout ladder resets
        sessionStorage.setItem('crash-seen', JSON.stringify(Object.keys(state.seen)));
      })
      .catch(function (err) {
        if (err.message === 'forbidden') {
          // Wrong token at connect OR token rotated mid-session → hard logout
          // with lockout (never leave a rejected key in storage).
          authFailed('Admin token rejected (403).');
        } else if (!quiet) {
          toast('Failed to load: ' + err.message, 'err');
        }
      });
  }

  function announceNew(issue) {
    if (issue.isNew) toast('NEW ' + issue.severity + ': ' + issue.message.slice(0, 90), issue.severity === 'warning' ? 'ok' : 'err');
    try {
      if ($('notifyToggle').checked && window.Notification && Notification.permission === 'granted' && issue.severity !== 'warning') {
        new Notification('QREndless crash: ' + issue.severity, {
          body: issue.message.slice(0, 120) + (issue.url ? ' — ' + issue.url : ''),
          tag: issue.fingerprint,
        });
      }
    } catch (e) { /* notifications are best-effort */ }
  }

  // ── Rendering ──────────────────────────────────────────────────────────
  function render() {
    renderStats();
    renderBreakdown();
    renderIssues();
  }

  function renderStats() {
    var row = $('statsRow');
    row.textContent = '';
    var byStatus = {};
    var totalCrashes = 0;
    (state.stats && state.stats.byStatus || []).forEach(function (s) {
      byStatus[s.status] = s;
      totalCrashes += Number(s.crashes || 0);
    });
    var open = byStatus.open || { issues: 0, crashes: 0 };
    var regressed = byStatus.regressed || { issues: 0, crashes: 0 };
    var resolved = byStatus.resolved || { issues: 0, crashes: 0 };

    [
      { num: Number(open.issues) + Number(regressed.issues), lbl: 'Active issues', cls: open.issues > 0 ? 'open' : 'ok' },
      { num: regressed.issues, lbl: 'Regressed bugs', cls: regressed.issues > 0 ? 'regressed' : '' },
      { num: state.stats ? state.stats.crashes24h : 0, lbl: 'Crashes (24h)', cls: '' },
      { num: totalCrashes, lbl: 'Total crashes', cls: '' },
      { num: resolved.issues, lbl: 'Resolved issues', cls: 'ok' },
    ].forEach(function (card) {
      var d = el('div', 'stat ' + card.cls);
      d.appendChild(el('div', 'num', String(card.num)));
      d.appendChild(el('div', 'lbl', card.lbl));
      row.appendChild(d);
    });
  }

  function renderBreakdown() {
    var row = $('breakdownRow');
    row.textContent = '';
    if (!state.stats) return;
    [['Devices (OS)', state.stats.byOs], ['Browsers', state.stats.byBrowser], ['Device types', state.stats.byDevice]]
      .forEach(function (pair) {
        var title = pair[0], list = pair[1] || [];
        var box = el('div', 'bd');
        box.appendChild(el('h3', null, title));
        var max = 1;
        list.forEach(function (x) { max = Math.max(max, Number(x.crashes || 0)); });
        list.forEach(function (x) {
          var r = el('div', 'bar-row');
          r.appendChild(el('div', 'bar-label', x.label || 'Unknown'));
          var track = el('div', 'bar-track');
          var fill = el('div', 'bar-fill');
          fill.style.width = Math.round(100 * Number(x.crashes || 0) / max) + '%';
          track.appendChild(fill);
          r.appendChild(track);
          r.appendChild(el('div', 'bar-num', String(x.crashes)));
          box.appendChild(r);
        });
        if (!list.length) box.appendChild(el('div', 'bar-label', 'No data yet'));
        row.appendChild(box);
      });
  }

  function statusChip(status) {
    var c = el('span', 'chip');
    c.dataset.chip = 'status-' + status;
    c.textContent = status;
    return c;
  }
  function sevChip(sev) {
    var c = el('span', 'chip');
    c.dataset.chip = sev;
    c.textContent = sev;
    return c;
  }

  function renderIssues() {
    var list = $('issuesList');
    list.textContent = '';
    var term = ($('searchBox').value || '').toLowerCase().trim();

    var shown = 0;
    state.issues.forEach(function (issue) {
      var hay = (issue.message + ' ' + (issue.url || '') + ' ' + (issue.os || '') + ' ' + (issue.browser || '') + ' ' + issue.type + ' ' + issue.severity).toLowerCase();
      if (term && hay.indexOf(term) === -1) return;
      shown++;
      list.appendChild(issueCard(issue));
    });

    $('emptyState').hidden = shown > 0;
  }

  function issueCard(issue) {
    var card = el('div', 'issue');
    card.dataset.sev = issue.severity;
    if (issue.isNew) card.classList.add('open');

    // ── Head ──
    var head = el('div', 'issue-head');
    head.setAttribute('role', 'button');
    head.setAttribute('tabindex', '0');
    head.setAttribute('aria-expanded', 'false');
    head.appendChild(el('span', 'caret', '▸'));
    head.appendChild(sevChip(issue.severity));
    head.appendChild(statusChip(issue.status));
    if (issue.isNew) {
      var nb = el('span', 'chip new', 'NEW');
      head.appendChild(nb);
    }
    var msgBox = el('div', 'issue-msg');
    msgBox.appendChild(el('div', 'msg', issue.message));
    var os = [issue.os, issue.os_version].filter(Boolean).join(' ');
    var br = [issue.browser, issue.browser_version].filter(Boolean).join(' ');
    var meta = [
      issue.type + (typeof issue.httpStatus === 'number' && issue.httpStatus !== 0 ? ' · HTTP ' + issue.httpStatus : ''),
      (issue.url || '').replace(/^https?:\/\/[^/]+/, '') || 'no url',
      [os, br, issue.device].filter(Boolean).join(' · '),
      'seen ' + relTime(issue.last_seen) + ' · first ' + relTime(issue.first_seen),
      'release ' + (issue.release || 'unknown'),
    ].join('  |  ');
    msgBox.appendChild(el('div', 'meta', meta));
    head.appendChild(msgBox);
    head.appendChild(el('div', 'issue-count', 'x' + issue.count));

    function toggle() {
      var isOpen = card.classList.toggle('open');
      head.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      state.expanded[issue.fingerprint] = isOpen;
      if (isOpen && !state.eventsCache[issue.fingerprint]) {
        loadEvents(card, issue);
      }
    }
    head.addEventListener('click', toggle);
    head.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); }
    });

    // ── Body ──
    var body = el('div', 'issue-body');
    body.appendChild(el('h4', null, 'Latest report'));
    var pre = el('pre', 'stack main-stack');
    pre.textContent = issue.message +
      (issue.last_blob_key
        ? '\n(latest full dump archived: ' + issue.last_blob_key + ' — expand raw events below to view)'
        : '\n(expand raw events below for the full stack trace)');
    body.appendChild(pre);

    var actions = el('div', 'actions');
    if (issue.status === 'resolved') {
      var reopen = el('button', 'btn', 'Reopen');
      reopen.addEventListener('click', function () { resolveIssue(issue.fingerprint, 'open'); });
      actions.appendChild(reopen);
    } else {
      var res = el('button', 'btn primary', 'Mark resolved');
      res.addEventListener('click', function () { resolveIssue(issue.fingerprint, 'resolved'); });
      actions.appendChild(res);
    }
    var evBtn = el('button', 'btn subtle', 'Reload raw events');
    evBtn.addEventListener('click', function () { loadEvents(card, issue); });
    actions.appendChild(evBtn);
    body.appendChild(actions);

    var evBox = el('div', 'raw-events');
    evBox.setAttribute('data-evbox', '1');
    evBox.setAttribute('data-fp', issue.fingerprint);
    body.appendChild(evBox);

    // Re-apply expansion state after auto-refresh re-renders.
    if (state.expanded[issue.fingerprint]) {
      card.classList.add('open');
      head.setAttribute('aria-expanded', 'true');
      var cached = state.eventsCache[issue.fingerprint];
      if (cached) renderEvents(evBox, cached);
    }

    card.appendChild(head);
    card.appendChild(body);
    return card;
  }

  function loadEvents(card, issue) {
    var box = card.querySelector('[data-evbox]');
    if (!box) return;
    box.textContent = '';
    box.appendChild(el('div', 'raw-event', 'Loading raw events...'));
    fetch(apiQuery('events', 'fingerprint=' + encodeURIComponent(issue.fingerprint)), { headers: headers(), cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : Promise.reject(new Error('http ' + r.status)); })
      .then(function (data) {
        state.eventsCache[issue.fingerprint] = data.events || [];
        // The card may have been re-rendered by auto-refresh meanwhile.
        var live = document.querySelector('[data-evbox][data-fp="' + issue.fingerprint + '"]') || box;
        renderEvents(live, state.eventsCache[issue.fingerprint]);
        fillNewestStack(card, state.eventsCache[issue.fingerprint]);
      })
      .catch(function (err) {
        box.textContent = '';
        box.appendChild(el('div', 'raw-event', 'Failed to load events: ' + err.message));
      });
  }

  /** Promote the newest sampled event's real stack trace into the card header pre. */
  function fillNewestStack(card, events) {
    if (!events || !events.length) return;
    var pre = card.querySelector('pre.main-stack');
    if (!pre) return;
    for (var i = 0; i < events.length; i++) {
      var parsed = null;
      try { parsed = JSON.parse(events[i].payload || '{}'); } catch (e) { parsed = null; }
      if (parsed && parsed.stack) {
        pre.textContent = (parsed.message || '') + '\n' + parsed.stack;
        return;
      }
    }
  }

  function renderEvents(box, events) {
    box.textContent = '';
    if (!events.length) {
      box.appendChild(el('div', 'raw-event', 'No sampled events yet (max 5/day per issue; auto-delete after 7 days).'));
      return;
    }
    box.appendChild(el('h4', null, 'Raw events (' + events.length + ' sampled)'));
    events.forEach(function (ev) {
      var d = el('div', 'raw-event');
      var parsed = null;
      try { parsed = JSON.parse(ev.payload || '{}'); } catch (e) { /* keep null */ }
      var line = el('div');
      line.appendChild(el('b', null, relTime(ev.created_at) + '  '));
      line.appendChild(document.createTextNode(
        (parsed ? parsed.type + ' · ' + parsed.severity : ev.blob_key ? 'archived → ' + ev.blob_key : 'payload') +
        (parsed && parsed.session ? ' · session ' + parsed.session : '')
      ));
      d.appendChild(line);
      if (ev.blob_key) {
        var vbtn = el('button', 'btn subtle', 'View archived dump');
        vbtn.type = 'button';
        vbtn.addEventListener('click', function () {
          var fp = box.getAttribute('data-fp') || '';
          fetch(apiQuery('events', 'blob=' + encodeURIComponent(ev.blob_key)), { headers: headers(), cache: 'no-store' })
            .then(function (r) { return r.ok ? r.text() : Promise.reject(new Error('http ' + r.status)); })
            .then(function (txt) {
              var live = fp ? document.querySelector('[data-evbox][data-fp="' + fp + '"]') : null;
              var holder = live || box;
              var dump = el('pre', 'stack');
              dump.textContent = txt;
              holder.appendChild(dump);
            })
            .catch(function (err) { toast('Archive fetch failed: ' + err.message, 'err'); });
        });
        d.appendChild(vbtn);
      }
      if (parsed) {
        var pre = el('pre', 'stack');
        pre.textContent = JSON.stringify({
          stack: parsed.stack, component: parsed.component, status: parsed.status,
          context: parsed.context, release: parsed.release,
          breadcrumbs: parsed.breadcrumbs,
        }, null, 1);
        d.appendChild(pre);
      }
      box.appendChild(d);
    });
  }

  // ── Actions ────────────────────────────────────────────────────────────
  function resolveIssue(fp, status) {
    fetch(apiQuery('resolve', ''), {
      method: 'POST', headers: headers(),
      body: JSON.stringify({ fingerprint: fp, status: status }),
    })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (res) {
        if (res.ok) {
          toast(status === 'resolved' ? 'Issue marked resolved. If the same bug reappears in a new deploy it flips to REGRESSED automatically.' : 'Issue reopened.', 'ok');
          load(true);
        } else {
          toast('Failed: ' + (res.j.error || 'unknown'), 'err');
        }
      })
      .catch(function (err) { toast('Failed: ' + err.message, 'err'); });
  }

  function cleanupNow() {
    fetch(apiQuery('cleanup', ''), { method: 'POST', headers: headers() })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (j.success) toast('Cleanup done — deleted ' + j.deletedEvents + ' expired events, ' + j.deletedBlobs + ' archives, ' + (j.deletedOrphans || 0) + ' orphaned archives. Remaining to sweep: ' + j.remaining, 'ok');
        else toast('Cleanup failed: ' + (j.error || 'unknown'), 'err');
      })
      .catch(function (err) { toast('Cleanup failed: ' + err.message, 'err'); });
  }

  function sendTestCrash() {
    var ingestUrl = apiQuery('ingest', '');
    var event = {
      v: 1,
      type: 'error',
      severity: 'error',
      message: 'E2E test crash from admin dashboard (safe, synthetic)',
      stack: 'Error: E2E test crash from admin dashboard\n    at admin/crashes.js:sendTestCrash\n    at dashboard-verify',
      url: location.pathname,
      component: 'AdminDashboard',
      session: 'dashboard-test',
      breadcrumbs: [{ t: Date.now(), k: 'click', m: 'Send test crash button' }],
      context: { os: 'Sandbox', osVersion: '', browser: 'Dashboard', browserVersion: '1', device: 'desktop', screen: '', language: navigator.language || '' },
    };
    fetch(ingestUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(event) })
      .then(function () {
        toast('Test crash sent to ingest. It will appear here on the next refresh.', 'ok');
        setTimeout(function () { load(true); }, 900);
      })
      .catch(function (err) { toast('Test crash failed: ' + err.message, 'err'); });
  }

  function setConn(stateName, label) {
    var pill = $('connState');
    pill.dataset.state = stateName;
    pill.textContent = label;
  }

  // ── Hardened identity (revealed ONLY after a verified 200) ────────────
  var REAL_TITLE = 'Crash Monitor — QREndless Admin';
  var REAL_BRAND = 'Crash Monitor';
  var REAL_SUB = 'QREndless self-hosted error monitoring — D1 store';
  function revealIdentity() {
    document.title = REAL_TITLE;
    $('brandTitle').textContent = REAL_BRAND;
    $('brandSub').textContent = REAL_SUB;
    $('logoutBtn').hidden = false;
  }
  function lockIdentity() {
    document.title = 'QREndless';
    $('brandTitle').textContent = 'QREndless';
    $('brandSub').textContent = 'Restricted area — sign in to continue';
    $('logoutBtn').hidden = true;
  }

  // ── Auth failure: exponential retry lockout (1s → 30s) ────────────────
  var failCount = 0;
  var lockTimer = null;
  function authFailed(msg) {
    failCount += 1;
    var lockMs = Math.min(1000 * Math.pow(2, failCount - 1), 30000);
    // Wipe the session so a bad token can never auto-restore or loop.
    sessionStorage.removeItem('crash-key');
    sessionStorage.removeItem('crash-base');
    sessionStorage.removeItem('crash-seen');
    state.key = '';
    state.base = null;
    clearInterval(state.timer);
    $('app').hidden = true;
    lockIdentity();
    setConn('err', 'access denied');
    toast(msg + ' Retries locked for ' + Math.round(lockMs / 1000) + 's.', 'err');
    var btn = $('connectBtn'), input = $('adminKey');
    btn.disabled = true; input.disabled = true;
    var deadline = Date.now() + lockMs;
    clearInterval(lockTimer);
    lockTimer = setInterval(function () {
      var left = deadline - Date.now();
      if (left <= 0) {
        clearInterval(lockTimer); lockTimer = null;
        btn.disabled = false; input.disabled = false;
        setConn('off', 'offline');
        input.focus();
      } else {
        setConn('err', 'locked ' + Math.ceil(left / 1000) + 's');
      }
    }, 250);
  }

  function logout() {
    failCount = 0;
    sessionStorage.removeItem('crash-key');
    sessionStorage.removeItem('crash-base');
    sessionStorage.removeItem('crash-seen');
    state.key = '';
    state.base = null;
    clearInterval(state.timer);
    $('adminKey').value = '';
    $('app').hidden = true;
    lockIdentity();
    setConn('off', 'offline');
    toast('Logged out — session wiped from this browser.', 'ok');
    $('adminKey').focus();
  }

  function connect() {
    if (lockTimer) { toast('Too many failed attempts — wait for the lockout to end.', 'err'); return; }
    var key = $('adminKey').value.trim();
    if (!key) { toast('Enter the admin token first.', 'err'); return; }
    state.key = key;
    setConn('off', 'connecting...');
    detectBase().then(function (base) {
      if (!base) { authFailed('No /api/crash endpoint reachable (wrong token or offline).'); return; }
      state.base = base;
      sessionStorage.setItem('crash-key', key);
      sessionStorage.setItem('crash-base', base);
      // NOTE: failCount is NOT reset here — a "found endpoint" probe can still
      // be a wrong token (403 counts as endpoint-exists). The counter only
      // resets after load() verifies a real 200, so wrong-token attempts
      // escalate 1s → 2s → 4s → … → 30s.
      setConn('on', base.indexOf('XTransformPort') !== -1 ? 'live (dev mirror)' : 'live');
      revealIdentity();
      $('app').hidden = false;
      state.firstLoad = true;
      load(false);
      restartTimer();
    });
  }

  function restartTimer() {
    clearInterval(state.timer);
    state.timer = setInterval(function () {
      if (state.autoRefresh && state.base) load(true);
    }, 15000);
  }

  // ── Boot ───────────────────────────────────────────────────────────────
  function boot() {
    var seenSaved = sessionStorage.getItem('crash-seen');
    try { (JSON.parse(seenSaved || '[]')).forEach(function (fp) { state.seen[fp] = true; }); } catch (e) { /* fresh */ }

    $('connectBtn').addEventListener('click', connect);
    $('logoutBtn').addEventListener('click', logout);
    $('adminKey').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); connect(); } });
    $('refreshBtn').addEventListener('click', function () { load(false); });
    $('statusFilter').addEventListener('change', function () { state.firstLoad = true; load(false); });
    $('searchBox').addEventListener('input', renderIssues);
    $('cleanupBtn').addEventListener('click', cleanupNow);
    $('testCrashBtn').addEventListener('click', sendTestCrash);
    $('autoRefresh').addEventListener('change', function (e) { state.autoRefresh = e.target.checked; restartTimer(); });
    $('notifyToggle').addEventListener('change', function (e) {
      if (e.target.checked && window.Notification && Notification.permission !== 'granted') {
        Notification.requestPermission().then(function (p) {
          if (p !== 'granted') { e.target.checked = false; toast('Notifications blocked by the browser.', 'err'); }
          else toast('Desktop alerts enabled for new crashes.', 'ok');
        });
      }
    });

    // Restore previous session (key + endpoint).
    var savedKey = sessionStorage.getItem('crash-key');
    var savedBase = sessionStorage.getItem('crash-base');
    if (savedKey && savedBase) {
      state.key = savedKey;
      state.base = savedBase;
      $('adminKey').value = savedKey;
      setConn('on', savedBase.indexOf('XTransformPort') !== -1 ? 'live (dev mirror)' : 'live');
      revealIdentity();
      $('app').hidden = false;
      load(false);
      restartTimer();
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
