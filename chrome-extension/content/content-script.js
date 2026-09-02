/**
 * QREndless Chrome Extension - Content Script
 * Handles selection extraction on web pages
 */

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'getSelection') {
    sendResponse({ text: window.getSelection()?.toString() || '' });
  }
  return false;
});
