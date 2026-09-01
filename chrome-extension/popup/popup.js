/**
 * QREndless Chrome Extension - Popup Script
 * All-in-One QR Toolkit: Generate, Scan, Customize, History
 * 100% browser-based, no server, works offline
 */

// ============ QR GENERATION UTILS ============
const QRUtils = {
  generate(text, canvas, options = {}) {
    if (!text || !text.trim()) return null;
    const { fgColor = '#000000', bgColor = '#ffffff', ecLevel = 'M', margin = 2, size = 200 } = options;
    try {
      const qr = qrcode(0, ecLevel);
      qr.addData(text);
      qr.make();
      const moduleCount = qr.getModuleCount();
      const cellSize = Math.floor((size - margin * 2) / moduleCount);
      const actualSize = cellSize * moduleCount + margin * 2;
      canvas.width = actualSize;
      canvas.height = actualSize;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, actualSize, actualSize);
      ctx.fillStyle = fgColor;
      for (let row = 0; row < moduleCount; row++) {
        for (let col = 0; col < moduleCount; col++) {
          if (qr.isDark(row, col)) {
            ctx.fillRect(margin + col * cellSize, margin + row * cellSize, cellSize, cellSize);
          }
        }
      }
      return canvas;
    } catch (err) { console.error('QR gen error:', err); return null; }
  },

  generateSVG(text, options = {}) {
    if (!text || !text.trim()) return null;
    const { fgColor = '#000000', bgColor = '#ffffff', ecLevel = 'M', margin = 2, size = 200 } = options;
    try {
      const qr = qrcode(0, ecLevel);
      qr.addData(text);
      qr.make();
      const moduleCount = qr.getModuleCount();
      const cellSize = (size - margin * 2) / moduleCount;
      let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">`;
      svg += `<rect width="${size}" height="${size}" fill="${bgColor}"/>`;
      for (let row = 0; row < moduleCount; row++) {
        for (let col = 0; col < moduleCount; col++) {
          if (qr.isDark(row, col)) {
            svg += `<rect x="${margin + col * cellSize}" y="${margin + row * cellSize}" width="${cellSize}" height="${cellSize}" fill="${fgColor}"/>`;
          }
        }
      }
      svg += '</svg>';
      return svg;
    } catch (err) { console.error('QR SVG error:', err); return null; }
  },

  scan(source) {
    try {
      let imageData;
      if (source instanceof ImageData) { imageData = source; }
      else {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (source instanceof HTMLCanvasElement) { canvas.width = source.width; canvas.height = source.height; ctx.drawImage(source, 0, 0); }
        else if (source instanceof HTMLImageElement) { canvas.width = source.naturalWidth || source.width; canvas.height = source.naturalHeight || source.height; ctx.drawImage(source, 0, 0); }
        imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      }
      const code = jsQR(imageData.data, imageData.width, imageData.height, { inversionAttempts: 'dontInvert' });
      return code ? code.data : null;
    } catch (err) { console.error('QR scan error:', err); return null; }
  }
};

// ============ TYPE DETECTION ============
const TypeDetector = {
  patterns: {
    url: /^https?:\/\/[^\s]+$/i,
    phone: /^tel:[+]?[\d\s\-().]+$/i,
    email: /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,
    sms: /^smsto:/i,
    wifi: /^WIFI:T:/i,
    vcard: /^BEGIN:VCARD/i
  },
  detect(text) {
    if (!text || !text.trim()) return 'text';
    const t = text.trim();
    if (this.patterns.url.test(t)) return 'url';
    if (this.patterns.email.test(t)) return 'email';
    if (this.patterns.sms.test(t)) return 'sms';
    if (this.patterns.wifi.test(t)) return 'wifi';
    if (this.patterns.vcard.test(t)) return 'vcard';
    if (this.patterns.phone.test(t)) return 'phone';
    if (/^[+]?[\d\s\-().]{7,15}$/.test(t.replace(/\s/g, ''))) return 'phone';
    return 'text';
  },
  badgeHTML(type) {
    const labels = { url: '🔗 URL', phone: '📞 Phone', email: '✉️ Email', sms: '💬 SMS', wifi: '📶 WiFi', vcard: '👤 vCard', text: '📝 Text' };
    return `<span class="type-badge ${type}">${labels[type] || type}</span>`;
  }
};

