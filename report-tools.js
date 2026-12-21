(() => {
  'use strict';

  const tables = new Map();
  const text = (node) => node.textContent.replace(/\s+/g, ' ').trim();
  const nativeHidden = (node) => node.matches('[hidden], .hidden, [aria-hidden="true"]') ||
    node.style.display === 'none' || node.style.visibility === 'hidden';
  const visibleCells = (row) => Array.from(row.cells)
    .filter((cell) => !nativeHidden(cell) && !cell.classList.contains('aums-modernizer-column-filtered'));

  function create(tag, className, label) {
    const node = document.createElement(tag);
    node.className = className;
    if (label) node.textContent = label;
    return node;
  }

  function headerRow(table, required) {
    return Array.from(table.rows).slice(0, 5).find((row) => {
      const labels = Array.from(row.cells, (cell) => text(cell).toLowerCase());
      return required.every((name) => labels.includes(name.toLowerCase()));
    });
  }

  function exportCsv(table, header) {
    const escape = (cell) => {
      const value = text(cell);
      const safe = /^[=+\-@]/.test(value) && !/^[+-]?\d+(?:\.\d+)?$/.test(value) ? "'" + value : value;
      return '"' + safe.replaceAll('"', '""') + '"';
    };
    const rows = Array.from(table.rows).slice(header.rowIndex)
      .filter((row) => !nativeHidden(row) && !row.classList.contains('aums-modernizer-row-filtered'));
    const csv = rows.map((row) => visibleCells(row).map(escape).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob(['\uFEFF' + csv],
      { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'AUMS-results.csv';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }

  function filterColumns(table, state) {
    for (const row of table.rows) {
      for (const cell of row.cells) {
        const column = String(cell.cellIndex);
        cell.classList.toggle('aums-modernizer-column-filtered',
          Boolean(state.course?.value && state.columns.has(column) && column !== state.course.value));
      }
    }
  }

  function filter(state) {
    const words = state.search.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
    let count = 0;
    let available = 0;
    for (const row of state.rows) {
      const hidden = nativeHidden(row);
      if (!hidden) available++;
      const value = words.length ? visibleCells(row).map(text).join(' ').toLowerCase() : '';
      const show = !hidden && words.every((word) => value.includes(word));
      row.classList.toggle('aums-modernizer-row-filtered', !show);
      if (show) count++;
    }
    const label = count + ' of ' + available + ' rows';
    if (state.count.textContent !== label) state.count.textContent = label;
    state.download.disabled = count === 0;
  }

  function columnOptions(table, header) {
    const columns = new Map(Array.from(header.cells)
      .map((cell, index) => [String(index), text(cell)])
      .filter(([, value]) => /^\d{2}[A-Z]{2,6}\d{3,4}[A-Z]?$/i.test(value)));
    return columns.size > 1 && Array.from(table.rows).every((row) =>
      row.cells.length === header.cells.length && Array.from(row.cells).every((cell) => cell.colSpan === 1 && cell.rowSpan === 1))
      ? columns : new Map();
  }

  function decorate(table, header, columns) {
    const item = table.closest('.grid-stack-item');
    const grid = item?.parentElement;
    const reflow = grid?.matches('#generated-grid.grid-stack');
    const bar = create('div', 'aums-modernizer-report-bar');
    const title = create('h2', 'aums-modernizer-results-title', 'Results');
    const search = create('input', 'aums-modernizer-search');
    search.type = 'search';
    search.placeholder = 'Find in results';
    search.setAttribute('aria-label', 'Filter results');
    const count = create('span', 'aums-modernizer-count');
    count.setAttribute('role', 'status');
    const download = create('button', 'aums-modernizer-report-export', 'Download CSV');
    download.type = 'button';
    download.title = 'Download the rows and course columns currently shown';
    bar.append(title, search);
    let course;
    if (columns.size) {
      course = create('select', 'aums-modernizer-report-course');
      course.setAttribute('aria-label', 'Course column');
      course.add(new Option('All courses', ''));
      for (const [column, code] of columns) course.add(new Option(code, column));
      bar.append(course);
    }
    bar.append(count, download);
    const region = create('div', 'aums-modernizer-table-region');
    region.tabIndex = 0;
    region.setAttribute('role', 'region');
    region.setAttribute('aria-label', 'Academic results table');
    table.before(bar, region);
    region.append(table);
    table.classList.add('aums-modernizer-table', 'aums-modernizer-report-table');
    header.classList.add('aums-modernizer-header-row');
    if (reflow) {
      grid.classList.add('aums-modernizer-report-grid');
      item.classList.add('aums-modernizer-report-item');
    }
    return { region, item: reflow ? item : null, grid, header, bar, search, course, columns, count, download, rows: [] };
  }

  function remove(table, state) {
    for (const row of state.rows) row.classList.remove('aums-modernizer-row-filtered');
    for (const cell of table.querySelectorAll('.aums-modernizer-np, .aums-modernizer-column-filtered')) {
      cell.classList.remove('aums-modernizer-np', 'aums-modernizer-column-filtered');
    }
    state.header.classList.remove('aums-modernizer-header-row');
    table.classList.remove('aums-modernizer-report-table', 'aums-modernizer-table');
    if (table.parentElement === state.region) state.region.before(table);
    state.region.remove();
    if (state.item) {
      state.item.classList.remove('aums-modernizer-report-item');
      if (!state.grid.querySelector('.aums-modernizer-report-item')) state.grid.classList.remove('aums-modernizer-report-grid');
    }
    state.bar.remove();
    tables.delete(table);
  }

  function update(required) {
    if (!required) return;
    const active = new Set();
    for (const table of document.querySelectorAll('#ir-generated-fieldset table')) {
      // Keep DataTables' cloned headers and scroll containers intact.
      if (table.closest('.dataTables_wrapper') || table.querySelector('input, select, button, textarea')) continue;
      const header = headerRow(table, required);
      if (!header) continue;
      active.add(table);
      let state = tables.get(table);
      const columns = columnOptions(table, header);
      const signature = JSON.stringify([...columns]);
      const search = state?.search.value ?? '';
      const courseCode = state?.columns.get(state.course?.value);
      if (state && (state.header !== header || state.signature !== signature ||
          table.parentElement !== state.region || !state.bar.isConnected)) {
        remove(table, state);
        state = undefined;
      }
      if (!state) {
        state = decorate(table, header, columns);
        state.signature = signature;
        state.search.value = search;
        if (state.course && courseCode) {
          state.course.value = [...columns].find(([, code]) => code === courseCode)?.[0] ?? '';
        }
        tables.set(table, state);
        state.search.addEventListener('input', () => filter(state));
        state.course?.addEventListener('change', () => {
          filterColumns(table, state);
          filter(state);
        });
        state.download.addEventListener('click', () => exportCsv(table, header));
      }
      state.rows = Array.from(table.rows).slice(header.rowIndex + 1).map((row) => {
        for (const cell of row.cells) cell.classList.toggle('aums-modernizer-np', text(cell) === 'NP');
        return row;
      });
      if (state.course?.value) filterColumns(table, state);
      filter(state);
    }
    for (const [table, state] of tables) if (!active.has(table)) remove(table, state);
  }

  globalThis.AumsReports = { update, restore: () => { for (const [table, state] of tables) remove(table, state); } };
})();
