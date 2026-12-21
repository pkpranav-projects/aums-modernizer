'use strict';

const appearance = globalThis.AumsAppearance;
const toggle = document.getElementById('modern-layout');
const theme = document.getElementById('theme');
const mode = document.getElementById('mode');
const status = document.getElementById('status');
let saved;
let saving = false;

for (const [control, choices] of [[theme, appearance.themes], [mode, appearance.modes]]) {
  for (const [value, label] of Object.entries(choices)) control.add(new Option(label, value));
}

function render() {
  toggle.disabled = saving || !saved;
  theme.disabled = mode.disabled = toggle.disabled || !saved.modernLayout;
  if (!saved) return;
  toggle.checked = saved.modernLayout;
  theme.value = saved.theme;
  mode.value = saved.mode;
  appearance.apply({ ...saved, modernLayout: true });
}

appearance.watch((settings) => {
  saved = settings;
  render();
  status.textContent = settings.modernLayout ? '' : 'Original portal layout is active.';
}, () => { status.textContent = 'Could not load appearance settings.'; });

for (const [control, key] of [[toggle, 'modernLayout'], [theme, 'theme'], [mode, 'mode']]) {
  control.addEventListener('change', async () => {
    if (!saved || saving) return;
    const value = control === toggle ? control.checked : control.value;
    saving = true;
    render();
    try {
      await appearance.save({ [key]: value });
      saved = { ...saved, [key]: value };
      status.textContent = saved.modernLayout ? 'Appearance saved.' : 'Original portal layout is active.';
    } catch {
      status.textContent = 'Could not save appearance settings.';
    } finally {
      saving = false;
      render();
      control.focus();
    }
  });
}
