(() => {
  'use strict';

  const origin = 'https://aumscb.amrita.edu';
  const batch = 40;

  function fileURL(value) {
    if (typeof value !== 'string') return null;
    try {
      const url = new URL(value, origin);
      if (url.origin !== origin || url.username || url.password) return null;
      const path = decodeURIComponent(url.pathname);
      if (!/^\/access\/content\/group\/[^/]+\/.*[^/]$/i.test(path) ||
          path.split('/').some((part) => part === '.' || part === '..') ||
          /[\\\u0000-\u001f]/.test(path) || /\.url$/i.test(path)) return null;
      url.hash = '';
      return url.href;
    } catch {
      return null;
    }
  }

  globalThis.AumsDownloadLinks = Object.freeze({ origin, batch, fileURL });
})();