// ============ STORAGE ============
const Storage = {
  async getHistory() {
    return new Promise(r => chrome.storage.local.get(['qrHistory'], res => r(res.qrHistory || [])));
  },
  async saveToHistory(item) {
    const h = await this.getHistory();
    h.unshift({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), text: item.text, type: item.type || 'text', dataUrl: item.dataUrl, timestamp: Date.now() });
    if (h.length > 100) h.length = 100;
    return new Promise(r => chrome.storage.local.set({ qrHistory: h }, r));
  },
  async deleteHistoryItem(id) {
    let h = await this.getHistory();
    h = h.filter(i => i.id !== id);
    return new Promise(r => chrome.storage.local.set({ qrHistory: h }, r));
  },
  async clearHistory() {
    return new Promise(r => chrome.storage.local.set({ qrHistory: [] }, r));
  },
  async getSettings() {
    return new Promise(r => chrome.storage.local.get(['settings'], res => r(res.settings || { theme: 'dark', fgColor: '#000000', bgColor: '#ffffff', ecLevel: 'M', margin: 2, size: 200 })));
  },
  async saveSettings(s) {
    return new Promise(r => chrome.storage.local.set({ settings: s }, r));
  }
};

// ============ HELPERS ============
function showToast(msg) {
  const t = document.getElementById('toast'), m = document.getElementById('toast-msg');
  m.textContent = msg; t.hidden = false; t.style.animation = 'none'; t.offsetHeight; t.style.animation = '';
  setTimeout(() => { t.hidden = true; }, 2000);
}
function downloadPNG(canvas, name = 'qrendless-qr.png') {
  const a = document.createElement('a'); a.download = name; a.href = canvas.toDataURL('image/png'); a.click();
}
function downloadSVG(svg, name = 'qrendless-qr.svg') {
  const b = new Blob([svg], { type: 'image/svg+xml' }), u = URL.createObjectURL(b);
  const a = document.createElement('a'); a.download = name; a.href = u; a.click(); URL.revokeObjectURL(u);
}
async function copyToClipboard(canvas) {
  try {
    const blob = await new Promise(r => canvas.toBlob(r, 'image/png'));
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
    showToast('QR copied to clipboard!');
  } catch { showToast('Copy failed — try Download'); }
}
function getQROptions() {
  return { fgColor: appSettings.fgColor || '#000000', bgColor: appSettings.bgColor || '#ffffff', ecLevel: appSettings.ecLevel || 'M', margin: appSettings.margin ?? 2, size: appSettings.size || 200 };
}
function escapeHtml(s) { const d = document.createElement('div'); d.textContent = s; return d.innerHTML; }
function formatTime(ts) {
  const d = Date.now() - ts;
  if (d < 60000) return 'Just now'; if (d < 3600000) return `${Math.floor(d / 60000)}m ago`; if (d < 86400000) return `${Math.floor(d / 3600000)}h ago`;
  return new Date(ts).toLocaleDateString();
}
function miniQR(text) {
  try { const c = document.createElement('canvas'); QRUtils.generate(text, c, { size: 40, margin: 1 }); return c.toDataURL('image/png'); } catch { return ''; }
}
function escapeWifi(s) { return s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/:/g, '\\:').replace(/"/g, '\\"'); }

let currentQRText = '', currentQRCanvas = null, appSettings = {};

// ============ INIT ============
document.addEventListener('DOMContentLoaded', async () => {
  appSettings = await Storage.getSettings();
  applyTheme(appSettings.theme || 'dark');
  initTabs(); initPageQR(); initTextQR(); initScanQR(); initWiFiQR(); initVCardQR(); initBatchQR(); initCustomize(); initHistory(); initThemeToggle(); initSettingsBtn();
  await handlePendingAction();
});

async function handlePendingAction() {
  return new Promise(resolve => {
    chrome.storage.local.get(['pendingAction'], result => {
      const a = result.pendingAction;
      if (!a) { resolve(); return; }
      chrome.storage.local.remove('pendingAction');
      if (Date.now() - a.timestamp > 10000) { resolve(); return; }
      if (a.tab === 'text' && a.text) {
        document.querySelector('[data-tab="text-qr"]')?.click();
        const i = document.getElementById('text-input');
        if (i) { i.value = a.text; i.dispatchEvent(new Event('input')); setTimeout(() => document.getElementById('btn-generate-text-qr')?.click(), 100); }
      }
      resolve();
    });
  });
}

// ============ THEME ============
function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  const icon = document.getElementById('theme-icon');
  if (icon) icon.innerHTML = theme === 'dark'
    ? '<circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>'
    : '<path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z"/>';
}
function initThemeToggle() {
  document.getElementById('btn-theme').addEventListener('click', async () => {
    const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    applyTheme(next); appSettings.theme = next; await Storage.saveSettings(appSettings);
  });
}
function initSettingsBtn() {
  document.getElementById('btn-settings').addEventListener('click', () => chrome.runtime.openOptionsPage());
}

