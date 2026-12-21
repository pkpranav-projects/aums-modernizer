(() => {
  'use strict';

  const themes = Object.freeze({ amrita: 'Amrita', ocean: 'Ocean', forest: 'Forest', slate: 'Slate' });
  const modes = Object.freeze({ system: 'System', light: 'Light', dark: 'Dark' });
  const defaults = Object.freeze({ modernLayout: true, theme: 'amrita', mode: 'system' });
  const keys = Object.keys(defaults);
  const system = matchMedia('(prefers-color-scheme: dark)');

  function normalize(value) {
    return {
      modernLayout: value.modernLayout !== false,
      theme: Object.hasOwn(themes, value.theme) ? value.theme : defaults.theme,
      mode: Object.hasOwn(modes, value.mode) ? value.mode : defaults.mode
    };
  }

  function apply(settings) {
    const root = document.documentElement;
    if (settings.modernLayout) {
      root.dataset.aumsTheme = settings.theme;
      root.dataset.aumsMode = settings.mode === 'system' ? (system.matches ? 'dark' : 'light') : settings.mode;
    } else {
      delete root.dataset.aumsTheme;
      delete root.dataset.aumsMode;
    }
  }

  function watch(callback, onError = () => {}) {
    const current = { ...defaults };
    const changed = new Set();
    let ready = false;
    const notify = () => {
      if (ready) callback(normalize(current));
    };
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== 'local') return;
      let relevant = false;
      for (const key of keys) {
        if (!Object.hasOwn(changes, key)) continue;
        changed.add(key);
        current[key] = changes[key].newValue;
        relevant = true;
      }
      if (relevant) notify();
    });
    system.addEventListener('change', () => {
      if (current.mode === 'system' || current.mode === undefined) notify();
    });
    chrome.storage.local.get(keys).then((stored) => {
      for (const key of keys) {
        if (!changed.has(key) && Object.hasOwn(stored, key)) current[key] = stored[key];
      }
      ready = true;
      notify();
    }, () => {
      ready = true;
      onError();
      if (changed.size) notify();
    });
  }

  globalThis.AumsAppearance = Object.freeze({
    themes, modes, apply, watch,
    save: (change) => chrome.storage.local.set(change)
  });
})();
