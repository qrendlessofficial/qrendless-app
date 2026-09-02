/**
 * QREndless Chrome Extension - Service Worker
 * Context menus, keyboard shortcuts, message handling
 */

// Context menus on install
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({ id: 'qr-from-selection', title: 'Generate QR from text', contexts: ['selection'] });
  chrome.contextMenus.create({ id: 'qr-from-page', title: 'Generate QR from page URL', contexts: ['page'] });
  chrome.contextMenus.create({ id: 'qr-from-link', title: 'Generate QR from this link', contexts: ['link'] });
  chrome.contextMenus.create({ id: 'scan-qr-from-image', title: 'Scan QR with QREndless', contexts: ['image'] });
  chrome.contextMenus.create({ id: 'qr-from-image-url', title: 'Generate QR from image URL', contexts: ['image'] });
});

// Context menu clicks
chrome.contextMenus.onClicked.addListener((info, tab) => {
  switch (info.menuItemId) {
    case 'qr-from-selection': setPendingAction('text', info.selectionText); break;
    case 'qr-from-page': setPendingAction('page', info.pageUrl); break;
    case 'qr-from-link': setPendingAction('text', info.linkUrl); break;
    case 'scan-qr-from-image': setPendingAction('scan', info.srcUrl); break;
    case 'qr-from-image-url': setPendingAction('text', info.srcUrl); break;
  }
});

// Keyboard shortcuts
chrome.commands.onCommand.addListener((command) => {
  switch (command) {
    case 'generate-page-qr':
      chrome.tabs.query({ active: true, currentWindow: true }, tabs => {
        if (tabs[0]?.url) setPendingAction('page', tabs[0].url);
      });
      break;
    case 'qr-from-selection':
      chrome.tabs.query({ active: true, currentWindow: true }, tabs => {
        if (tabs[0]) chrome.tabs.sendMessage(tabs[0].id, { type: 'getSelection' }, r => { if (r?.text) setPendingAction('text', r.text); });
      });
      break;
    case 'scan-qr-from-image':
      showBadge('📷'); break;
  }
});

// Message handler
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.type === 'getSettings') { chrome.storage.local.get(['settings'], r => sendResponse(r.settings || {})); return true; }
  return false;
});

// Helpers
function setPendingAction(tab, text) {
  chrome.storage.local.set({ pendingAction: { tab, text, timestamp: Date.now() } }, () => {
    showBadge('QR');
  });
}

function showBadge(text) {
  chrome.action.setBadgeText({ text });
  chrome.action.setBadgeBackgroundColor({ color: '#10b981' });
  setTimeout(() => chrome.action.setBadgeText({ text: '' }), 3000);
}
