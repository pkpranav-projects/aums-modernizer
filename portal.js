(() => {
  'use strict';

  const root = document.documentElement;
  const reports = new Map([
    ['/aums/Jsp/StudentGrade/StudentPerformanceWithSurvey.jsp', ['Course Code', 'Grade']],
    ['/aums/Jsp/Marks/ViewPublishedMark.jsp', ['Exam Name']],
    ['/aums/Jsp/StudentCourseRegistration/RegisteredStudentsReports.jsp', ['Course Code', 'Credits']]
  ]);
  const shellPath = '/aums/Jsp/Core_Common/index.jsp';
  const homePath = shellPath + '?task=off';
  const courseSelector = '#topnav li.Mrphs-sitesNav__menuitem a.link-container[title], #selectSiteModal .fav-sites-entry a[title][href]';
  const toolLinks = '.Mrphs-toolsNav__menu a[href], #toolMenu a[href], #toolMenuWrap a[href], .Mrphs-sitesNav__submenu a[href]';
  const sitePath = /^\/portal\/site\/((?!~|%7e)[^/]+)(?:\/|$)/i;
  const replacedLabels = new Map();
  const sidebarControls = new Map();
  let enabled = true;
  let finder;
  let sections;
  let logoLink;
  let observer;
  let pending = false;

  const tidy = (value) => (value || '').replace(/\s+/g, ' ').trim();

  function element(tag, className, text) {
    const node = document.createElement(tag);
    node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function pageType(path) {
    if (!path.startsWith('/aums/Jsp/') && path !== '/portal' && !path.startsWith('/portal/')) return '';
    if (/(?:profile|password|account|\/logout|\/login|\/site\/(?:~|%7e))/i.test(path) ||
        document.querySelector('#profile2, #profile, .profile2, .Mrphs-sakai-profile2, [data-tool-id^="sakai.profile"]')) return '';
    if (document.querySelector('input[type="password"]')) return '';
    if (path === shellPath && document.querySelector('.page-header') &&
        document.querySelector('.page-sidebar-menu') && document.querySelector('iframe#maincontentframe')) {
      return 'shell';
    }
    if (reportHeaders(path) && document.querySelector('#ir-generated-fieldset')) {
      return 'report';
    }
    if (path.startsWith('/aums/Jsp/') && window !== window.top &&
        document.querySelector('.portlet #ir-generated-fieldset, body.bodyBg .portlet.light.bordered')) return 'jsp';
    if (path.startsWith('/portal/') && document.querySelector('form#showForm table') &&
        document.querySelector('form#showForm input[name="collectionId"]')) return 'resources';
    if (path.startsWith('/portal/') && document.querySelector('body.Mrphs-container[class*="Mrphs-sakai-"] .portletBody')) return 'tool';
    if (/^\/portal\/(?:tool|tool-reset|directtool)\/[^/]+(?:\/|$)/.test(path) &&
        document.querySelector('.portletBody, body.Mrphs-portal .Mrphs-toolBody')) return 'tool';
    const accountMenu = document.querySelector(
      'a[href$="/portal/logout"], a[href^="/portal/logout?"], #loginLink1[title="Log Out"]');
    const siteNavigation = document.querySelector('#topnav');
    const siteContent = document.querySelector(
      '.Mrphs-classInfo, .Mrphs-toolsNav, .Mrphs-toolTitleNav, .Mrphs-toolBody, .Mrphs-sakai-motd');
    if (path === '/portal' && (accountMenu || (siteNavigation && siteContent))) return 'home';
    if (/^\/portal\/site\/[^/]+(?:\/|$)/.test(path) &&
        (siteNavigation || accountMenu || document.body.classList.contains('Mrphs-portal')) && siteContent) return 'course';
    return '';
  }

  function reportHeaders(path) {
    if (reports.has(path)) return reports.get(path);
    if (!path.startsWith('/aums/Jsp/')) return null;
    const title = tidy(document.querySelector('.portlet-title .caption')?.textContent);
    return /^student mark report$/i.test(title) ? ['Exam Name'] : null;
  }

  function courseDetails(link) {
    const url = new URL(link.href, location.href);
    if (url.origin !== location.origin || !/^\/portal\/site\/(?!~|%7e)[^/]+\/?$/i.test(url.pathname)) return null;
    const fullLabel = tidy(link.title);
    const classId = /^(.+?)\.\.(\d{4})(?:\.(.+?))?\.(\d{2}[A-Z]{2,6}\d{3,4}[A-Z]?|[A-Z]{2,6}\d{3,4})$/i.exec(fullLabel);
    if (!classId) return null;
    const code = classId[4].toUpperCase();
    const original = [...link.children].find((child) => child.matches(
      'span:not([class]), span[class=""], span.fullTitle, span.aums-modernizer-original-label') &&
      child.childElementCount === 0 && tidy(child.textContent));
    if (!original) return null;
    const visible = tidy(original.textContent);
    const portalTitle = visible && visible !== fullLabel && visible !== code && !visible.includes('..') && !visible.includes('…');
    const title = (portalTitle && visible) || globalThis.aumsModernizerCatalog?.[code] || code;
    const section = classId[3] || '';
    const detail = [title === code ? '' : code, section].filter(Boolean).join(' · ');
    return { original, title, detail, searchable: tidy([title, code, fullLabel, visible].join(' ')).toLowerCase() };
  }

  function updateCourses() {
    const entries = [];
    const active = new Set();
    for (const link of document.querySelectorAll(courseSelector)) {
      const course = courseDetails(link);
      if (!course) continue;
      active.add(link);
      let label = replacedLabels.get(link);
      if (!label || label.original !== course.original || label.signature !== course.searchable) {
        if (label) restoreLabel(link, label);
        const replacement = element('span', 'aums-modernizer-label');
        replacement.append(element('span', 'aums-modernizer-course-title', course.title),
          element('span', 'aums-modernizer-course-meta', course.detail));
        course.original.classList.add('aums-modernizer-original-label');
        link.append(replacement);
        label = { original: course.original, replacement, signature: course.searchable };
        replacedLabels.set(link, label);
      }
      const item = link.closest('#topnav > li');
      if (item) entries.push({ item, searchable: course.searchable });
    }
    for (const [link, label] of replacedLabels) {
      if (!active.has(link)) restoreLabel(link, label);
    }
    return entries;
  }

  function restoreLabel(link, label) {
    label.original.classList.remove('aums-modernizer-original-label');
    label.replacement.remove();
    replacedLabels.delete(link);
  }

  function removeFinder() {
    if (!finder) return;
    for (const { item } of finder.entries) item.classList.remove('aums-modernizer-filtered');
    finder.host.classList.remove('aums-modernizer-course-bar-layout');
    finder.panel.remove();
    finder = undefined;
  }

  function updateFinder(entries) {
    const nav = document.getElementById('topnav');
    if (!nav || !entries.length) {
      removeFinder();
      return;
    }
    if (finder?.nav !== nav) {
      removeFinder();
      const panel = element('div', 'aums-modernizer-finder');
      const heading = element('h2', 'aums-modernizer-finder-heading', 'Pinned courses');
      const summary = element('div', 'aums-modernizer-finder-summary');
      const input = element('input', 'aums-modernizer-search');
      input.type = 'search';
      input.placeholder = 'Search by name or code';
      input.setAttribute('aria-label', 'Search pinned courses by name or code');
      const status = element('span', 'aums-modernizer-count');
      status.setAttribute('role', 'status');
      summary.append(heading, status);
      panel.append(summary, input);
      nav.before(panel);
      const host = nav.parentElement;
      host.classList.add('aums-modernizer-course-bar-layout');
      finder = { nav, host, panel, input, status, entries: [] };
      input.addEventListener('input', filterCourses);
      panel.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && input.value) {
          input.value = '';
          filterCourses();
        }
      });
    }
    const current = new Set(entries.map(({ item }) => item));
    for (const { item } of finder.entries) {
      if (!current.has(item)) item.classList.remove('aums-modernizer-filtered');
    }
    finder.entries = entries;
    filterCourses();
  }

  function filterCourses() {
    const terms = tidy(finder.input.value).toLowerCase().split(' ').filter(Boolean);
    let matches = 0;
    for (const { item, searchable } of finder.entries) {
      const match = terms.every((term) => searchable.includes(term));
      item.classList.toggle('aums-modernizer-filtered', !match);
      if (match) matches += 1;
    }
    const count = terms.length ? `${matches} of ${finder.entries.length} courses` :
      `${matches} ${matches === 1 ? 'course' : 'courses'}`;
    if (finder.status.textContent !== count) finder.status.textContent = count;
  }

  function updateResourceTables() {
    for (const table of document.querySelectorAll('form#showForm table:has(td.specialLink)')) {
      table.classList.add('aums-modernizer-table');
    }
  }

  function courseContext() {
    let site;
    let source;
    let frame = window;
    while (true) {
      try {
        if (frame.location.origin !== location.origin) break;
        const match = sitePath.exec(frame.location.pathname);
        if (match) {
          site ??= match[1];
          if (site === match[1]) source ??= frame;
        }
        if (!site) {
          const course = frame.document.querySelector(
            '.Mrphs-siteHierarchy a[href*="/portal/site/"], #topnav a.link-container[aria-current="page"], ' +
            '#topnav .Mrphs-sitesNav__menuitem--active a.link-container');
          const breadcrumb = course && sitePath.exec(course.pathname);
          if (breadcrumb && course.origin === location.origin) {
            site = breadcrumb[1];
            source = frame;
          }
        }
        if (frame === frame.parent) break;
        frame = frame.parent;
      } catch {
        break;
      }
    }
    return { site, source };
  }

  function removeSections() {
    sections?.panel.remove();
    sections = undefined;
  }

  function updateSections(type) {
    const anchor = type === 'resources' ? document.querySelector('form#showForm') :
      document.querySelector('.Mrphs-toolBody, .portletBody, .Mrphs-classInfo, .Mrphs-toolTitleNav');
    const { site, source } = courseContext();
    if (!site || !anchor) {
      removeSections();
      return;
    }

    const courseHome = '/portal/site/' + site;
    const links = new Map();
    for (const page of new Set([window, source])) {
      if (!page) continue;
      for (const link of page.document.querySelectorAll(toolLinks)) {
        if (link.origin !== location.origin) continue;
        const url = new URL(link.href);
        const name = tidy(link.textContent) || tidy(link.title);
        if (!name || !url.pathname.startsWith(courseHome + '/')) continue;
        if (!links.has(url.href)) links.set(url.href, { name, page,
          current: url.pathname === location.pathname || url.pathname === source?.location.pathname ||
            link.getAttribute('aria-current') === 'page' });
      }
    }
    if (!links.size && location.pathname.replace(/\/$/, '') === courseHome) {
      removeSections();
      return;
    }
    const signature = JSON.stringify([...links].map(([href, { name, current }]) => [href, name, current]));
    if (sections?.anchor === anchor && sections.site === site && sections.source === source &&
        sections.signature === signature && sections.panel.isConnected) return;
    removeSections();

    const panel = element('nav', 'aums-modernizer-course-sections');
    panel.setAttribute('aria-label', 'Course sections');
    panel.append(element('span', 'aums-modernizer-course-sections-title', 'Course sections'));
    const entries = links.size ? links : [[courseHome, { name: 'Open course home', page: source || window }]];
    for (const [href, { name, page, current }] of entries) {
      const link = element('a', 'aums-modernizer-course-section', name);
      link.href = href;
      if (current) link.setAttribute('aria-current', 'page');
      if (page !== window) link.addEventListener('click', (event) => {
        if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        page.location.assign(link.href);
      });
      panel.append(link);
    }
    anchor.before(panel);
    sections = { anchor, panel, signature, site, source };
  }

  function labelSidebarControl(node, attributes) {
    if (!node || sidebarControls.has(node)) return;
    const added = {};
    for (const [attribute, value] of Object.entries(attributes)) {
      if (node.hasAttribute(attribute)) continue;
      node.setAttribute(attribute, value);
      added[attribute] = value;
    }
    sidebarControls.set(node, added);
  }

  function activateSidebarToggle(event) {
    if (event.defaultPrevented || event.repeat || !['Enter', ' '].includes(event.key)) return;
    event.preventDefault();
    event.currentTarget.click();
  }

  function updateSidebar() {
    const toggle = document.querySelector('#navbar-menu div.sidebar-toggler');
    labelSidebarControl(toggle, { role: 'button', tabindex: '0', 'aria-label': 'Toggle AUMS sidebar' });
    toggle?.addEventListener('keydown', activateSidebarToggle);
    const search = document.querySelector('#frmSidebarSearch .submit');
    if (search && !tidy(search.textContent)) labelSidebarControl(search, { 'aria-label': 'Search AUMS menus' });
  }

  function openHomeFromLogo(event) {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const home = document.querySelector('#top_home > a:not([data-toggle="dropdown"])');
    if (!home || home === event.currentTarget) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    home.click();
  }

  function restoreLogo() {
    if (!logoLink) return;
    const { node, href } = logoLink;
    node.removeEventListener('click', openHomeFromLogo, true);
    if (node.getAttribute('href') === homePath) {
      if (href === null) node.removeAttribute('href');
      else node.setAttribute('href', href);
    }
    logoLink = undefined;
  }

  function updateLogo() {
    const node = document.querySelector('.page-header .page-logo > a');
    if (!node || logoLink?.node === node) return;
    restoreLogo();
    logoLink = { node, href: node.getAttribute('href') };
    node.setAttribute('href', homePath);
    labelSidebarControl(node, { 'aria-label': 'AUMS home and pinned courses' });
    node.addEventListener('click', openHomeFromLogo, true);
  }

  function restore() {
    delete root.dataset.aumsModernizer;
    removeFinder();
    removeSections();
    globalThis.AumsResources?.restore();
    globalThis.AumsReports?.restore();
    restoreLogo();
    for (const [node, attributes] of sidebarControls) {
      node.removeEventListener('keydown', activateSidebarToggle);
      for (const [name, value] of Object.entries(attributes)) {
        if (node.getAttribute(name) === value) node.removeAttribute(name);
      }
    }
    sidebarControls.clear();
    for (const [link, label] of replacedLabels) restoreLabel(link, label);
    for (const table of document.querySelectorAll('.aums-modernizer-table')) table.classList.remove('aums-modernizer-table');
  }

  function render() {
    const path = location.pathname.replace(/\/$/, '');
    const type = enabled ? pageType(path) : '';
    if (!type) {
      if (root.dataset.aumsModernizer) restore();
      return;
    }
    if (root.dataset.aumsModernizer && root.dataset.aumsModernizer !== type) restore();
    root.dataset.aumsModernizer = type;
    if (type === 'shell') {
      updateSidebar();
      updateLogo();
    }
    if (type === 'home' || type === 'course' || type === 'resources') {
      updateFinder(updateCourses());
    }
    if (type === 'course' || type === 'resources' || type === 'tool') updateSections(type);
    if (type === 'report') globalThis.AumsReports?.update(reportHeaders(path));
    if (type === 'resources') {
      updateResourceTables();
      globalThis.AumsResources?.update();
    }
  }

  function schedule() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => {
      pending = false;
      render();
      observeLayout();
    });
  }

  function observeLayout() {
    observer?.disconnect();
    if (!enabled) return;
    const type = root.dataset.aumsModernizer;
    const targets = [];
    if (['home', 'course', 'resources'].includes(type)) targets.push('#topnav', '#selectSiteModal');
    if (type === 'course' || type === 'resources') targets.push('.Mrphs-toolsNav__menu', '#toolMenu', '#toolMenuWrap');
    if (type === 'resources') targets.push('form#showForm');
    if (type === 'report') targets.push('#ir-generated-fieldset');
    if (!targets.length) return;
    const nodes = [...document.querySelectorAll(targets.join(','))];
    observer ??= new MutationObserver((changes) => {
      if (changes.some(({ target }) => !target.parentElement?.closest('.aums-modernizer-report-bar') &&
          !target.closest?.('.aums-modernizer-report-bar, .aums-modernizer-resource-bar, .aums-modernizer-course-sections'))) schedule();
    });
    const parents = new Set(nodes.map((node) => node.parentElement));
    for (const parent of parents) observer.observe(parent, { childList: true });
    for (const node of nodes) {
      observer.observe(node, { subtree: true, childList: true, characterData: true,
        attributes: true, attributeFilter: ['href', 'title', 'hidden', 'aria-hidden', 'value'] });
    }
  }

  function setEnabled(value) {
    enabled = value !== false;
    observer?.disconnect();
    render();
    observeLayout();
  }

  let receivedChange = false;
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local' || !changes.modernLayout) return;
    receivedChange = true;
    setEnabled(changes.modernLayout.newValue);
  });
  chrome.storage.local.get('modernLayout').then(({ modernLayout }) => {
    if (!receivedChange) setEnabled(modernLayout);
  }).catch(() => {
    if (!receivedChange) setEnabled(false);
  });
})();
