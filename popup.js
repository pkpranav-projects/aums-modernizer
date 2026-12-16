'use strict';

const toggle = document.getElementById('modern-layout');
const status = document.getElementById('status');
let saved = true;

chrome.storage.local.get('modernLayout').then(({ modernLayout }) => {
  saved = modernLayout !== false;
  toggle.checked = saved;
  toggle.disabled = false;
}).catch(() => {
  status.textContent = 'Could not load the layout setting.';
});

toggle.addEventListener('change', async () => {
  toggle.disabled = true;
  try {
    await chrome.storage.local.set({ modernLayout: toggle.checked });
    saved = toggle.checked;
    status.textContent = saved ? 'Modern layout is on.' : 'Original layout is on.';
  } catch {
    toggle.checked = saved;
    status.textContent = 'Could not save the layout setting.';
  } finally {
    toggle.disabled = false;
    toggle.focus();
  }
});
