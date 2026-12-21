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
  const staffHomePath = '/aums/Jsp/DefineComponent/StaffHomePage.jsp';
  const courseSelector = '#topnav li.Mrphs-sitesNav__menuitem a.link-container[title], #selectSiteModal .fav-sites-entry a[title][href]';
  const toolLinks = '.Mrphs-toolsNav__menu a[href], #toolMenu a[href], #toolMenuWrap a[href], .Mrphs-sitesNav__submenu a[href]';
  const sitePath = /^\/portal\/site\/((?!~|%7e)[^/]+)(?:\/|$)/i;
  const replacedLabels = new Map();
  const sidebarControls = new Map();
  const contentFrames = 'iframe#maincontentframe, iframe#Iframe1, iframe#sakaiframeId, iframe.portletMainIframe';
  const scrollingDefaults = new Map();
  let sizedFrame;
  let frameParent;
  let frameResize;
  let frameSizeRequest = 0;
  let enabled;
  let finder;
  let sections;
  let logoLink;
  let observer;
  let pending = false;
  let legacyHeader;
  const appearance = globalThis.AumsAppearance;

  const tidy = (value) => (value || '').replace(/\s+/g, ' ').trim();

  function element(tag, className, text) {
    const node = document.createElement(tag);
    node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function findLegacyNav() {
    const labels = /^(registration|exam scores|fees?|dues|personal|library|opac)$/i;
    const groups = new Map();
    for (const node of document.querySelectorAll('a, button, td, [role="menuitem"], div, span')) {
      const text = tidy(node.textContent);
      if (!labels.test(text)) continue;
      for (const selector of ['tr', 'nav, [role="menubar"], ul', '[id*="menu" i], [class~="menu"]']) {
        const group = node.closest(selector);
        if (!group) continue;
        if (!groups.has(group)) groups.set(group, new Set());
        groups.get(group).add(text.toLowerCase());
      }
    }
    return [...groups].find(([, names]) => names.size >= 3 && names.has('registration'))?.[0];
  }

  const legacyActionSelector = 'a[href], button, input[type="image"], [role="button"], [onclick]';

  function findLegacyBanner(nav) {
    const beforeNav = (node) => !nav || Boolean(nav.compareDocumentPosition(node) & Node.DOCUMENT_POSITION_PRECEDING);
    const rows = [...document.querySelectorAll('tr')].filter(beforeNav);
    let best;
    let bestScore = 0;
    for (const row of rows) {
      if (nav && row.contains(nav)) continue;
      const welcome = /\bwelcome\b/i.test(tidy(row.textContent));
      const brand = [...row.querySelectorAll('img, [background]')].some((node) =>
        /amrita|academic management|aums/i.test(
          [node.getAttribute('alt'), node.title, node.getAttribute('src'), node.getAttribute('background')].join(' ')));
      const actions = row.querySelectorAll(legacyActionSelector).length;
      if (!(welcome || brand) || (!welcome && actions < 2)) continue;
      const score = (welcome ? 8 : 0) + (brand ? 4 : 0) + Math.min(actions, 8);
      if (score > bestScore || (score === bestScore && best?.contains(row))) {
        best = row;
        bestScore = score;
      }
    }
    return best;
  }

  function legacyShellBands() {
    const frame = document.querySelector('iframe#maincontentframe');
    const content = frame?.closest('td');
    const table = content?.closest('table');
    if (!table) return {};
    const frameBox = frame.getBoundingClientRect();
    if (frameBox.width < 220) return {};
    const bands = [...table.querySelectorAll('td')].filter((cell) => {
      if (cell === content || cell.closest('table') !== table) return false;
      const box = cell.getBoundingClientRect();
      return box.width >= frameBox.width * .7 && box.height >= 14 && box.height <= 75 &&
        box.bottom <= frameBox.top + 2 && frameBox.top - box.top <= 160;
    }).sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top);
    if (bands.length < 2) return {};
    return { banner: bands[0], nav: bands[1], content };
  }

  function inShellFrame(path) {
    if (path === shellPath) return true;
    if (window === window.top || !document.referrer) return false;
    const parent = new URL(document.referrer);
    return parent.origin === location.origin && parent.pathname === shellPath;
  }

  function capturedLegacyBanner() {
    const banner = document.querySelector('#north');
    return banner?.querySelector('#top_icons #top_home') && document.getElementById('menumaindiv') ? banner : null;
  }

  function pageType(path) {
    if (!path.startsWith('/aums/Jsp/') && !['/portal', '/index.jsp'].includes(path) && !path.startsWith('/portal/')) return '';
    if (/(?:profile|password|account|\/logout|\/login|\/site\/(?:~|%7e))/i.test(path) ||
        document.querySelector('#profile2, #profile, .profile2, .Mrphs-sakai-profile2, [data-tool-id^="sakai.profile"]')) return '';
    if (document.querySelector('input[type="password"]')) return '';
    if ((path === '/index.jsp' && document.querySelector('iframe#sakaiframeId')) ||
        (path === staffHomePath && document.querySelector('iframe#Iframe1'))) return 'wrapper';
    if (inShellFrame(path) && capturedLegacyBanner()) return 'legacy-shell';
    if (path === shellPath && document.querySelector('.page-header') &&
        document.querySelector('.page-sidebar-menu') && document.querySelector('iframe#maincontentframe')) {
      return 'shell';
    }
    if (inShellFrame(path) && (legacyShellBands().banner || findLegacyNav() || findLegacyBanner())) return 'legacy-shell';
    if (reportHeaders(path) && document.querySelector('#ir-generated-fieldset')) {
      return 'report';
    }
    if (path.startsWith('/aums/Jsp/') && window !== window.top &&
        document.querySelector('.portlet #ir-generated-fieldset, body.bodyBg .portlet.light.bordered')) return 'jsp';
    if (path.startsWith('/aums/Jsp/') && document.body?.matches('.bodyBg') &&
        document.querySelector('form :is(fieldset, table)')) return 'legacy-page';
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
    const entries = new Map();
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
      if (item) entries.set(item, [entries.get(item), course.searchable].filter(Boolean).join(' '));
    }
    for (const [link, label] of replacedLabels) {
      if (!active.has(link)) restoreLabel(link, label);
    }
    return [...entries].map(([item, searchable]) => ({ item, searchable }));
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
    if (finder?.nav !== nav || finder.host !== nav.parentElement || !finder.panel.isConnected) {
      const query = finder?.nav === nav ? finder.input.value : '';
      removeFinder();
      const panel = element('div', 'aums-modernizer-finder');
      const heading = element('h2', 'aums-modernizer-finder-heading', 'Pinned courses');
      const summary = element('div', 'aums-modernizer-finder-summary');
      const input = element('input', 'aums-modernizer-search');
      input.type = 'search';
      input.value = query;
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
    event.preventDefault();
    event.stopImmediatePropagation();
    const home = document.querySelector('#top_home > a:not([data-toggle="dropdown"]), #north #top_home[onclick]');
    if (home && home !== event.currentTarget) home.click();
    else window.top.location.assign(homePath);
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

  function removeLegacyHeader() {
    if (!legacyHeader) return;
    legacyHeader.cleanup?.();
    for (const [node, name] of legacyHeader.marked) node.classList.remove(name);
    for (const label of legacyHeader.labels) label.remove();
    legacyHeader.controls?.remove();
    legacyHeader = undefined;
  }

  function watchLegacyAvatar(banner) {
    const holder = banner.querySelector('#div_viewphoto');
    if (!holder) return () => {};
    function update() {
      const photo = holder.querySelector('img#viewphoto');
      const source = photo?.currentSrc || photo?.getAttribute('src') || '';
      const hasPhoto = photo?.naturalWidth > 0 && !/(?:^|\/)abs\.jpg(?:[?#]|$)/i.test(source);
      holder.classList.toggle('aums-modernizer-avatar-fallback', !hasPhoto);
    }
    holder.classList.add('aums-modernizer-avatar');
    // Image events do not bubble, but capture also handles a replaced image.
    holder.addEventListener('load', update, true);
    holder.addEventListener('error', update, true);
    const changes = new MutationObserver(update);
    changes.observe(holder, { subtree: true, childList: true, attributes: true, attributeFilter: ['src', 'srcset'] });
    update();
    return () => {
      changes.disconnect();
      holder.classList.remove('aums-modernizer-avatar', 'aums-modernizer-avatar-fallback');
      holder.removeEventListener('load', update, true);
      holder.removeEventListener('error', update, true);
    };
  }

  function scheduleFrameSize() {
    if (frameSizeRequest) return;
    frameSizeRequest = requestAnimationFrame(() => {
      frameSizeRequest = 0;
      if (!sizedFrame?.isConnected || !sizedFrame.getClientRects().length) return;
      const viewport = document.compatMode === 'BackCompat' ? window.innerHeight : root.clientHeight;
      const top = sizedFrame.getBoundingClientRect().top + window.scrollY;
      const available = Math.floor(viewport - top);
      const limit = available > 0 ? available + 'px' : '';
      if (sizedFrame.style.getPropertyValue('--aum-frame-limit') !== limit) {
        if (limit) sizedFrame.style.setProperty('--aum-frame-limit', limit);
        else sizedFrame.style.removeProperty('--aum-frame-limit');
      }
    });
  }

  function stopFrameSizing() {
    if (!sizedFrame) return;
    if (frameSizeRequest) cancelAnimationFrame(frameSizeRequest);
    frameSizeRequest = 0;
    frameResize.disconnect();
    window.removeEventListener('resize', scheduleFrameSize);
    sizedFrame.removeEventListener('load', scheduleFrameSize);
    sizedFrame.classList.remove('aums-modernizer-sized-frame');
    sizedFrame.style.removeProperty('--aum-frame-limit');
    sizedFrame = frameParent = undefined;
  }

  function sizeShellFrame(type) {
    const selector = type === 'wrapper' ? 'iframe#Iframe1, iframe#sakaiframeId' :
      (type === 'shell' || type === 'legacy-shell') ? 'iframe#maincontentframe' : '';
    const frame = selector ? document.querySelector(selector) : null;
    if (frame === sizedFrame && frame?.parentElement === frameParent) {
      scheduleFrameSize();
      return;
    }
    stopFrameSizing();
    if (!frame) return;
    sizedFrame = frame;
    frameParent = frame.parentElement;
    frame.classList.add('aums-modernizer-sized-frame');
    frameResize = new ResizeObserver(scheduleFrameSize);
    frameResize.observe(frameParent);
    window.addEventListener('resize', scheduleFrameSize, { passive: true });
    frame.addEventListener('load', scheduleFrameSize);
    scheduleFrameSize();
  }

  function updateCapturedLegacyHeader(banner) {
    const navigation = document.getElementById('menumaindiv');
    const brandCell = banner.querySelector('table > tbody > tr > td:first-child');
    if (!brandCell) return false;
    if (legacyHeader?.banner === banner && legacyHeader.nav === navigation) return true;
    removeLegacyHeader();

    const controls = element('div', 'aums-modernizer-captured-brand');
    const logo = element('a', '', 'AUMS');
    logo.href = homePath;
    logo.target = '_top';
    logo.setAttribute('aria-label', 'AUMS home');
    logo.addEventListener('click', openHomeFromLogo, true);
    controls.append(logo);
    brandCell.prepend(controls);
    const marked = [[banner, 'aums-modernizer-captured-banner'],
      [brandCell, 'aums-modernizer-captured-brand-cell'], [navigation, 'aums-modernizer-captured-nav']];
    const labels = [];
    const actions = {
      top_message: 'Messages', top_home: 'Home', top_imgChatBtn: 'Classes', top_userprofile: 'Profile',
      top_location: 'Campus', top_password: 'Password', top_aboutus: 'About', top_logout: 'Sign out'
    };
    for (const [id, title] of Object.entries(actions)) {
      const icon = banner.querySelector('#top_icons img#' + id);
      if (!icon) continue;
      const button = element('button', 'aums-modernizer-captured-action', title);
      button.type = 'button';
      button.addEventListener('click', () => icon.click());
      icon.after(button);
      labels.push(button);
      marked.push([icon, 'aums-modernizer-captured-icon']);
    }
    for (const [node, className] of marked) node.classList.add(className);
    document.documentElement.classList.add('aums-modernizer-captured-shell');
    marked.push([document.documentElement, 'aums-modernizer-captured-shell']);
    legacyHeader = { nav: navigation, banner, marked, labels, controls, cleanup: watchLegacyAvatar(banner) };
    return true;
  }

  function updateLegacyHeader() {
    const captured = capturedLegacyBanner();
    if (captured && updateCapturedLegacyHeader(captured)) return;
    const bands = legacyShellBands();
    const nav = bands.nav || findLegacyNav();
    const banner = bands.banner || findLegacyBanner(nav);
    if (!nav && !banner) return;
    if (!legacyHeader || legacyHeader.nav !== nav || legacyHeader.banner !== banner) {
      removeLegacyHeader();
      const marked = [];
      const labels = [];
      const mark = (node, name) => {
        if (!node) return;
        node.classList.add(name);
        marked.push([node, name]);
      };
      mark(nav, 'aums-studio-legacy-nav');
      if (!banner && window !== window.top) {
        legacyHeader = { nav, banner, marked, labels };
        return;
      }

      const controls = element('div', 'aums-studio-legacy-controls');
      const brand = element('a', 'aums-studio-legacy-brand', 'AUMS');
      brand.href = homePath;
      brand.target = '_top';
      brand.setAttribute('aria-label', 'AUMS home');
      controls.append(brand);

      const brandCell = bands.banner || banner?.cells?.[0];
      if (brandCell) {
        mark(banner, 'aums-studio-legacy-banner');
        const bannerTable = banner.closest('table');
        if (nav && !bannerTable?.contains(nav)) mark(bannerTable, 'aums-studio-legacy-banner-table');
        if (bands.banner) {
          mark(bands.content, 'aums-studio-legacy-frame-cell');
          const markSurfaces = (band, name) => {
            const bounds = band.getBoundingClientRect();
            for (const child of band.querySelectorAll('div, table, tbody, tr, td')) {
              const box = child.getBoundingClientRect();
              const bannerArtwork = band === banner && box.left <= bounds.left + 8 &&
                box.width >= bounds.width * .2 && !child.querySelector('button, input, [role="button"]');
              if ((box.width >= bounds.width * .7 || bannerArtwork) && box.height <= bounds.height + 8) mark(child, name);
            }
          };
          markSurfaces(banner, 'aums-studio-legacy-banner-surface');
          markSurfaces(nav, 'aums-studio-legacy-nav-surface');
          markSurfaces(bands.content, 'aums-studio-legacy-frame-cell');
          controls.classList.add('aums-studio-legacy-controls-inline');
        }
        for (const image of brandCell.querySelectorAll('img')) {
          const label = [image.alt, image.title, image.getAttribute('src')].join(' ');
          if (image.getBoundingClientRect().width >= 160 || /academic management|amrita.*logo|aums.*logo/i.test(label)) {
            mark(image.closest('a') || image, 'aums-studio-legacy-original-brand');
          }
        }
        for (const action of banner.querySelectorAll('a[href], button, [role="button"]')) {
          if (action.classList.contains('aums-studio-legacy-original-brand')) continue;
          mark(action, 'aums-studio-legacy-action');
          const icon = action.querySelector('img');
          const name = tidy(action.getAttribute('aria-label') || action.title || icon?.title || icon?.alt);
          if (!tidy(action.textContent) && name && name.length <= 22) {
            const label = element('span', 'aums-studio-legacy-action-label', name);
            mark(icon, 'aums-studio-legacy-original-brand');
            action.append(label);
            labels.push(label);
          }
        }
        brandCell.prepend(controls);
      } else if (nav) {
        (nav.closest('table') || nav).before(controls);
      }
      legacyHeader = { nav, banner, marked, labels, controls };
    }
  }

  function restore() {
    delete root.dataset.aumsModernizer;
    delete root.dataset.aumsScrollContent;
    stopFrameSizing();
    for (const [frame, original] of scrollingDefaults) {
      if (frame.getAttribute('scrolling') === 'auto') frame.setAttribute('scrolling', original);
    }
    scrollingDefaults.clear();
    removeFinder();
    removeSections();
    globalThis.AumsResources?.restore();
    globalThis.AumsReports?.restore();
    restoreLogo();
    removeLegacyHeader();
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

  function allowContentScrolling(type) {
    for (const frame of scrollingDefaults.keys()) {
      if (!frame.isConnected) scrollingDefaults.delete(frame);
    }
    for (const frame of document.querySelectorAll(contentFrames)) {
      const original = frame.getAttribute('scrolling');
      if (original?.toLowerCase() !== 'no') continue;
      if (!scrollingDefaults.has(frame)) scrollingDefaults.set(frame, original);
      frame.setAttribute('scrolling', 'auto');
    }
    if (window !== window.top && !['shell', 'legacy-shell'].includes(type)) {
      root.dataset.aumsScrollContent = document.compatMode === 'BackCompat' ? 'quirks' : 'standard';
    }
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
    allowContentScrolling(type);
    if (type === 'shell') {
      updateSidebar();
      updateLogo();
    }
    if (type === 'legacy-shell') updateLegacyHeader();
    sizeShellFrame(type);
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
    if (document.querySelector(contentFrames)) targets.push(contentFrames);
    if (!targets.length) return;
    const nodes = [...document.querySelectorAll(targets.join(','))];
    observer ??= new MutationObserver((changes) => {
      if (changes.some(({ target, attributeName, oldValue }) => {
        const node = target.nodeType === Node.ELEMENT_NODE ? target : target.parentElement;
        if (node?.closest('.aums-modernizer-report-bar, .aums-modernizer-resource-bar, .aums-modernizer-course-sections, .aums-modernizer-finder')) return false;
        if (attributeName === 'style') {
          const visibilityStyles = (value) => (value || '').match(/(?:^|;)\s*(?:display|visibility)\s*:[^;]*/gi)?.join(';') || '';
          return visibilityStyles(oldValue) !== visibilityStyles(target.getAttribute('style'));
        }
        if (attributeName !== 'class') return true;
        const nativeClasses = (value) => (value || '').split(/\s+/)
          .filter((name) => !name.startsWith('aums-modernizer-') &&
            !(node.matches('tr, th, td') && /^(?:hover|odd|even)$/.test(name))).join(' ').trim();
        return nativeClasses(oldValue) !== nativeClasses(target.getAttribute('class'));
      })) schedule();
    });
    const parents = new Set(nodes.map((node) => node.parentElement));
    for (const parent of parents) {
      if (parent) observer.observe(parent, { childList: true });
    }
    for (const node of nodes) {
      observer.observe(node, { subtree: true, childList: true, characterData: true,
        attributes: true, attributeOldValue: true,
        attributeFilter: ['class', 'style', 'href', 'title', 'hidden', 'aria-hidden', 'value', 'scrolling'] });
    }
  }

  function setEnabled(value) {
    enabled = value !== false;
    observer?.disconnect();
    render();
    observeLayout();
  }

  appearance.watch((settings) => {
    appearance.apply(settings);
    if (enabled !== settings.modernLayout) setEnabled(settings.modernLayout);
  });
})();
