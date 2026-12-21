(() => {
  'use strict';
  if (location.pathname.replace(/\/$/, '') !== '/cas/login') return;
  globalThis.AumsAppearance.watch((settings) => {
    globalThis.AumsAppearance.apply(settings);
    document.documentElement.toggleAttribute('data-aums-login-theme', settings.modernLayout);
  });
})();
