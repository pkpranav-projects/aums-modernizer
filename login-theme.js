(() => {
  'use strict';
  if (location.pathname.replace(/\/$/, '') !== '/cas/login') return;

  function apply(value) {
    document.documentElement.toggleAttribute('data-aums-login-theme', value !== false);
  }

  let receivedChange = false;
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local' || !changes.modernLayout) return;
    receivedChange = true;
    apply(changes.modernLayout.newValue);
  });
  chrome.storage.local.get('modernLayout').then(({ modernLayout }) => {
    if (!receivedChange) apply(modernLayout);
  }).catch(() => {});
})();
