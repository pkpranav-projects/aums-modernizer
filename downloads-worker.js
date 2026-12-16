'use strict';

importScripts('download-links.js');

const { origin, batch, fileURL } = globalThis.AumsDownloadLinks;

chrome.runtime.onMessage.addListener((message, sender, respond) => {
  if (message?.type !== 'aums-modernizer-downloads' || !sender.tab || sender.id !== chrome.runtime.id) return;
  if (sender.origin !== origin || !sender.url || !/^\/portal(?:\/|$)/.test(new URL(sender.url).pathname)) return;
  if (!Array.isArray(message.urls) || message.urls.length < 1 || message.urls.length > batch) {
    respond({ started: 0 });
    return;
  }

  (async () => {
    let started = 0;
    const files = new Set(message.urls.map(fileURL).filter(Boolean));
    for (const url of files) {
      try {
        const id = await chrome.downloads.download({ url, conflictAction: 'uniquify', saveAs: false });
        if (typeof id === 'number') started += 1;
      } catch {
        // The browser may reject individual downloads. Continue processing the requested batch.
      }
    }
    respond({ started });
  })();
  return true;
});
