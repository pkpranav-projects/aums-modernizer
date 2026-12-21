(() => {
  'use strict';

  const { fileURL, batch } = globalThis.AumsDownloadLinks;
  let controls;

  function add(tag, className, text) {
    const node = document.createElement(tag);
    node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function removeRow(row, item) {
    row.classList.remove('aums-modernizer-resource-filtered');
    item.check?.remove();
  }

  function restore() {
    if (!controls) return;
    for (const [row, item] of controls.rows) removeRow(row, item);
    controls.bar.remove();
    controls = undefined;
  }

  function refresh(state) {
    const terms = state.search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const files = new Set();
    const selected = new Set();
    const visibleFiles = new Set();
    let shown = 0;
    for (const [row, item] of state.rows) {
      const match = terms.every((term) => item.name.toLowerCase().includes(term));
      row.classList.toggle('aums-modernizer-resource-filtered', !match);
      if (match && !item.hidden) shown += 1;
      if (item.url) files.add(item.url);
      if (match && item.url) visibleFiles.add(item.url);
      if (item.check?.checked) selected.add(item.url);
    }
    state.files = [...files];
    state.selected = [...selected];
    state.visibleFiles = visibleFiles;
    const available = [...state.rows.values()].filter((item) => !item.hidden).length;
    const count = terms.length ? `${shown} of ${available} items` :
      `${state.files.length} downloadable ${state.files.length === 1 ? 'file' : 'files'}`;
    if (state.count.textContent !== count) state.count.textContent = count;
    const selectedLabel = selected.size ? `Download selected (${selected.size})` : 'Download selected';
    if (state.selectedButton.textContent !== selectedLabel) state.selectedButton.textContent = selectedLabel;
    state.allButton.disabled = state.busy || !files.size;
    state.selectedButton.disabled = state.busy || !selected.size;
    state.selectShown.disabled = state.busy || ![...visibleFiles].some((url) => !selected.has(url));
    state.clearSelection.disabled = state.busy || !selected.size;
    state.empty.hidden = !terms.length || shown > 0;
  }

  function setSelection(state, selectShown) {
    for (const item of state.rows.values()) {
      if (item.check && (!selectShown || state.visibleFiles.has(item.url))) item.check.checked = selectShown;
    }
    refresh(state);
  }

  async function download(state, urls) {
    if (!urls.length || state.busy) return;
    state.busy = true;
    const activeButton = document.activeElement;
    refresh(state);
    state.status.textContent = `Starting ${urls.length} ${urls.length === 1 ? 'download' : 'downloads'}…`;
    let started = 0;
    try {
      for (let offset = 0; offset < urls.length; offset += batch) {
        if (controls !== state) break;
        const result = await chrome.runtime.sendMessage({
          type: 'aums-modernizer-downloads', urls: urls.slice(offset, offset + batch)
        });
        started += result?.started || 0;
      }
    } catch {
      // Show any partial result even if the extension was reloaded during the request.
    } finally {
      state.busy = false;
      if (controls === state) {
        refresh(state);
        state.status.textContent = started === urls.length
          ? `${started} ${started === 1 ? 'download' : 'downloads'} started. Check your browser’s downloads.`
          : `Started ${started} of ${urls.length} downloads. Open the original file links for anything missing.`;
        if (document.activeElement === document.body) activeButton?.focus();
      }
    }
  }

  function createToolbar(table, folder) {
    const bar = add('div', 'aums-modernizer-resource-bar');
    const label = add('label', 'aums-modernizer-resource-search-label', 'Find in this folder');
    const search = add('input', 'aums-modernizer-search');
    search.type = 'search';
    search.placeholder = 'Search resources';
    const count = add('span', 'aums-modernizer-count');
    count.setAttribute('role', 'status');
    const actions = add('div', 'aums-modernizer-resource-actions');
    const allButton = add('button', 'aums-modernizer-button is-primary', 'Download all files');
    const selectedButton = add('button', 'aums-modernizer-button', 'Download selected');
    const selectShown = add('button', 'aums-modernizer-button', 'Select shown');
    const clearSelection = add('button', 'aums-modernizer-button', 'Clear selection');
    allButton.type = selectedButton.type = selectShown.type = clearSelection.type = 'button';
    allButton.title = 'Download files listed in this folder, including files hidden by search';
    const status = add('p', 'aums-modernizer-download-status');
    status.setAttribute('role', 'status');
    const empty = add('p', 'aums-modernizer-download-status', 'No resources match your search.');
    empty.hidden = true;
    label.append(search);
    actions.append(count, selectShown, clearSelection, selectedButton, allButton);
    bar.append(label, actions, empty, status);
    table.before(bar);
    const state = { table, folder, bar, search, count, allButton, selectedButton, selectShown, clearSelection, empty, status, rows: new Map() };
    search.addEventListener('input', () => refresh(state));
    selectShown.addEventListener('click', () => setSelection(state, true));
    clearSelection.addEventListener('click', () => setSelection(state, false));
    allButton.addEventListener('click', (event) => {
      if (event.isTrusted) download(state, state.files);
    });
    selectedButton.addEventListener('click', (event) => {
      if (event.isTrusted) download(state, state.selected);
    });
    return state;
  }

  function identify(row) {
    const cell = row.querySelector('td.specialLink');
    const anchor = [...cell.querySelectorAll('a[href]')].find((link) => link.querySelector('.resource-name'));
    if (!anchor) return null;
    const name = [...anchor.querySelectorAll('.resource-name')]
      .map((label) => label.textContent.trim()).find(Boolean);
    if (!name) return null;
    const hidden = Boolean(anchor.closest('.hidden, [hidden], [aria-hidden="true"]')) ||
      [row, cell, anchor].some((node) => node.style.display === 'none' || node.style.visibility === 'hidden');
    const excluded = hidden || row.matches('.inactive') || cell.querySelector('.fa-link, .fa-folder, .fa-folder-o') ||
      /(?:web link|^folder$)/i.test(anchor.title);
    return { name, anchor, hidden, url: excluded ? null : fileURL(anchor.href) };
  }

  function update() {
    const form = document.querySelector('form#showForm');
    const table = form?.querySelector('table:has(td.specialLink)');
    if (!table) {
      restore();
      return;
    }
    const folder = form.querySelector('input[name="collectionId"]')?.value;
    if (controls?.table !== table || controls.folder !== folder || !controls.bar.isConnected) {
      restore();
      controls = createToolbar(table, folder);
    }
    const state = controls;
    const current = new Set();
    for (const row of table.querySelectorAll('tr:has(td.specialLink)')) {
      const item = identify(row);
      if (!item) continue;
      current.add(row);
      const old = state.rows.get(row);
      if (old?.anchor === item.anchor && old.name === item.name && old.url === item.url &&
          old.hidden === item.hidden && (!item.url || old.check?.isConnected)) continue;
      if (old) removeRow(row, old);
      if (item.url) {
        item.check = add('input', 'aums-modernizer-resource-check');
        item.check.type = 'checkbox';
        item.check.setAttribute('aria-label', 'Select ' + item.name);
        item.check.checked = Boolean(old?.check?.checked && old.url === item.url);
        item.check.addEventListener('change', () => refresh(state));
        item.anchor.before(item.check);
      }
      state.rows.set(row, item);
    }
    for (const [row, item] of state.rows) {
      if (!current.has(row)) {
        removeRow(row, item);
        state.rows.delete(row);
      }
    }
    refresh(state);
  }

  globalThis.AumsResources = Object.freeze({ update, restore });
})();
