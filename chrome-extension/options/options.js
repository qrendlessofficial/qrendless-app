document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('btn-export-all').addEventListener('click', async () => {
    const h = await getHistory(); if (!h.length) { alert('No history to export.'); return; }
    const data = h.map(i => ({ text: i.text, type: i.type, timestamp: new Date(i.timestamp).toISOString() }));
    const b = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }), u = URL.createObjectURL(b);
    const a = document.createElement('a'); a.download = `qrendless-history-${Date.now()}.json`; a.href = u; a.click(); URL.revokeObjectURL(u);
  });
  const importFile = document.getElementById('import-file');
  document.getElementById('btn-import-history').addEventListener('click', () => importFile.click());
  importFile.addEventListener('change', async e => {
    const file = e.target.files[0]; if (!file) return;
    try {
      const data = JSON.parse(await file.text()); if (!Array.isArray(data)) { alert('Invalid format.'); return; }
      const h = await getHistory();
      data.forEach(i => h.unshift({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), text: i.text, type: i.type || 'text', dataUrl: '', timestamp: new Date(i.timestamp).getTime() || Date.now() }));
      if (h.length > 100) h.length = 100;
      await new Promise(r => chrome.storage.local.set({ qrHistory: h }, r));
      alert(`Imported ${data.length} items!`);
    } catch (err) { alert('Failed: ' + err.message); }
  });
  document.getElementById('btn-clear-all-data').addEventListener('click', async () => {
    if (confirm('Clear all history and settings?')) { await new Promise(r => chrome.storage.local.clear(r)); alert('All data cleared.'); }
  });
});
function getHistory() { return new Promise(r => chrome.storage.local.get(['qrHistory'], res => r(res.qrHistory || []))); }