// ============ TABS ============
function initTabs() {
  document.querySelectorAll('.tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.tab').forEach(t => { t.classList.remove('active'); t.setAttribute('aria-selected', 'false'); });
      document.querySelectorAll('.panel').forEach(p => { p.classList.remove('active'); p.hidden = true; });
      tab.classList.add('active'); tab.setAttribute('aria-selected', 'true');
      const panel = document.getElementById(`panel-${tab.dataset.tab}`);
      panel.classList.add('active'); panel.hidden = false;
    });
  });
}

// ============ FEATURE 1: PAGE QR ============
function initPageQR() {
  const canvas = document.getElementById('page-qr-canvas'), urlInput = document.getElementById('page-url'), badge = document.getElementById('page-type-badge');
  chrome.tabs.query({ active: true, currentWindow: true }, tabs => {
    if (tabs[0]?.url && !tabs[0].url.startsWith('chrome://')) {
      const url = tabs[0].url; urlInput.value = url; currentQRText = url; currentQRCanvas = canvas;
      badge.innerHTML = TypeDetector.badgeHTML(TypeDetector.detect(url));
      QRUtils.generate(url, canvas, getQROptions());
    } else { urlInput.value = 'Cannot access this page'; }
  });
  document.getElementById('btn-copy-page-url').addEventListener('click', () => navigator.clipboard.writeText(urlInput.value).then(() => showToast('URL copied!')));
  document.getElementById('btn-download-page-qr').addEventListener('click', () => downloadPNG(canvas));
  document.getElementById('btn-copy-page-qr').addEventListener('click', () => copyToClipboard(canvas));
  document.getElementById('btn-svg-page-qr').addEventListener('click', () => { const s = QRUtils.generateSVG(currentQRText, getQROptions()); if (s) downloadSVG(s); });
}

// ============ FEATURE 2: TEXT QR ============
function initTextQR() {
  const input = document.getElementById('text-input'), canvas = document.getElementById('text-qr-canvas'), badge = document.getElementById('text-type-badge');
  input.addEventListener('input', () => { badge.innerHTML = input.value.trim() ? TypeDetector.badgeHTML(TypeDetector.detect(input.value.trim())) : ''; });
  document.getElementById('btn-generate-text-qr').addEventListener('click', () => {
    const text = input.value.trim(); if (!text) { showToast('Enter text first'); return; }
    const type = TypeDetector.detect(text); currentQRText = text; currentQRCanvas = canvas;
    QRUtils.generate(text, canvas, getQROptions());
    Storage.saveToHistory({ text, type, dataUrl: canvas.toDataURL('image/png') });
    showToast('QR generated!');
  });
  document.getElementById('btn-download-text-qr').addEventListener('click', () => { if (currentQRCanvas === canvas) downloadPNG(canvas); else showToast('Generate a QR first'); });
  document.getElementById('btn-copy-text-qr').addEventListener('click', () => { if (currentQRCanvas === canvas) copyToClipboard(canvas); else showToast('Generate a QR first'); });
  document.getElementById('btn-svg-text-qr').addEventListener('click', () => { if (!currentQRText) { showToast('Generate a QR first'); return; } const s = QRUtils.generateSVG(currentQRText, getQROptions()); if (s) downloadSVG(s); });
}

