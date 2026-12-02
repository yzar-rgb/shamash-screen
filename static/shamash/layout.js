// Shamash layout: see shamash/README.md
// Regroups the screen's navigation at runtime. Nothing is re-implemented or removed:
// the original strip buttons stay in the page (hidden) and every new button calls the
// same upstream functions (switchPanel, switchSettingsSection, the dashboard link).
//   Strip:    Home, Chats, Work, Brain, More tools (+ the Settings gear, unchanged)
//   Phone:    a bottom tab bar with the same 5 entries (Settings sits under More)
//   Settings: everyday first, then one "Advanced" fold
//   Plugins / Extensions / Providers: shown words say "engine", never the upstream name
(function () {
  'use strict';
  if (window.__shamashLayout) return;
  window.__shamashLayout = true;

  var D = document;
  function byId(id) { return D.getElementById(id); }
  function q(sel, root) { try { return (root || D).querySelector(sel); } catch (_) { return null; } }
  function qa(sel, root) { try { return Array.prototype.slice.call((root || D).querySelectorAll(sel)); } catch (_) { return []; } }
  function guard(fn) {
    return function () {
      try { return fn.apply(this, arguments); }
      catch (e) { try { console.warn('[shamash layout]', e); } catch (_) {} }
    };
  }
  function store(key, val) {
    try {
      if (val === undefined) return localStorage.getItem('shamash-layout-' + key);
      localStorage.setItem('shamash-layout-' + key, val);
    } catch (_) { return null; }
  }

  // ---------------------------------------------------------------- icons (from the skin mockups)
  var ICON = {
    home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/>',
    chat: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.4-4.6A8 8 0 1 1 21 12z"/>',
    work: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2"/>',
    brain: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/>',
    more: '<circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
    kanban: '<rect x="3" y="4" width="5" height="16" rx="1"/><rect x="10" y="4" width="5" height="10" rx="1"/><rect x="17" y="4" width="4" height="13" rx="1"/>',
    folder: '<path d="M3 6a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    check: '<path d="M5 12.5 10 17l9-10"/>',
    bolt: '<path d="M13 3 4 14h7l-1 7 9-11h-7z"/>',
    memory: '<path d="M12 4.5a2.5 2.5 0 0 0-4.96-.46 2.5 2.5 0 0 0-1.98 3 2.5 2.5 0 0 0-1.32 4.24 3 3 0 0 0 .34 5.58A2.5 2.5 0 0 0 12 19.5z"/><path d="M12 4.5a2.5 2.5 0 0 1 4.96-.46 2.5 2.5 0 0 1 1.98 3 2.5 2.5 0 0 1 1.32 4.24 3 3 0 0 1-.34 5.58A2.5 2.5 0 0 1 12 19.5z"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    doc: '<path d="M14 3H6v18h12V7z"/><path d="M14 3v4h4"/>',
    grid: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-2.9-1.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.7 1.7 0 0 0 3 15H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.2-2.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.7 1.7 0 0 0 9 4.6V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 2.9 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1A1.7 1.7 0 0 0 19.4 9H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 2z"/>',
    lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    chevron: '<path d="m9 6 6 6-6 6"/>',
    ext: '<path d="M14 3h7v7"/><path d="M10 14 21 3"/><path d="M21 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5"/>',
    plug: '<path d="M9 2v6"/><path d="M15 2v6"/><path d="M7 8h10v4a5 5 0 0 1-10 0V8z"/><path d="M12 17v5"/>'
  };
  function svg(name, size) {
    size = size || 18;
    return '<svg aria-hidden="true" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + (ICON[name] || '') + '</svg>';
  }
  function el(tag, cls, html) {
    var e = D.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }

  // ---------------------------------------------------------------- sections
  var SECTIONS = [
    { id: 'home', label: 'Home', icon: 'home', tip: 'Home: start a new chat' },
    { id: 'chats', label: 'Chats', icon: 'chat', tip: 'Chats: your conversations and search' },
    { id: 'work', label: 'Work', icon: 'work', panels: [
      ['tasks', 'Scheduled jobs', 'list'], ['kanban', 'Board', 'kanban'],
      ['workspaces', 'Files', 'folder'], ['todos', 'Task list', 'check']] },
    { id: 'brain', label: 'Brain', icon: 'brain', panels: [
      ['skills', 'Skills', 'bolt'], ['memory', 'Memory', 'memory'],
      ['profiles', 'Helpers', 'user'], ['insights', 'Insights', 'chart']] },
    { id: 'more', label: 'More', icon: 'more', tip: 'More tools: Logs, Dashboard', menu: true }
  ];
  var PANEL_SECTION = { logs: 'more' };
  SECTIONS.forEach(function (s) {
    (s.panels || []).forEach(function (p) { PANEL_SECTION[p[0]] = s.id; });
    if (s.panels && !s.tip) s.tip = s.label + ': ' + s.panels.map(function (p) { return p[1]; }).join(', ');
  });
  function sectionById(id) { for (var i = 0; i < SECTIONS.length; i++) if (SECTIONS[i].id === id) return SECTIONS[i]; return null; }

  function isDesktop() {
    try { if (typeof _isDesktopWidth === 'function') return _isDesktopWidth(); } catch (_) {}
    try { return window.matchMedia('(min-width:641px)').matches; } catch (_) { return true; }
  }
  function curPanel() {
    try { if (typeof _currentPanel !== 'undefined' && _currentPanel) return _currentPanel; } catch (_) {}
    var a = q('.rail .nav-tab.active[data-panel]') || q('.sidebar-nav .nav-tab.active[data-panel]');
    return (a && a.getAttribute('data-panel')) || 'chat';
  }
  function sidebarEl() { return q('.layout > .sidebar') || q('.sidebar'); }
  function drawerOpen() { var s = sidebarEl(); return !!(s && s.classList.contains('mobile-open')); }
  function collapsed() {
    try { if (typeof _isSidebarCollapsed === 'function') return _isSidebarCollapsed(); } catch (_) {}
    var l = q('.layout'); return !!(l && l.classList.contains('sidebar-collapsed'));
  }
  function emptyChat() {
    try { if (typeof S !== 'undefined' && S && !S.session) return true; } catch (_) {}
    try { if (typeof _currentSessionIsReusableEmptyChat === 'function') return !!_currentSessionIsReusableEmptyChat(); } catch (_) {}
    try { return !(typeof S !== 'undefined' && S && S.session && S.session.message_count > 0); } catch (_) { return true; }
  }
  // The original strip button for a panel (rail on desktop; it stays in the page, hidden).
  function origBtn(panel) { return q('.rail .nav-tab[data-panel="' + panel + '"]') || q('.sidebar-nav .nav-tab[data-panel="' + panel + '"]'); }
  function panelHidden(panel) {
    var b = origBtn(panel);
    return !b || b.classList.contains('nav-tab-hidden') || b.hidden;
  }
  function visiblePanels(sec) { return (sec.panels || []).filter(function (p) { return !panelHidden(p[0]); }); }
  function defaultPanel(sec) {
    var vis = visiblePanels(sec);
    var last = store('last-' + sec.id);
    for (var i = 0; i < vis.length; i++) if (vis[i][0] === last) return last;
    return vis.length ? vis[0][0] : null;
  }
  function go(panel, opts) {
    if (typeof window.switchPanel !== 'function') return;
    try { var r = window.switchPanel(panel, opts || {}); if (r && r.catch) r.catch(function () {}); } catch (_) {}
  }
  // The section just tapped stays lit while the screen catches up, so the highlight never passes
  // through another section on the way (e.g. Home lighting up for a moment on the way to Chats).
  var intent = null, intentTimer = 0;
  function setIntent(id) {
    intent = id;
    clearTimeout(intentTimer);
    intentTimer = setTimeout(guard(function () { intent = null; sync(); }), 450);
    sync();
  }
  function activeSection() {
    if (intent !== null) return intent;
    var p = curPanel();
    if (p !== 'chat') chatsMode = false;
    if (p === 'chat') {
      if (!isDesktop()) return drawerOpen() ? 'chats' : (emptyChat() ? 'home' : 'chats');
      return (chatsMode || !emptyChat()) ? 'chats' : 'home';
    }
    if (p === 'settings') return isDesktop() ? '' : 'more';
    return PANEL_SECTION[p] || '';
  }

  // ---------------------------------------------------------------- actions
  var chatsMode = false; // Chats was picked on purpose (desktop: the list is the point, not the empty chat)
  function goHome() {
    closeMore();
    chatsMode = false;
    setIntent('home');
    // phone: the drawer goes at once (no slide), so it never shows the chat list on its way out
    if (!isDesktop() && drawerOpen()) {
      var side = sidebarEl();
      if (side) {
        // (the drawer animates its visibility, and an animation beats any rule: switch it off for this moment)
        side.style.setProperty('transition', 'none', 'important');
        side.style.setProperty('visibility', 'hidden', 'important');
        setTimeout(function () { side.style.removeProperty('visibility'); side.style.removeProperty('transition'); }, 400);
      }
    }
    if (!isDesktop() && typeof closeMobileSidebar === 'function') { try { closeMobileSidebar(); } catch (_) {} }
    if (curPanel() !== 'chat') go('chat');
    var nb = byId('btnNewChat');
    if (nb) { try { nb.click(); } catch (_) {} }
    try { D.dispatchEvent(new CustomEvent('shamash:home')); } catch (_) {}
    later(sync);
  }
  function goChats() {
    closeMore();
    var p = curPanel();
    if (!isDesktop()) {
      if (p === 'chat' && drawerOpen()) { try { closeMobileSidebar(); } catch (_) {} }
      else { setIntent('chats'); go('chat', { fromRailClick: true }); }
    } else if (p !== 'chat') {
      chatsMode = true;
      setIntent('chats');
      go('chat', { fromRailClick: true });
    } else if (collapsed()) {
      try { expandSidebar(); } catch (_) {}
    } else if (activeSection() === 'chats' && chatsMode) {
      go('chat', { fromRailClick: true }); // same as the old strip: a second click folds the list away
      later(sync); return;
    }
    chatsMode = true;
    var s = byId('sessionSearch');
    if (s && isDesktop()) { try { s.focus({ preventScroll: true }); } catch (_) {} }
    sync();
    later(sync);
  }
  function showDrawerAgain() {
    var sd = sidebarEl();
    if (sd) { sd.style.removeProperty('visibility'); sd.style.removeProperty('transition'); }
  }
  function openSection(sec) {
    if (sec.id === 'home') return goHome();
    showDrawerAgain();   // a quick tap right after Home: the drawer shows normally
    if (sec.id === 'chats') return goChats();
    if (sec.menu) return toggleMore();
    closeMore();
    var p = curPanel();
    if (PANEL_SECTION[p] === sec.id) {
      // Second click on the open section: same as the old strip (fold the side list / close the drawer).
      if (!isDesktop() && drawerOpen()) { try { closeMobileSidebar(); } catch (_) {} }
      else go(p, { fromRailClick: true });
      later(sync); return;
    }
    var target = defaultPanel(sec);
    if (target) { setIntent(sec.id); go(target, { fromRailClick: true }); }
    later(sync);
  }
  function openPanel(panel) {
    closeMore();
    if (curPanel() === panel) {
      if (isDesktop() && collapsed()) { try { expandSidebar(); } catch (_) {} }
      return;
    }
    go(panel, { fromRailClick: true });
    later(sync);
  }

  // ---------------------------------------------------------------- strip (desktop) and tab bar (phone)
  var railBox = null, tabbar = null, subnav = null, moreMenu = null;

  function sectionButton(sec, phone) {
    var b = el('button', phone ? 'sh-tab' : 'rail-btn sh-sec has-tooltip', svg(sec.icon, phone ? 22 : 20) + '<span class="sh-sec-label">' + sec.label + '</span>');
    b.type = 'button';
    b.setAttribute('data-sh-section', sec.id);
    b.setAttribute('aria-label', sec.tip || sec.label);
    if (!phone) b.setAttribute('data-tooltip', sec.tip || sec.label);
    if (sec.menu) { b.setAttribute('aria-haspopup', 'menu'); b.setAttribute('aria-expanded', 'false'); }
    b.addEventListener('click', guard(function (e) { e.preventDefault(); e.stopPropagation(); openSection(sec, b); }));
    return b;
  }

  function buildRail() {
    var rail = q('.rail');
    if (!rail || q('.sh-rail-sections', rail)) return;
    railBox = el('div', 'sh-rail-sections');
    railBox.setAttribute('role', 'group');
    railBox.setAttribute('aria-label', 'Sections');
    SECTIONS.forEach(function (s) {
      if (s.menu) railBox.appendChild(el('div', 'sh-rail-sep'));
      railBox.appendChild(sectionButton(s, false));
    });
    rail.insertBefore(railBox, rail.firstChild);
    D.body.classList.add('sh-layout');
  }

  function buildTabbar() {
    if (q('.sh-tabbar')) return;
    tabbar = el('nav', 'sh-tabbar');
    tabbar.setAttribute('aria-label', 'Sections');
    SECTIONS.forEach(function (s) { tabbar.appendChild(sectionButton(s, true)); });
    D.body.appendChild(tabbar);
  }

  // A small row at the top of the side list: the panels of the open section.
  function buildSubnav() {
    var side = sidebarEl();
    if (!side || q('.sh-subnav', side)) return;
    subnav = el('div', 'sh-subnav');
    subnav.setAttribute('role', 'tablist');
    var first = q(':scope > .panel-view', side);
    side.insertBefore(subnav, first || null);
  }
  function renderSubnav() {
    if (!subnav) return;
    var p = curPanel();
    var secId = PANEL_SECTION[p];
    var sec = secId && sectionById(secId);
    if (!sec || !sec.panels) { subnav.hidden = true; subnav.removeAttribute('data-sec'); return; }
    var vis = visiblePanels(sec);
    var key = sec.id + ':' + vis.map(function (x) { return x[0]; }).join(',');
    if (subnav.getAttribute('data-key') !== key) {
      subnav.innerHTML = '';
      subnav.setAttribute('data-key', key);
      subnav.setAttribute('aria-label', sec.label);
      vis.forEach(function (x) {
        var b = el('button', 'sh-pill', svg(x[2], 14) + '<span>' + x[1] + '</span>');
        b.type = 'button';
        b.setAttribute('role', 'tab');
        b.setAttribute('data-sh-panel', x[0]);
        b.addEventListener('click', guard(function (e) { e.preventDefault(); openPanel(x[0]); }));
        subnav.appendChild(b);
      });
    }
    subnav.setAttribute('data-sec', sec.id);
    subnav.hidden = false;
    qa('.sh-pill', subnav).forEach(function (b) {
      var on = b.getAttribute('data-sh-panel') === p;
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
  }

  var wasCollapsed = null, unfreezeTimer = 0;
  function freezeSubnav() {
    if (!subnav) return;
    var c = collapsed();
    if (c === wasCollapsed) return;
    wasCollapsed = c;
    if (!isDesktop()) { subnav.style.width = ''; return; }
    clearTimeout(unfreezeTimer);
    if (c) { if (!subnav.style.width && subnav.offsetWidth > 120) subnav.style.width = subnav.offsetWidth + 'px'; return; }
    unfreezeTimer = setTimeout(guard(function () { if (!collapsed()) subnav.style.width = ''; }), 450);
  }

  // ---------------------------------------------------------------- More tools menu
  function railActionSources() {
    // Buttons other add-ons put on the strip (no panel of their own): listed under More.
    return qa('.rail > .nav-tab:not([data-panel]):not([data-dashboard-link])').filter(function (b) {
      if (b.hidden || b.classList.contains('nav-tab-hidden')) return false;
      if (b.style && (b.style.display === 'none' || b.style.visibility === 'hidden')) return false;
      return true;
    });
  }
  function moreItem(icon, label, note, onClick, disabled) {
    var b = el('button', 'sh-more-item', svg(icon, 17) + '<span class="sh-more-text"><span class="sh-more-label"></span>' + (note ? '<span class="sh-more-note"></span>' : '') + '</span>');
    b.type = 'button';
    b.setAttribute('role', 'menuitem');
    q('.sh-more-label', b).textContent = label;
    if (note) q('.sh-more-note', b).textContent = note;
    if (disabled) { b.disabled = true; b.setAttribute('aria-disabled', 'true'); }
    else b.addEventListener('click', guard(function (e) { e.preventDefault(); e.stopPropagation(); closeMore(); onClick(); }));
    return b;
  }
  function buildMoreMenu() {
    if (!moreMenu) {
      moreMenu = el('div', 'sh-more');
      moreMenu.setAttribute('role', 'menu');
      moreMenu.setAttribute('aria-label', 'More tools');
      moreMenu.hidden = true;
      D.body.appendChild(moreMenu);
    }
    moreMenu.innerHTML = '<div class="sh-more-title">More tools</div>';
    moreMenu.appendChild(moreItem('doc', 'Logs', 'What the engine has been doing', function () { openPanel('logs'); }));
    var dash = byId('dashboardRailBtn') || q('[data-dashboard-link]');
    var dashOn = !!(dash && dash.style.display !== 'none' && dash.getAttribute('data-dashboard-url'));
    dashOn = dashOn || !!(dash && dash.classList.contains('dashboard-link-visible'));
    moreMenu.appendChild(moreItem('grid', 'Dashboard', dashOn ? 'Opens in a new tab' : 'Not running right now', function () {
      try { dash.click(); } catch (_) {}
    }, !dashOn));
    railActionSources().forEach(function (src) {
      var label = src.getAttribute('data-tooltip') || src.getAttribute('aria-label') || src.title || 'Tool';
      moreMenu.appendChild(moreItem('ext', label, '', function () { try { src.click(); } catch (_) {} }));
    });
    var gear = moreItem('gear', 'Settings', '', function () { go('settings', { fromRailClick: true }); later(sync); });
    gear.classList.add('sh-more-phone-only');
    moreMenu.appendChild(gear);
  }
  function placeMore(anchor) {
    if (!moreMenu) return;
    if (!isDesktop()) { moreMenu.style.left = ''; moreMenu.style.top = ''; moreMenu.style.bottom = ''; return; }
    var r = anchor ? anchor.getBoundingClientRect() : { right: 52, top: 200 };
    moreMenu.style.left = Math.round(r.right + 10) + 'px';
    var h = moreMenu.offsetHeight || 200;
    moreMenu.style.top = Math.round(Math.max(8, Math.min(r.top - 8, window.innerHeight - h - 8))) + 'px';
  }
  function moreButtons() { return qa('[data-sh-section="more"]'); }
  function toggleMore() {
    if (moreMenu && !moreMenu.hidden) return closeMore();
    buildMoreMenu();
    moreMenu.hidden = false;
    var anchor = isDesktop() ? q('.sh-rail-sections [data-sh-section="more"]') : q('.sh-tabbar [data-sh-section="more"]');
    placeMore(anchor);
    moreButtons().forEach(function (b) { b.setAttribute('aria-expanded', 'true'); b.classList.add('open'); });
    var first = q('.sh-more-item:not([disabled])', moreMenu);
    if (first) { try { first.focus({ preventScroll: true }); } catch (_) {} }
  }
  function closeMore() {
    if (!moreMenu || moreMenu.hidden) return;
    moreMenu.hidden = true;
    moreButtons().forEach(function (b) { b.setAttribute('aria-expanded', 'false'); b.classList.remove('open'); });
  }

  // ---------------------------------------------------------------- keep the new buttons in step
  var syncTimer = 0;
  function later(fn) { setTimeout(guard(fn), 60); setTimeout(guard(fn), 400); }
  function sync() {
    var sec = activeSection();
    qa('[data-sh-section]').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-sh-section') === sec);
    });
    var p = curPanel();
    if (PANEL_SECTION[p] && PANEL_SECTION[p] !== 'more') store('last-' + PANEL_SECTION[p], p);
    renderSubnav();
  }
  function syncSoon() { clearTimeout(syncTimer); syncTimer = setTimeout(guard(sync), 120); }

  function wrapSwitchPanel() {
    var orig = window.switchPanel;
    if (typeof orig !== 'function' || orig.__shWrapped) return;
    var wrapped = function () {
      var r = orig.apply(this, arguments);
      // The screen sets the new panel (and opens the phone drawer) before its first wait, so the
      // highlight and the section pills can follow in the same frame. Waiting made them lag behind
      // the tap and pushed the page down a moment later (Joseph, Dec 2: "the menu is glitchy").
      guard(sync)();
      syncSoon();
      if (r && typeof r.then === 'function') r.then(syncSoon, syncSoon);
      return r;
    };
    wrapped.__shWrapped = true;
    window.switchPanel = wrapped;
  }

  // ---------------------------------------------------------------- plain words (English labels only)
  function patchWords() {
    if (typeof LOCALES === 'undefined' || !LOCALES || !LOCALES.en) return;
    var en = LOCALES.en;
    var words = {
      tab_tasks: 'Scheduled jobs', tab_kanban: 'Board', tab_workspaces: 'Files',
      tab_profiles: 'Helpers', tab_todos: 'Task list',
      settings_tab_system: 'System details', settings_tab_help: 'Help & about',
      kanban_no_data: 'Nothing on the board yet', kanban_unavailable: 'Board unavailable',
      kanban_view_lanes_saved: 'Board view: lanes by helper', kanban_view_consolidated_saved: 'Board view: all in one',
      kanban_view_update_failed: 'Could not change the board view: ',
      sessions_source_webui: 'Screen chats ({0})', sessions_source_cli: 'Terminal chats ({0})',
      agent_soul: "Shamash's identity", no_soul_yet: 'No identity written yet.',
      profiles_empty_title: 'Select a helper',
      profiles_empty_sub: 'Pick a helper from the list to see and change its settings, or make a new one.',
      workspaces_empty_title: 'Select a folder',
      workspaces_empty_sub: 'Pick a folder from the list to see its files and settings, or add a new one.',
      settings_help_issue_desc: 'The Shamash screen project page on GitHub.',
      settings_help_issue_link: 'Open project page'
    };
    // the top title bar has no word for the Board page: give it the same one
    try { if (typeof APP_TITLEBAR_KEYS !== 'undefined' && APP_TITLEBAR_KEYS && !APP_TITLEBAR_KEYS.kanban) APP_TITLEBAR_KEYS.kanban = 'tab_kanban'; } catch (_) {}
    Object.keys(words).forEach(function (k) { if (k in en && typeof en[k] === 'string') en[k] = words[k]; });
    try { if (typeof applyLocaleToDOM === 'function') applyLocaleToDOM(); } catch (_) {}
  }

  // ---------------------------------------------------------------- Settings: everyday first, then Advanced
  var ADVANCED = ['providers', 'plugins', 'extensions', 'system', 'help'];
  var advFold = null, advToggle = null, signinItem = null;
  var signinMode = false;
  // Our own entry (Sign-in & passkeys) is not an upstream section. Remember when it is open, and
  // on which upstream section it sits, so reopening Settings comes back to it (B6).
  var shActive = null; // { id: 'signin', base: 'system' }

  function menuItem(id, label, icon) {
    var b = el('button', 'side-menu-item sh-menu-item', svg(icon, 16) + '<span></span>');
    b.type = 'button';
    b.setAttribute('data-sh-settings', id);
    q('span', b).textContent = label;
    return b;
  }
  function setAdvOpen(open) {
    if (!advFold || !advToggle) return;
    advFold.hidden = !open;
    advToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    advToggle.classList.toggle('open', open);
    store('advanced-open', open ? '1' : '0');
  }
  function ensureSettings() {
    if (curPanel() !== 'settings') go('settings');
  }
  function markMenu(which) {
    qa('#settingsMenu .side-menu-item').forEach(function (it) {
      if (it.hasAttribute('data-sh-settings')) it.classList.toggle('active', it.getAttribute('data-sh-settings') === which);
      else if (which) it.classList.remove('active');
    });
  }
  function openSignin(focusEl) {
    ensureSettings();
    signinMode = true;
    try { switchSettingsSection('system', { fromSidebarItem: true }); } catch (_) {}
    signinMode = false;
    shActive = { id: 'signin', base: 'system' };
    markMenu('signin');
    var target = byId('settingsPassword');
    var field = (focusEl && focusEl.nodeType === 1 && focusEl.isConnected && focusEl.getClientRects().length) ? focusEl : (target && (target.closest('.settings-field') || target));
    if (field) {
      setTimeout(guard(function () {
        field.scrollIntoView({ block: 'start', behavior: 'smooth' });
        field.classList.add('sh-flash');
        setTimeout(function () { field.classList.remove('sh-flash'); }, 1600);
      }), 80);
    }
  }
  function wrapSwitchSettings() {
    var orig = window.switchSettingsSection;
    if (typeof orig !== 'function' || orig.__shWrapped) return;
    var wrapped = function (name, opts) {
      // A call with options is a choice (menu item, search result); without, Settings is
      // reopening on the section it remembers. Only a choice of something else leaves our entry.
      var reentry = !opts && !signinMode;
      if (!signinMode && shActive && !(reentry && name === shActive.base)) shActive = null;
      var r = orig.apply(this, arguments);
      try {
        if (curPanel() !== 'settings') return r; // only remembered for later: nothing on screen changed
        if (opts && opts.fromSidebarItem && !signinMode) { var ms = byId('mainSettings'); if (ms) ms.scrollTop = 0; }
        if (shActive && reentry) {
          markMenu(shActive.id);
          return r; // our entry sits outside Advanced: leave the fold as it is
        }
        if (!signinMode) qa('#settingsMenu [data-sh-settings]').forEach(function (it) { it.classList.remove('active'); });
        var sec = (typeof _currentSettingsSection !== 'undefined' && _currentSettingsSection) || name;
        if (ADVANCED.indexOf(sec) !== -1 && advFold && advFold.hidden && !signinMode) setAdvOpen(true);
      } catch (_) {}
      return r;
    };
    wrapped.__shWrapped = true;
    window.switchSettingsSection = wrapped;
  }
  // Settings search knows only the upstream panes: add our entry to its list (B7).
  var SEARCH_ENTRIES = [
    { id: 'signin', section: 'Sign-in & passkeys', label: 'Password and passkeys',
      words: 'sign in signin login log in password passkey passkeys passwordless lock security access' }
  ];
  function wrapSettingsSearch() {
    var origCollect = window._collectSettingsIndex;
    if (typeof origCollect === 'function' && !origCollect.__shWrapped) {
      var collect = function () {
        var index = origCollect.apply(this, arguments);
        try {
          if (Array.isArray(index)) {
            // the password and passkey fields upstream lists under System: shown (and opened) as ours
            var pw = byId('settingsPassword');
            index.forEach(function (entry) {
              var f = entry && entry.el;
              if (!f || entry.sectionKey !== 'system' || typeof f.contains !== 'function') return;
              if ((pw && f.contains(pw)) || f.id === 'passkeysSettingsBlock') {
                entry.sectionKey = 'Sign-in & passkeys';
                entry.shamashEntry = 'signin';
              }
            });
            SEARCH_ENTRIES.forEach(function (e) {
              index.unshift({
                label: e.label, titleText: e.section + ' ' + e.label, valueText: '', descriptionText: e.words,
                searchBlob: e.section + ' ' + e.label + ' ' + e.words, sectionKey: e.section, shamashEntry: e.id
              });
            });
            index.forEach(function (entry, i) { entry._settingsSearchIndex = i; });
          }
        } catch (_) {}
        return index;
      };
      collect.__shWrapped = true;
      window._collectSettingsIndex = collect;
    }
    var origNav = window._navigateToSettingsField;
    if (typeof origNav === 'function' && !origNav.__shWrapped) {
      var nav = function (entry) {
        if (entry && entry.shamashEntry === 'signin') return openSignin(entry.el);
        return origNav.apply(this, arguments);
      };
      nav.__shWrapped = true;
      window._navigateToSettingsField = nav;
    }
  }
  function buildSettings() {
    var menu = q('#settingsMenu .settings-menu-items');
    if (!menu || menu.getAttribute('data-sh') === '1') return;
    var get = function (s) { return q('.side-menu-item[data-settings-section="' + s + '"]', menu); };
    var items = {};
    ['appearance', 'conversation', 'preferences'].concat(ADVANCED).forEach(function (s) { items[s] = get(s); });
    if (!items.appearance || !items.system) return; // not the menu we know: leave it as it is
    menu.setAttribute('data-sh', '1');
    signinItem = menuItem('signin', 'Sign-in & passkeys', 'lock');
    signinItem.addEventListener('click', guard(function (e) { e.preventDefault(); openSignin(); }));
    var everyday = [items.appearance, signinItem, items.conversation, items.preferences];
    everyday.forEach(function (it) { if (it) menu.appendChild(it); });
    // Anything we don't know about stays in the everyday list, after Preferences.
    qa(':scope > .side-menu-item', menu).forEach(function (it) {
      var s = it.getAttribute('data-settings-section');
      if (s && ADVANCED.indexOf(s) === -1 && everyday.indexOf(it) === -1) menu.appendChild(it);
    });
    advToggle = el('button', 'side-menu-item sh-adv-toggle', svg('chevron', 14) + '<span>Advanced</span><span class="sh-adv-hint">Providers, plugins, extensions, system</span>');
    advToggle.type = 'button';
    advToggle.setAttribute('aria-controls', 'shSettingsAdvanced');
    advToggle.addEventListener('click', guard(function (e) { e.preventDefault(); setAdvOpen(advFold.hidden); }));
    advFold = el('div', 'sh-adv-fold');
    advFold.id = 'shSettingsAdvanced';
    advFold.setAttribute('role', 'group');
    advFold.setAttribute('aria-label', 'Advanced');
    ADVANCED.forEach(function (s) { if (items[s]) advFold.appendChild(items[s]); });
    menu.appendChild(advToggle);
    menu.appendChild(advFold);
    var cur = (typeof _currentSettingsSection !== 'undefined' && _currentSettingsSection) || '';
    setAdvOpen(store('advanced-open') === '1' || ADVANCED.indexOf(cur) !== -1);
  }

  // ---------------------------------------------------------------- no upstream name in the add-on lists
  var CMDS = '(model|auth|tools|setup|update|login|config|gateway|doctor|plugins|computer-use|dashboard|skills|profile|cron|mcp)';
  var WORDS = [
    [/\bby nesquena-hermes\b/g, 'by community'],
    [/\bnesquena-hermes\b/g, 'community'],
    [/\bHermes[- ]Agent\b/gi, 'Shamash engine'],
    [/\bHermes Web ?UI\b/gi, 'Shamash'],
    [new RegExp('\\bhermes ' + CMDS + '\\b', 'g'), 'shamash $1'],
    [/HERMES/g, 'ENGINE'],
    [/(^|[.!?]\s+)Hermes/g, '$1Engine'],
    [/\b([Aa]) (hermes)/gi, '$1n $2'],
    [/Hermes/g, 'engine'],
    [/hermes/gi, 'engine']
  ];
  var SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, INPUT: 1, SELECT: 1, OPTION: 1 };
  function cleanText(s) {
    if (/WebUI/.test(s)) s = s.replace(/(^|[^A-Za-z])WebUI\b/g, '$1Shamash');   // add-on texts from the original project
    if (!/hermes/i.test(s)) return s;
    // a web address shown as text: show plain words instead of a mangled address (the link itself is unchanged)
    if (/^\s*https?:\/\/\S*hermes\S*\s*$/i.test(s)) return 'engine docs ↗';
    for (var i = 0; i < WORDS.length; i++) s = s.replace(WORDS[i][0], WORDS[i][1]);
    return s;
  }
  function cleanTree(root) {
    if (!root) return;
    var w = D.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    var n, list = [];
    while ((n = w.nextNode())) if (/hermes|WebUI/i.test(n.nodeValue)) list.push(n);
    list.forEach(function (t) {
      var p = t.parentElement;
      if (!p || SKIP[p.tagName] || p.isContentEditable) return;
      if (p.closest('.provider-card-model-tag')) return; // a model's own published name is left as it is
      t.nodeValue = cleanText(t.nodeValue);
    });
    // what is shown on hover / read out (never values, links or data used by code)
    qa('[title],[aria-label],[data-tooltip],[placeholder]', root).forEach(function (e) {
      ['title', 'aria-label', 'data-tooltip', 'placeholder'].forEach(function (a) {
        var v = e.getAttribute(a);
        if (v && /hermes|WebUI/i.test(v)) e.setAttribute(a, cleanText(v));
      });
    });
  }
  function watchPane(id) {
    var pane = byId(id);
    if (!pane || pane.__shWatch) return;
    pane.__shWatch = true;
    var pending = false, mo;
    var run = guard(function () {
      pending = false;
      cleanTree(pane);
      if (mo) mo.takeRecords();
    });
    run();
    if (!window.MutationObserver) return;
    mo = new MutationObserver(function () {
      if (pending) return;
      pending = true;
      (window.requestAnimationFrame || setTimeout)(run);
    });
    mo.observe(pane, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['title', 'aria-label', 'data-tooltip', 'placeholder'] });
  }

  // ---------------------------------------------------------------- start
  function watchShell() {
    if (!window.MutationObserver) return;
    // The phone drawer opening/closing and the side list folding change which section is lit.
    var side = sidebarEl(), lay = q('.layout');
    var mo = new MutationObserver(syncSoon);
    if (side) mo.observe(side, { attributes: true, attributeFilter: ['class'] });
    if (lay) mo.observe(lay, { attributes: true, attributeFilter: ['class'] });
    // Tabs hidden/shown in Preferences, or add-ons adding strip buttons.
    var rail = q('.rail');
    if (rail) new MutationObserver(function () { syncSoon(); }).observe(rail, { attributes: true, subtree: true, attributeFilter: ['class', 'style', 'hidden'] });
    // The Home (empty chat) appearing or going away changes which section is lit (Home vs Chats).
    var es = byId('emptyState');
    if (es) new MutationObserver(function () { guard(sync)(); syncSoon(); }).observe(es, { attributes: true, attributeFilter: ['style', 'class'] });
    // 6: folding / unfolding the side list: keep the pill row at its open width while the list
    // slides, so the pills don't re-wrap and push the page down for a moment
    wasCollapsed = collapsed();
    if (lay) new MutationObserver(guard(freezeSubnav)).observe(lay, { attributes: true, attributeFilter: ['class'] });
  }
  function onGlobalClick(e) {
    if (!(e.target.closest && e.target.closest('[data-sh-section="home"]'))) showDrawerAgain();
    if (moreMenu && !moreMenu.hidden && !moreMenu.contains(e.target) && !(e.target.closest && e.target.closest('[data-sh-section="more"]'))) closeMore();
    syncSoon();
  }
  var start = guard(function () {
    patchWords();
    buildRail();
    buildTabbar();
    buildSubnav();
    wrapSwitchPanel();
    wrapSwitchSettings();
    wrapSettingsSearch();
    buildSettings();
    // also Brain > Skills (the list and the open skill), where the engine's own bundled manual shows its name
    ['settingsPanePlugins', 'settingsPaneExtensions', 'settingsPaneProviders', 'panelSkills', 'mainSkills'].forEach(watchPane);
    watchShell();
    D.addEventListener('click', onGlobalClick, true);
    D.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMore(); });
    window.addEventListener('resize', function () {
      closeMore(); syncSoon();
      if (subnav && (!isDesktop() || !collapsed())) subnav.style.width = '';   // a frozen pill row never outlives a resize
    });
    sync();
    later(sync);
  });
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