// ============ FEATURE 3: SCAN QR ============
function initScanQR() {
  const dropzone = document.getElementById('scan-dropzone'), fileInput = document.getElementById('scan-file-input'), resultDiv = document.getElementById('scan-result'), resultText = document.getElementById('scan-result-text'), badge = document.getElementById('scan-type-badge');
  dropzone.addEventListener('click', e => { if (e.target === dropzone || !e.target.closest('input')) fileInput.click(); });
  dropzone.addEventListener('dragover', e => { e.preventDefault(); dropzone.classList.add('dragover'); });
  dropzone.addEventListener('dragleave', () => dropzone.classList.remove('dragover'));
  dropzone.addEventListener('drop', e => { e.preventDefault(); dropzone.classList.remove('dragover'); const f = e.dataTransfer.files[0]; if (f?.type.startsWith('image/')) scanFile(f); });
  fileInput.addEventListener('change', e => { if (e.target.files[0]) scanFile(e.target.files[0]); });

  function scanFile(file) {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
      c.getContext('2d').drawImage(img, 0, 0);
      const decoded = QRUtils.scan(c);
      if (decoded) {
        resultDiv.hidden = false; resultText.value = decoded;
        const type = TypeDetector.detect(decoded); badge.innerHTML = TypeDetector.badgeHTML(type);
        document.getElementById('btn-open-scan-url').style.display = type === 'url' ? 'inline-flex' : 'none';
        Storage.saveToHistory({ text: decoded, type, dataUrl: miniQR(decoded) });
        showToast('QR decoded!');
      } else { showToast('No QR code found in image'); }
    };
    img.src = URL.createObjectURL(file);
  }

  document.getElementById('btn-copy-scan-result').addEventListener('click', () => navigator.clipboard.writeText(resultText.value).then(() => showToast('Copied!')));
  document.getElementById('btn-open-scan-url').addEventListener('click', () => { const t = resultText.value.trim(); if (TypeDetector.detect(t) === 'url') chrome.tabs.create({ url: t }); });
  document.getElementById('btn-generate-from-scan').addEventListener('click', () => {
    const t = resultText.value.trim(); if (!t) return;
    document.querySelector('[data-tab="text-qr"]').click(); document.getElementById('text-input').value = t;
    document.getElementById('text-input').dispatchEvent(new Event('input')); document.getElementById('btn-generate-text-qr').click();
  });
}

// ============ FEATURE 5: WIFI QR ============
function initWiFiQR() {
  const canvas = document.getElementById('wifi-qr-canvas');
  document.getElementById('btn-toggle-wifi-pass').addEventListener('click', () => { const i = document.getElementById('wifi-password'); i.type = i.type === 'password' ? 'text' : 'password'; });
  document.getElementById('btn-generate-wifi-qr').addEventListener('click', () => {
    const ssid = document.getElementById('wifi-ssid').value.trim(), pass = document.getElementById('wifi-password').value, enc = document.getElementById('wifi-encryption').value, hidden = document.getElementById('wifi-hidden').checked;
    if (!ssid) { showToast('Enter network name'); return; }
    let wifi = `WIFI:T:${enc};S:${escapeWifi(ssid)};`; if (enc !== 'nopass') wifi += `P:${escapeWifi(pass)};`; wifi += `H:${hidden ? 'true' : 'false'};;`;
    currentQRText = wifi; currentQRCanvas = canvas;
    QRUtils.generate(wifi, canvas, getQROptions());
    Storage.saveToHistory({ text: wifi, type: 'wifi', dataUrl: canvas.toDataURL('image/png') });
    showToast('WiFi QR generated!');
  });
  document.getElementById('btn-download-wifi-qr').addEventListener('click', () => { if (currentQRCanvas === canvas) downloadPNG(canvas); else showToast('Generate QR first'); });
  document.getElementById('btn-copy-wifi-qr').addEventListener('click', () => { if (currentQRCanvas === canvas) copyToClipboard(canvas); else showToast('Generate QR first'); });
}

// ============ FEATURE 6: VCARD QR ============
function initVCardQR() {
  const canvas = document.getElementById('vcard-qr-canvas');
  document.getElementById('btn-generate-vcard-qr').addEventListener('click', () => {
    const name = document.getElementById('vcard-name').value.trim(), phone = document.getElementById('vcard-phone').value.trim(), email = document.getElementById('vcard-email').value.trim(), org = document.getElementById('vcard-org').value.trim(), title = document.getElementById('vcard-title').value.trim(), url = document.getElementById('vcard-url').value.trim();
    if (!name) { showToast('Enter a name'); return; }
    let vcard = 'BEGIN:VCARD\r\nVERSION:3.0\r\n'; vcard += `FN:${name}\r\n`;
    if (org) vcard += `ORG:${org}\r\n`; if (title) vcard += `TITLE:${title}\r\n`;
    if (phone) vcard += `TEL;TYPE=CELL:${phone}\r\n`; if (email) vcard += `EMAIL:${email}\r\n`; if (url) vcard += `URL:${url}\r\n`;
    vcard += 'END:VCARD';
    currentQRText = vcard; currentQRCanvas = canvas;
    QRUtils.generate(vcard, canvas, getQROptions());
    Storage.saveToHistory({ text: vcard, type: 'vcard', dataUrl: canvas.toDataURL('image/png') });
    showToast('vCard QR generated!');
  });
  document.getElementById('btn-download-vcard-qr').addEventListener('click', () => { if (currentQRCanvas === canvas) downloadPNG(canvas); else showToast('Generate QR first'); });
  document.getElementById('btn-copy-vcard-qr').addEventListener('click', () => { if (currentQRCanvas === canvas) copyToClipboard(canvas); else showToast('Generate QR first'); });
}

// ============ FEATURE 8: BATCH QR ============
function initBatchQR() {
  const grid = document.getElementById('batch-grid'), results = document.getElementById('batch-results'), dlBtn = document.getElementById('btn-download-batch-qr');
  let canvases = [];
  document.getElementById('btn-generate-batch-qr').addEventListener('click', () => {
    const input = document.getElementById('batch-input').value.trim();
    if (!input) { showToast('Enter items to generate'); return; }
    const items = input.split('\n').filter(l => l.trim());
    if (!items.length) { showToast('No items found'); return; }
    if (items.length > 50) { showToast('Max 50 items'); return; }
    const size = parseInt(document.getElementById('batch-size').value);
    grid.innerHTML = ''; canvases = [];
    items.forEach((item, i) => {
      const div = document.createElement('div'); div.className = 'batch-item';
      const c = document.createElement('canvas'); QRUtils.generate(item.trim(), c, { ...getQROptions(), size });
      const label = document.createElement('span'); label.className = 'batch-item-label'; label.textContent = item.trim().length > 30 ? item.trim().substring(0, 30) + '...' : item.trim();
      div.addEventListener('click', () => downloadPNG(c, `qrendless-batch-${i + 1}.png`));
      div.appendChild(c); div.appendChild(label); grid.appendChild(div); canvases.push(c);
    });
    results.hidden = false; dlBtn.disabled = false; showToast(`${items.length} QR codes generated!`);
  });
  dlBtn.addEventListener('click', () => { if (!canvases.length) return; canvases.forEach((c, i) => setTimeout(() => downloadPNG(c, `qrendless-batch-${i + 1}.png`), i * 200)); });
}

// ============ FEATURE 7: CUSTOMIZE ============
function initCustomize() {
  const fg = document.getElementById('qr-fg-color'), fgH = document.getElementById('qr-fg-hex'), bg = document.getElementById('qr-bg-color'), bgH = document.getElementById('qr-bg-hex'), mr = document.getElementById('qr-margin'), mv = document.getElementById('qr-margin-val');
  fg.addEventListener('input', () => { fgH.value = fg.value; }); fgH.addEventListener('input', () => { if (/^#[0-9a-fA-F]{6}$/.test(fgH.value)) fg.value = fgH.value; });
  bg.addEventListener('input', () => { bgH.value = bg.value; }); bgH.addEventListener('input', () => { if (/^#[0-9a-fA-F]{6}$/.test(bgH.value)) bg.value = bgH.value; });
  mr.addEventListener('input', () => { mv.textContent = mr.value; });
  document.getElementById('btn-apply-customize').addEventListener('click', async () => {
    appSettings.fgColor = fg.value; appSettings.bgColor = bg.value; appSettings.ecLevel = document.getElementById('qr-error-level').value; appSettings.size = parseInt(document.getElementById('qr-size').value); appSettings.margin = parseInt(mr.value);
    await Storage.saveSettings(appSettings);
    if (currentQRText && currentQRCanvas) { QRUtils.generate(currentQRText, currentQRCanvas, getQROptions()); showToast('Style applied!'); }
    else showToast('Style saved!');
  });
  document.getElementById('btn-reset-customize').addEventListener('click', () => {
    fg.value = '#000000'; fgH.value = '#000000'; bg.value = '#ffffff'; bgH.value = '#ffffff';
    document.getElementById('qr-error-level').value = 'M'; document.getElementById('qr-size').value = '200'; mr.value = '2'; mv.textContent = '2';
    showToast('Reset to defaults');
  });
}

// ============ FEATURE 4: HISTORY ============
function initHistory() {
  const list = document.getElementById('history-list'), count = document.getElementById('history-count'), empty = document.getElementById('history-empty');
  renderHistory();
  document.getElementById('btn-clear-history').addEventListener('click', async () => { if (confirm('Clear all QR history?')) { await Storage.clearHistory(); renderHistory(); showToast('History cleared'); } });
  document.getElementById('btn-export-history').addEventListener('click', async () => {
    const h = await Storage.getHistory(); if (!h.length) { showToast('No history'); return; }
    const data = h.map(i => ({ text: i.text, type: i.type, timestamp: new Date(i.timestamp).toISOString() }));
    const b = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }), u = URL.createObjectURL(b);
    const a = document.createElement('a'); a.download = `qrendless-history-${Date.now()}.json`; a.href = u; a.click(); URL.revokeObjectURL(u); showToast('Exported!');
  });
  async function renderHistory() {
    const h = await Storage.getHistory(); count.textContent = `${h.length} item${h.length !== 1 ? 's' : ''}`;
    list.querySelectorAll('.history-item').forEach(el => el.remove());
    if (!h.length) { empty.style.display = 'flex'; return; }
    empty.style.display = 'none';
    h.forEach(item => {
      const div = document.createElement('div'); div.className = 'history-item';
      div.innerHTML = `<img class="history-item-qr" src="${item.dataUrl || miniQR(item.text)}" alt="QR"><div class="history-item-info"><div class="history-item-text">${escapeHtml(item.text.length > 50 ? item.text.substring(0, 50) + '...' : item.text)}</div><div class="history-item-meta"><span>${TypeDetector.badgeHTML(item.type)}</span><span>${formatTime(item.timestamp)}</span></div></div><button class="history-item-delete" title="Delete" aria-label="Delete"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>`;
      div.addEventListener('click', e => { if (e.target.closest('.history-item-delete')) return; document.querySelector('[data-tab="text-qr"]').click(); document.getElementById('text-input').value = item.text; document.getElementById('text-input').dispatchEvent(new Event('input')); document.getElementById('btn-generate-text-qr').click(); });
      div.querySelector('.history-item-delete').addEventListener('click', async e => { e.stopPropagation(); await Storage.deleteHistoryItem(item.id); renderHistory(); });
      list.appendChild(div);
    });
  }
}
