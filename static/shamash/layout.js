// Shamash layout v2 (Dec 2, 2026, redesign part 1, option B): see shamash/README.md
// The Claude-style shell, built at runtime on top of the screen's own parts. Nothing is
// re-implemented or deleted: the original strip and phone icon row stay in the page (hidden),
// every new button calls the same upstream functions (switchPanel, switchSettingsSection, ...).
//   Left bar:  flame + Shamash, New chat, Search, Customize, Chats, Projects, Sites, Scheduled,
//              Bots (part 2), Files, then Recents (the chat list); account button bottom-left (Settings, looks,
//              profiles, more tools). Phone: the same bar as a drawer from the menu button.
//   Settings:  General, Voice, Usage, Sign-in & privacy, Mac, then one closed Advanced fold.
//   Retired (Joseph's yes, Dec 2 8:33 PM): Board, Task list tab, old chat-kind switches, gateway
//              status, update settings, assistant-name setting: hidden, code stays.
//              Undo for all of it: localStorage 'shamash-layout-retired-show' = '1' shows the retired
//              settings again and puts Board + Task list under More tools in the account menu.
(function () {
  'use strict';
  if (window.__shamashLayout) return;
  window.__shamashLayout = 2;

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
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  // ---------------------------------------------------------------- icons
  var ICON = {
    plus: '<path d="M12 5v14M5 12h14"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    sliders: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
    chat: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.4-4.6A8 8 0 1 1 21 12z"/>',
    projects: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M3 11h18"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3a14 14 0 0 1 0 18a14 14 0 0 1 0-18z"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    folder: '<path d="M3 6a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    bolt: '<path d="M13 3 4 14h7l-1 7 9-11h-7z"/>',
    memory: '<path d="M12 4.5a2.5 2.5 0 0 0-4.96-.46 2.5 2.5 0 0 0-1.98 3 2.5 2.5 0 0 0-1.32 4.24 3 3 0 0 0 .34 5.58A2.5 2.5 0 0 0 12 19.5z"/><path d="M12 4.5a2.5 2.5 0 0 1 4.96-.46 2.5 2.5 0 0 1 1.98 3 2.5 2.5 0 0 1 1.32 4.24 3 3 0 0 1-.34 5.58A2.5 2.5 0 0 1 12 19.5z"/>',
    plug: '<path d="M9 2v6"/><path d="M15 2v6"/><path d="M7 8h10v4a5 5 0 0 1-10 0V8z"/><path d="M12 17v5"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7"/><path d="M18 14a6.5 6.5 0 0 1 3.5 6"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-2.9-1.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.7 1.7 0 0 0 3 15H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.2-2.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.7 1.7 0 0 0 9 4.6V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 2.9 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1A1.7 1.7 0 0 0 19.4 9H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 2z"/>',
    palette: '<path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.6-.8 1.6-1.6 0-.9-.6-1.3-.6-2.1 0-.9.7-1.5 1.6-1.5H17a4 4 0 0 0 4-4C21 6.9 17 3 12 3z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7" r="1"/><circle cx="14.5" cy="7" r="1"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    doc: '<path d="M14 3H6v18h12V7z"/><path d="M14 3v4h4"/>',
    grid: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 0 1 4.9.8c0 1.7-2.4 2.2-2.4 3.7"/><path d="M12 17h.01"/>',
    lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
    laptop: '<rect x="4" y="5" width="16" height="11" rx="1.5"/><path d="M2 19h20"/>',
    chevron: '<path d="m9 6 6 6-6 6"/>',
    panel: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/>',
    ext: '<path d="M14 3h7v7"/><path d="M10 14 21 3"/><path d="M21 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5"/>',
    copy: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    update: '<path d="M21 12a9 9 0 1 1-2.6-6.4"/><path d="M21 4v5h-5"/>',
    clip: '<path d="M21.4 11.1 12.2 20.3a6 6 0 0 1-8.5-8.5l9.2-9.2a4 4 0 0 1 5.7 5.7l-9.2 9.2a2 2 0 0 1-2.8-2.8l8.5-8.5"/>',
    camera: '<rect x="3" y="6" width="18" height="15" rx="2"/><path d="m7 6 2-3h6l2 3"/><circle cx="12" cy="13" r="4"/>',
    bookmark: '<path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>',
    more: '<circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
    image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-5-5L5 21"/>',
    film: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m10 9 5 3-5 3z"/>',
    music: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
    table: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M3 15h18M9 4v16"/>',
    bot: '<rect x="4" y="8" width="16" height="12" rx="3"/><path d="M12 8V5"/><circle cx="12" cy="4" r="1"/><path d="M9 13.5v1M15 13.5v1"/><path d="M2 13v3M22 13v3"/>'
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
  var FLAME = '<img class="shamash-mark sh-bar-flame" src="static/shamash/flame.svg" width="18" height="18" alt="">';

  // ---------------------------------------------------------------- screen state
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
  function go(panel, opts) {
    if (typeof window.switchPanel !== 'function') return;
    try { var r = window.switchPanel(panel, opts || {}); if (r && r.catch) r.catch(function () {}); } catch (_) {}
  }
  function closeDrawer() {
    if (!isDesktop() && drawerOpen() && typeof closeMobileSidebar === 'function') { try { closeMobileSidebar(); } catch (_) {} }
  }
  function later(fn) { setTimeout(guard(fn), 60); setTimeout(guard(fn), 400); }

  // ---------------------------------------------------------------- the bar
  var NAV = [
    { id: 'new', label: 'New chat', icon: 'plus', act: function () { goHome(); } },
    { id: 'search', label: 'Search', icon: 'search', act: function () { goChats(true); } },
    { id: 'customize', label: 'Customize', icon: 'sliders', menu: true, act: function (b) { toggleMenu('customize', b); } },
    { id: 'chats', label: 'Chats', icon: 'chat', act: function () { goChats(false); } },
    { id: 'projects', label: 'Projects', icon: 'projects', act: function () { goProjects(); } },
    { id: 'sites', label: 'Sites', icon: 'globe', act: function () { openSites(); } },
    { id: 'scheduled', label: 'Scheduled', icon: 'clock', panel: 'tasks' },
    { id: 'bots', label: 'Bots', icon: 'bot', act: function () { openBots(); } },
    { id: 'files', label: 'Files', icon: 'folder', panel: 'workspaces' }
  ];
  var CUSTOMIZE = [
    { label: 'Skills', note: 'What Shamash knows how to do', icon: 'bolt', act: function () { openPanel('skills'); } },
    { label: 'Memory', note: 'What Shamash remembers', icon: 'memory', act: function () { openPanel('memory'); } },
    { label: 'Connections', note: 'Your Chrome, cloud browser, Mac and other tools', icon: 'plug', act: function () { openSettingsPage('connections'); } },
    { label: 'Profiles', note: 'Separate Shamashes with their own memory and keys', icon: 'users', act: function () { openPanel('profiles'); } }
  ];
  var PANEL_NAV = { tasks: 'scheduled', workspaces: 'files', skills: 'customize', memory: 'customize', profiles: 'customize' };

  var bar = null, navBox = null, recentsHead = null, account = null, menuEl = null, menuKind = '', expandBtn = null, macTag = null;
  // pageKind: which main-area page is open over the chat ('sites' | 'chats' | 'projects' | 'bots' | '')
  var pageKind = '', pageFromSearch = false;

  function navButton(item) {
    var b = el('button', 'sh-nav-item', svg(item.icon, 17) + '<span class="sh-nav-label"></span>');
    b.type = 'button';
    q('.sh-nav-label', b).textContent = item.label;
    b.setAttribute('data-sh-nav', item.id);
    if (item.menu) { b.setAttribute('aria-haspopup', 'menu'); b.setAttribute('aria-expanded', 'false'); }
    b.addEventListener('click', guard(function (e) {
      e.preventDefault(); e.stopPropagation();
      if (item.panel) return openPanel(item.panel);
      item.act(b);
    }));
    return b;
  }

  function buildBar() {
    var side = sidebarEl();
    if (!side || q('.sh-bar', side)) return;
    D.body.classList.add('sh-layout', 'sh-v2');
    bar = el('div', 'sh-bar');
    var head = el('div', 'sh-bar-head',
      '<button type="button" class="sh-bar-brand" aria-label="Shamash: new chat">' + FLAME + '<span>Shamash</span></button>' +
      '<button type="button" class="sh-bar-fold" aria-label="Close sidebar" title="Close sidebar">' + svg('panel', 17) + '</button>');
    q('.sh-bar-brand', head).addEventListener('click', guard(function (e) { e.preventDefault(); goHome(); }));
    q('.sh-bar-fold', head).addEventListener('click', guard(function (e) {
      e.preventDefault();
      if (isDesktop()) { try { toggleSidebar(true); } catch (_) {} }
      else closeDrawer();
      later(sync);
    }));
    bar.appendChild(head);
    navBox = el('nav', 'sh-nav');
    navBox.setAttribute('aria-label', 'Shamash');
    NAV.forEach(function (it) { navBox.appendChild(navButton(it)); });
    bar.appendChild(navBox);
    var first = q(':scope > .panel-view', side);
    side.insertBefore(bar, first || null);

    // Recents: the chat list keeps working as it is; a quiet label above it, like Claude's
    var chatPanel = byId('panelChat');
    var list = byId('sessionList');
    if (chatPanel && list && !q('.sh-recents-head', chatPanel)) {
      recentsHead = el('div', 'sh-recents-head', 'Recents');
      list.parentNode.insertBefore(recentsHead, list);
    }

    // account button, bottom-left
    account = el('button', 'sh-account',
      '<span class="sh-avatar" aria-hidden="true">P</span>' +
      '<span class="sh-account-text"><span class="sh-account-name">Personal</span><span class="sh-account-note">Settings, looks, profiles</span></span>' +
      '<span class="sh-account-dot" hidden></span>');
    account.type = 'button';
    account.setAttribute('aria-haspopup', 'menu');
    account.setAttribute('aria-expanded', 'false');
    account.addEventListener('click', guard(function (e) { e.preventDefault(); e.stopPropagation(); toggleMenu('account', account); }));
    side.appendChild(account);

    // desktop: a small button to open the bar again when it is folded away
    var tl = q('.app-titlebar-left');
    if (tl && !q('.sh-expand', tl)) {
      expandBtn = el('button', 'sh-expand', svg('panel', 17));
      expandBtn.type = 'button';
      expandBtn.setAttribute('aria-label', 'Open sidebar');
      expandBtn.title = 'Open sidebar';
      expandBtn.addEventListener('click', guard(function (e) { e.preventDefault(); try { toggleSidebar(false); } catch (_) {} later(sync); }));
      tl.appendChild(expandBtn);
    }
    // "Mac connected" tag: a small quiet dot + word in the top RIGHT corner (Joseph, Dec 3: it sat
    // jammed against the chat title). Desktop: pinned to the corner. Phone: just left of the + button.
    var tb = q('.app-titlebar');
    if (tb && !q('.sh-mac-tag', tb)) {
      macTag = el('button', 'sh-mac-tag', '<span class="sh-mac-dot"></span><span class="sh-mac-text">Mac</span>');
      macTag.type = 'button';
      macTag.hidden = true;
      macTag.addEventListener('click', guard(function (e) { e.preventDefault(); openSettingsPage('mac'); }));
      var nc = byId('btnTitlebarNewChat');
      if (nc && nc.parentNode === tb) tb.insertBefore(macTag, nc); else tb.appendChild(macTag);
    }
  }

  // ---------------------------------------------------------------- actions
  function leaveModes() { pageFromSearch = false; }
  function goHome() {
    closeMenu(); closeSites(); leaveModes();
    closeDrawer();
    if (curPanel() !== 'chat') go('chat');
    var nb = byId('btnNewChat');
    if (nb) { try { nb.click(); } catch (_) {} }
    try { D.dispatchEvent(new CustomEvent('shamash:home')); } catch (_) {}
    later(sync);
  }
  // Chats and Search open the Chats PAGE in the main area (Claude's Chats page); nothing in the
  // left bar changes and no chat is created.
  function goChats(search) { openChats(!!search); }
  function goProjects() { openProjects(); }
  function expandIfFolded() { if (collapsed()) { try { toggleSidebar(false); } catch (_) {} } }
  function openPanel(panel) {
    closeMenu(); closeSites(); leaveModes();
    if (isDesktop()) expandIfFolded();
    if (curPanel() !== panel) go(panel, { fromRailClick: true });
    later(sync);
  }

  // ---------------------------------------------------------------- menus (Customize, account)
  function menuItem(icon, label, note, onClick, opts) {
    opts = opts || {};
    var b = el('button', 'sh-menu-item' + (opts.cls ? ' ' + opts.cls : ''), svg(icon, 17) + '<span class="sh-menu-text"><span class="sh-menu-label"></span>' + (note ? '<span class="sh-menu-note"></span>' : '') + '</span>' + (opts.check ? '<span class="sh-menu-check">✓</span>' : ''));
    b.type = 'button';
    b.setAttribute('role', 'menuitem');
    q('.sh-menu-label', b).textContent = label;
    if (note) q('.sh-menu-note', b).textContent = note;
    if (opts.disabled) { b.disabled = true; b.setAttribute('aria-disabled', 'true'); }
    else b.addEventListener('click', guard(function (e) { e.preventDefault(); e.stopPropagation(); if (!opts.keepOpen) closeMenu(); onClick(); }));
    return b;
  }
  function ensureMenu() {
    if (!menuEl) {
      menuEl = el('div', 'sh-menu');
      menuEl.setAttribute('role', 'menu');
      menuEl.hidden = true;
      D.body.appendChild(menuEl);
    }
    return menuEl;
  }
  function toggleMenu(kind, anchor) {
    if (menuEl && !menuEl.hidden && menuKind === kind) return closeMenu();
    var m = ensureMenu();
    m.innerHTML = '';
    menuKind = kind;
    m.setAttribute('data-kind', kind);
    if (kind === 'customize') {
      m.setAttribute('aria-label', 'Customize');
      CUSTOMIZE.forEach(function (c) { m.appendChild(menuItem(c.icon, c.label, c.note, c.act)); });
    } else if (kind === 'plus') {
      m.setAttribute('aria-label', 'Add to this chat');
      buildPlusMenu(m);
    } else {
      m.setAttribute('aria-label', 'Account');
      buildAccountMenu(m);
    }
    m.hidden = false;
    placeMenu(anchor, kind);
    qa('[aria-haspopup="menu"]').forEach(function (b) { b.setAttribute('aria-expanded', 'false'); b.classList.remove('open'); });
    if (anchor) { anchor.setAttribute('aria-expanded', 'true'); anchor.classList.add('open'); }
  }
  function closeMenu() {
    if (!menuEl || menuEl.hidden) return;
    menuEl.hidden = true;
    menuKind = '';
    qa('[aria-haspopup="menu"].open').forEach(function (b) { b.setAttribute('aria-expanded', 'false'); b.classList.remove('open'); });
  }
  function placeMenu(anchor, kind) {
    var m = menuEl;
    m.style.left = m.style.top = m.style.bottom = m.style.width = m.style.maxHeight = '';
    var r = anchor ? anchor.getBoundingClientRect() : { left: 12, right: 260, top: 200, bottom: 240, width: 248 };
    if (kind === 'plus') {   // opens upward from the "+" in the message box, like Claude's
      var w = m.offsetWidth || 260;
      m.style.left = Math.round(Math.max(8, Math.min(r.left, window.innerWidth - w - 8))) + 'px';
      m.style.bottom = Math.round(window.innerHeight - r.top + 8) + 'px';
      return;
    }
    if (kind === 'account') {
      m.style.left = Math.round(Math.max(8, r.left)) + 'px';
      m.style.width = Math.round(Math.max(248, Math.min(300, r.width))) + 'px';
      m.style.bottom = Math.round(window.innerHeight - r.top + 6) + 'px';
      m.style.maxHeight = Math.round(Math.max(200, r.top - 14)) + 'px';
      return;
    }
    if (!isDesktop()) {
      m.style.left = Math.round(Math.max(8, r.left)) + 'px';
      m.style.top = Math.round(r.bottom + 4) + 'px';
      return;
    }
    m.style.left = Math.round(r.right + 8) + 'px';
    var h = m.offsetHeight || 220;
    m.style.top = Math.round(Math.max(8, Math.min(r.top - 6, window.innerHeight - h - 8))) + 'px';
  }

  // --- account menu: profile, settings, looks, profiles, more tools, update line
  var profiles = null, status = null;
  function profileLabel(name) {
    if (!name || name === 'default') return 'Personal';
    return String(name).replace(/[-_]+/g, ' ').replace(/\b\w/g, function (c) { return c.toUpperCase(); });
  }
  function lookTiles() {
    var wrap = el('div', 'sh-look-row');
    var LOOKS = (window.ShamashLooks && window.ShamashLooks.list) || [];
    var cur = (D.documentElement.dataset.skin || '').toLowerCase();
    LOOKS.forEach(function (l) {
      var b = el('button', 'sh-look-tile' + (l.value === cur ? ' active' : ''),
        '<span class="sh-look-swatch" style="background:' + esc(l.colors[0]) + ';border-color:' + esc(l.colors[2]) + '"><span style="background:' + esc(l.colors[1]) + '"></span></span><span class="sh-look-name"></span>');
      b.type = 'button';
      q('.sh-look-name', b).textContent = l.name;
      b.title = l.name;
      b.addEventListener('click', guard(function (e) {
        e.preventDefault(); e.stopPropagation();
        if (window.ShamashLooks && window.ShamashLooks.pick) window.ShamashLooks.pick(l.value);
        qa('.sh-look-tile', wrap).forEach(function (t) { t.classList.remove('active'); });
        b.classList.add('active');
      }));
      wrap.appendChild(b);
    });
    return wrap;
  }
  // Profiles, Claude-style (part 2): always at the top of the account menu. The current profile has a
  // check (Personal = the engine's "default"), then every other profile, then Manage profiles.
  // Switching goes through the screen's own switchToProfile.
  function profileSection(m, active) {
    var ps = el('div', 'sh-menu-profiles', '<div class="sh-menu-sublabel">Profile</div>');
    var list = ((profiles && profiles.profiles) || []).filter(function (p) { return p && p.name && p.visible !== false; });
    if (!list.some(function (p) { return p.name === active; })) list.unshift({ name: active });
    list.sort(function (a, b) {
      if (a.name === 'default') return -1;
      if (b.name === 'default') return 1;
      return profileLabel(a.name).localeCompare(profileLabel(b.name));
    });
    list.forEach(function (p) {
      var on = p.name === active;
      var b = menuItem('user', profileLabel(p.name), '', function () { pickProfile(p.name); }, { check: on, cls: 'sh-profile-item' + (on ? ' current' : '') });
      b.setAttribute('role', 'menuitemradio');
      b.setAttribute('aria-checked', on ? 'true' : 'false');
      b.setAttribute('data-profile', p.name);
      ps.appendChild(b);
    });
    ps.appendChild(menuItem('users', 'Manage profiles', '', function () { openPanel('profiles'); }));
    m.appendChild(ps);
  }
  function pickProfile(name) {
    var cur = (profiles && profiles.active) || 'default';
    if (name === cur || typeof switchToProfile !== 'function') return;
    closePage();
    var done = function () { refreshProfiles(); later(sync); if (botsTimer) refreshBots(false); };
    try {
      var r = switchToProfile(name);
      if (r && r.then) r.then(done, done); else done();
    } catch (_) { done(); }
  }
  function buildAccountMenu(m) {
    var active = (profiles && profiles.active) || 'default';
    profileSection(m, active);
    if (status && status.update && status.update.ready) {
      var up = menuItem('update', 'Update ready', status.update.summary || 'A tested new version is ready', function () {
        startChat('Put the prepared Shamash update live, with the 1-minute undo.');
      }, { cls: 'sh-menu-update' });
      m.appendChild(up);
    }
    m.appendChild(menuItem('gear', 'Settings', '', function () { openSettingsPage('general'); }));
    var lt = el('div', 'sh-menu-sub', '<div class="sh-menu-sublabel">Look</div>');
    lt.appendChild(lookTiles());
    m.appendChild(lt);
    var tools = el('div', 'sh-menu-sub', '<div class="sh-menu-sublabel">More tools</div>');
    tools.appendChild(menuItem('chart', 'Insights', '', function () { openPanel('insights'); }));
    tools.appendChild(menuItem('doc', 'Logs', '', function () { openPanel('logs'); }));
    var dash = byId('dashboardRailBtn') || q('[data-dashboard-link]');
    var dashOn = !!(dash && dash.style.display !== 'none' && (dash.getAttribute('data-dashboard-url') || dash.classList.contains('dashboard-link-visible')));
    tools.appendChild(menuItem('grid', 'Dashboard', dashOn ? '' : 'Not running right now', function () { try { dash.click(); } catch (_) {} }, { disabled: !dashOn }));
    railActionSources().forEach(function (src) {
      var label = src.getAttribute('data-tooltip') || src.getAttribute('aria-label') || src.title || 'Tool';
      tools.appendChild(menuItem('ext', label, '', function () { try { src.click(); } catch (_) {} }));
    });
    m.appendChild(tools);
    if (D.documentElement.classList.contains('sh-show-retired')) {
      tools.appendChild(menuItem('grid', 'Board (retired)', '', function () { openPanel('kanban'); }));
      tools.appendChild(menuItem('doc', 'Task list (retired)', '', function () { openPanel('todos'); }));
    }
    m.appendChild(menuItem('sliders', 'Advanced settings', 'Providers, plugins, system and more', function () { openSettingsAdvanced(); }));
    m.appendChild(menuItem('help', 'Help & about', '', function () { openSettingsPage('help'); }));
  }
  function openSettingsAdvanced() {
    openSettingsPage(shActive || store('settings-page') || 'general');
    setAdvOpen(true, true);
    setTimeout(guard(function () { if (advToggle) advToggle.scrollIntoView({ block: 'start', behavior: 'smooth' }); }), 120);
  }
  function railActionSources() {
    // Buttons other add-ons put on the strip (no panel of their own): listed under More tools.
    return qa('.rail > .nav-tab:not([data-panel]):not([data-dashboard-link])').filter(function (b) {
      if (b.hidden || b.classList.contains('nav-tab-hidden')) return false;
      if (b.style && (b.style.display === 'none' || b.style.visibility === 'hidden')) return false;
      return true;
    });
  }
  function startChat(text) {
    goHome();
    setTimeout(function () {
      var box = byId('msg');
      if (box) { box.value = text; try { box.dispatchEvent(new Event('input', { bubbles: true })); box.focus(); } catch (_) {} }
    }, 250);
  }

  // ---------------------------------------------------------------- data from the Shamash route
  function fetchJson(path) {
    return fetch(path, { credentials: 'same-origin', headers: { Accept: 'application/json' } }).then(function (r) {
      if (!r.ok) throw new Error('http ' + r.status);
      return r.json();
    });
  }
  function refreshProfiles() {
    fetchJson('api/profiles').then(function (d) {
      profiles = d || null;
      renderAccount();
    }).catch(function () {});
  }
  function refreshStatus() {
    fetchJson('api/shamash/status').then(function (d) {
      var hadHome = !!homeDir();
      status = d || null; renderStatus();
      if (!hadHome && homeDir()) { clearTimeout(cardsTimer); cardsTimer = setTimeout(guard(scanReplies), 50); }   // ~/ paths can be read now
    }).catch(function () { status = null; renderStatus(); });
  }
  function renderAccount() {
    if (!account) return;
    var name = profileLabel((profiles && profiles.active) || 'default');
    q('.sh-account-name', account).textContent = name;
    q('.sh-avatar', account).textContent = name.charAt(0).toUpperCase();
    var dot = q('.sh-account-dot', account);
    if (dot) dot.hidden = !(status && status.update && status.update.ready);
  }
  function renderStatus() {
    renderAccount();
    if (macTag) {
      var mac = status && status.mac;
      if (!mac || mac.state === 'self' || mac.state === 'unknown') { macTag.hidden = true; }
      else {
        macTag.hidden = false;
        var up = mac.state === 'connected';
        macTag.classList.toggle('up', up);
        q('.sh-mac-text', macTag).textContent = up ? 'Mac connected' : 'Mac offline';
        macTag.title = up ? 'Shamash can work on your Mac' : 'Your Mac is asleep or offline. Chats still work.';
      }
    }
    renderMacPage();
    renderConnections();
  }

  // ---------------------------------------------------------------- main-area pages (Sites, Chats, Projects)
  // One page at a time, laid over the chat inside the main area (the chat underneath stays as it
  // was). The left bar never changes for these pages.
  var sitesView = null;   // the page element (named for its first user, the Sites page)
  function openPage(kind, label) {
    closeMenu();
    if (curPanel() !== 'chat') go('chat');
    closeDrawer();
    var main = q('main.main') || q('.main');
    if (!main) return null;
    if (!sitesView) {
      sitesView = el('section', 'sh-sites sh-page');
      main.appendChild(sitesView);
    }
    var fresh = pageKind !== kind;
    sitesView.setAttribute('aria-label', label);
    sitesView.setAttribute('data-page', kind);
    sitesView.hidden = false;
    if (fresh) { sitesView.classList.remove('sh-page-in'); void sitesView.offsetWidth; sitesView.classList.add('sh-page-in'); sitesView.scrollTop = 0; }
    pageKind = kind;
    D.body.classList.add('sh-sites-open');
    var tt = byId('appTitlebarTitle');
    if (tt) tt.textContent = label;
    return sitesView;
  }
  function closePage() {
    if (!pageKind) return;
    var was = pageKind;
    pageKind = ''; pageFromSearch = false;
    if (sitesView) { sitesView.hidden = true; sitesView.innerHTML = ''; }
    D.body.classList.remove('sh-sites-open');
    try { if (typeof syncAppTitlebar === 'function') syncAppTitlebar(); } catch (_) {}
    if (was === 'chats' || was === 'projects') steadyRecents(true);
    sync();
  }
  function closeSites() { closePage(); }

  function openSites() {
    leaveModes();
    var v = openPage('sites', 'Sites');
    if (!v) return;
    v.innerHTML = '<div class="sh-sites-inner"><div class="sh-sites-head"><h2>Sites</h2>' +
      '<button type="button" class="sh-sites-close" aria-label="Close">' + svg('close', 18) + '</button></div>' +
      '<p class="sh-sites-sub">Every site Shamash built for you, with its private link.</p><div class="sh-sites-list"><div class="sh-sites-empty">Loading…</div></div></div>';
    q('.sh-sites-close', v).addEventListener('click', guard(function (e) { e.preventDefault(); closeSites(); }));
    sync();
    fetchJson('api/shamash/sites').then(renderSites).catch(function () { renderSites({ sites: [], error: true }); });
  }

  // --- Chats page (Claude's): title, search box, every chat with when it was last used
  var chatsQuery = '', chatsContent = [], chatsSearchTimer = 0, chatsSearchSeq = 0;
  function openChats(fromSearch) {
    if (pageKind !== 'chats') { chatsQuery = ''; chatsContent = []; }
    var v = openPage('chats', 'Chats');
    if (!v) return;
    pageFromSearch = !!fromSearch;
    if (!q('.sh-chats-rows', v)) {
      v.innerHTML = '<div class="sh-sites-inner sh-chats-inner"><div class="sh-sites-head"><h2>Chats</h2>' +
        '<button type="button" class="sh-page-btn sh-chats-new">' + svg('plus', 16) + '<span>New chat</span></button></div>' +
        '<label class="sh-search">' + svg('search', 17) + '<input type="search" class="sh-search-input" placeholder="Search your chats" aria-label="Search your chats" autocomplete="off" spellcheck="false" enterkeyhint="search"></label>' +
        '<div class="sh-chats-filter" hidden></div><div class="sh-chats-meta"></div><div class="sh-chats-rows" role="list"></div><div class="sh-chats-more"></div></div>';
      q('.sh-chats-new', v).addEventListener('click', guard(function (e) { e.preventDefault(); closePage(); goHome(); }));
      var inp = q('.sh-search-input', v);
      inp.value = chatsQuery;
      inp.addEventListener('input', guard(function () {
        chatsQuery = inp.value; chatsContent = [];
        renderChatRows();
        clearTimeout(chatsSearchTimer);
        chatsSearchTimer = setTimeout(guard(contentSearch), 320);
      }));
      inp.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') { var first = q('.sh-chat-row', v); if (first) { e.preventDefault(); first.click(); } }
      });
    }
    renderChatRows();
    sync();
    var box = q('.sh-search-input', v);
    if (box && (fromSearch || isDesktop())) setTimeout(function () { try { box.focus({ preventScroll: true }); if (fromSearch) box.select(); } catch (_) {} }, 60);
  }
  function contentSearch() {
    var qy = chatsQuery.trim();
    if (pageKind !== 'chats' || qy.length < 2) return;
    var seq = ++chatsSearchSeq;
    fetchJson('api/sessions/search?q=' + encodeURIComponent(qy) + '&content=1&depth=5').then(function (d) {
      if (seq !== chatsSearchSeq || pageKind !== 'chats') return;
      chatsContent = ((d && d.sessions) || []).filter(function (s) { return s && s.session_id && s.match_type === 'content'; });
      renderChatRows();
    }).catch(function () {});
  }
  function chatRowsData() {
    var rows = [];
    try {
      var part = _partitionSidebarSessionRows(Array.isArray(_allSessions) ? _allSessions : [], '');
      rows = (part && part.sessionsRaw) || [];
    } catch (_) {
      try { rows = (_allSessions || []).filter(function (s) { return s && !s.archived && Number(s.message_count || 0) > 0; }); } catch (__) { rows = []; }
    }
    var seen = {};
    rows = rows.filter(function (s) { if (!s || !s.session_id || seen[s.session_id]) return false; seen[s.session_id] = 1; return true; });
    rows.sort(function (a, b) { return whenOf(b) - whenOf(a); });
    return rows;
  }
  function whenOf(s) { return Number(s.last_message_at || s.updated_at || s.created_at || 0) || 0; }
  function ago(sec) {
    if (!sec) return '';
    var d = Math.max(0, Date.now() / 1000 - sec);
    if (d < 60) return 'just now';
    var m = Math.round(d / 60); if (m < 60) return m + (m === 1 ? ' minute ago' : ' minutes ago');
    var h = Math.round(d / 3600); if (h < 24) return h + (h === 1 ? ' hour ago' : ' hours ago');
    var dy = Math.round(d / 86400); if (dy < 7) return dy === 1 ? 'yesterday' : dy + ' days ago';
    try { return new Date(sec * 1000).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: dy > 300 ? 'numeric' : undefined }); } catch (_) { return ''; }
  }
  function titleOf(s) { return String(s.display_title || s.title || 'Untitled chat'); }
  var chatsRenderTimer = 0;
  function renderChatRowsSoon() { clearTimeout(chatsRenderTimer); chatsRenderTimer = setTimeout(guard(function () { if (pageKind === 'chats') renderChatRows(); else if (pageKind === 'projects') renderProjects(); }), 90); }
  function renderChatRows() {
    var v = sitesView;
    if (!v || pageKind !== 'chats') return;
    var box = q('.sh-chats-rows', v), meta = q('.sh-chats-meta', v), more = q('.sh-chats-more', v), filt = q('.sh-chats-filter', v);
    if (!box) return;
    var all = chatRowsData();
    var qy = chatsQuery.trim().toLowerCase();
    var rows = qy ? all.filter(function (s) { return titleOf(s).toLowerCase().indexOf(qy) !== -1; }) : all;
    var shown = {}; rows.forEach(function (s) { shown[s.session_id] = 1; });
    var extra = qy ? chatsContent.filter(function (s) { return !shown[s.session_id]; }) : [];
    // filter line: a project picked on the Projects page, or the other-chats list
    var proj = null;
    try { if (_activeProject && _activeProject !== NO_PROJECT_FILTER) proj = (_allProjects || []).filter(function (p) { return p.project_id === _activeProject; })[0] || null; } catch (_) {}
    var cli = false;
    try { cli = _sessionSourceFilter === 'cli'; } catch (_) {}
    var h2 = q('h2', v);
    if (h2) h2.textContent = proj ? proj.name : (cli ? 'Other chats' : 'Chats');
    if (filt) {
      if (proj || cli) {
        filt.hidden = false;
        filt.innerHTML = '<button type="button" class="sh-chip-back">‹ All chats</button>';
        q('.sh-chip-back', filt).addEventListener('click', guard(function (e) {
          e.preventDefault();
          if (proj) { try { _setActiveProjectFilter(null); } catch (_) {} }
          if (cli) { try { _setSessionSourceFilter('webui'); } catch (_) {} }
          renderChatRowsSoon();
        }));
      } else { filt.hidden = true; filt.innerHTML = ''; }
    }
    if (meta) meta.textContent = qy ? (rows.length + extra.length ? (rows.length + extra.length) + ' found' : 'Nothing found') :
      (all.length ? (all.length === 1 ? '1 chat' : all.length + ' chats') : '');
    var frag = D.createDocumentFragment();
    function row(s, note) {
      var b = el('button', 'sh-chat-row', '<span class="sh-chat-title"></span><span class="sh-chat-when"></span>');
      b.type = 'button';
      b.setAttribute('role', 'listitem');
      q('.sh-chat-title', b).textContent = titleOf(s);
      q('.sh-chat-when', b).textContent = note || (whenOf(s) ? 'Last message ' + ago(whenOf(s)) : '');
      b.addEventListener('click', guard(function (e) {
        e.preventDefault();
        var full = null;
        try { full = (_allSessions || []).filter(function (x) { return x.session_id === s.session_id; })[0]; } catch (_) {}
        closePage();
        try {
          if (typeof _openSidebarSession === 'function') { var r = _openSidebarSession(full || s); if (r && r.catch) r.catch(function () {}); }
          else if (typeof loadSession === 'function') loadSession(s.session_id);
        } catch (_) {}
        later(sync);
      }));
      frag.appendChild(b);
    }
    rows.forEach(function (s) { row(s); });
    extra.forEach(function (s) { row(s, 'Found in the messages'); });
    box.innerHTML = '';
    if (!rows.length && !extra.length && !qy) box.innerHTML = '<div class="sh-sites-empty">' + (proj ? 'No chats in this project yet.' : 'No chats yet.') + '</div>';
    box.appendChild(frag);
    // the other chats (one-shot jobs, the terminal): one quiet line at the bottom, never in the left bar
    if (more) {
      var n = 0;
      try { n = (typeof _serverCliSessionCount === 'number' && _serverCliSessionCount !== null) ? _serverCliSessionCount : 0; } catch (_) {}
      more.innerHTML = '';
      if (!cli && !proj && !qy && n > 0) {
        var lk = el('button', 'sh-chats-other', '');
        lk.type = 'button';
        lk.textContent = n + (n === 1 ? ' other chat' : ' other chats') + ' from jobs and the terminal ›';
        lk.addEventListener('click', guard(function (e) { e.preventDefault(); try { _setSessionSourceFilter('cli'); } catch (_) {} renderChatRowsSoon(); }));
        more.appendChild(lk);
      }
    }
  }

  // --- Projects page: every project as a card; a card opens its chats; ⋯ = rename, colour, delete
  function openProjects() {
    leaveModes();
    var v = openPage('projects', 'Projects');
    if (!v) return;
    v.innerHTML = '<div class="sh-sites-inner"><div class="sh-sites-head"><h2>Projects</h2>' +
      '<button type="button" class="sh-page-btn sh-proj-new">' + svg('plus', 16) + '<span>New project</span></button></div>' +
      '<p class="sh-sites-sub">Keep related chats together.</p><div class="sh-proj-grid"></div></div>';
    q('.sh-proj-new', v).addEventListener('click', guard(function (e) { e.preventDefault(); newProject(); }));
    renderProjects();
    sync();
  }
  function renderProjects() {
    var v = sitesView;
    if (!v || pageKind !== 'projects') return;
    var grid = q('.sh-proj-grid', v);
    if (!grid) return;
    var list = [];
    try { list = Array.isArray(_allProjects) ? _allProjects.slice() : []; } catch (_) {}
    var counts = {};
    try { (_allSessions || []).forEach(function (s) { if (s && s.project_id && Number(s.message_count || 0) > 0) counts[s.project_id] = (counts[s.project_id] || 0) + 1; }); } catch (_) {}
    grid.innerHTML = '';
    if (!list.length) { grid.innerHTML = '<div class="sh-sites-empty">No projects yet. Make one, then move chats into it from a chat\u2019s ⋯ menu.</div>'; return; }
    list.forEach(function (p) {
      var card = el('div', 'sh-proj',
        '<button type="button" class="sh-proj-open"><span class="sh-proj-dot"></span><span class="sh-proj-text"><span class="sh-proj-name"></span><span class="sh-proj-meta"></span></span></button>' +
        '<button type="button" class="sh-proj-more" aria-label="Project options" title="Rename, colour, delete">' + svg('more', 18) + '</button>');
      q('.sh-proj-name', card).textContent = p.name || 'Project';
      var n = counts[p.project_id] || 0;
      q('.sh-proj-meta', card).textContent = n === 1 ? '1 chat' : n + ' chats';
      if (p.color) q('.sh-proj-dot', card).style.background = p.color;
      q('.sh-proj-open', card).addEventListener('click', guard(function (e) {
        e.preventDefault();
        try { _setActiveProjectFilter(p.project_id); } catch (_) {}
        chatsQuery = '';
        openChats(false);
      }));
      var mb = q('.sh-proj-more', card);
      mb.addEventListener('click', guard(function (e) {
        e.preventDefault(); e.stopPropagation();
        var r = mb.getBoundingClientRect();
        if (typeof _showProjectContextMenu === 'function') _showProjectContextMenu({ clientX: Math.max(8, r.right - 150), clientY: r.bottom + 4, preventDefault: function () {} }, p, q('.sh-proj-name', card));
      }));
      grid.appendChild(card);
    });
  }
  function newProject() {
    if (typeof showPromptDialog !== 'function' || typeof api !== 'function') return;
    var tr = function (k, f) { try { var s = t(k); return s && s !== k ? s : f; } catch (_) { return f; } };
    Promise.resolve(showPromptDialog({ message: tr('project_name_prompt', 'Name the new project'), confirmLabel: tr('create', 'Create'), placeholder: 'Project name' })).then(function (name) {
      if (!name || !String(name).trim()) return null;
      var colors = (typeof PROJECT_COLORS !== 'undefined' && PROJECT_COLORS) || ['#7cb9ff'];
      var n = 0; try { n = _allProjects.length; } catch (_) {}
      return api('/api/projects/create', { method: 'POST', body: JSON.stringify({ name: String(name).trim(), color: colors[n % colors.length] }) }).then(function () {
        try { if (typeof showToast === 'function') showToast('Project created'); } catch (_) {}
        try { return renderSessionList({ deferWhileInteracting: false }); } catch (_) { return null; }
      });
    }).then(function () { renderProjects(); }).catch(function (e) {
      try { if (typeof showToast === 'function') showToast('Could not make the project: ' + ((e && e.message) || e)); } catch (_) {}
    });
  }
  function renderSites(d) {
    if (!sitesView || pageKind !== 'sites') return;
    var box = q('.sh-sites-list', sitesView);
    if (!box) return;
    var sites = (d && d.sites) || [];
    if (!sites.length) {
      box.innerHTML = '<div class="sh-sites-empty">' + (d && d.error ? 'Could not load the list right now.' : 'No sites yet. Ask Shamash to build one, and it shows up here.') + '</div>';
      return;
    }
    box.innerHTML = '';
    sites.forEach(function (s) {
      var card = el('div', 'sh-site',
        '<div class="sh-site-icon">' + svg('globe', 18) + '</div>' +
        '<div class="sh-site-body"><div class="sh-site-name"></div><div class="sh-site-meta"></div></div>' +
        '<div class="sh-site-actions"><button type="button" class="sh-site-copy" title="Copy private link">' + svg('copy', 16) + '</button>' +
        '<a class="sh-site-open" target="_blank" rel="noopener">Open ' + svg('ext', 14) + '</a></div>');
      q('.sh-site-name', card).textContent = s.title || s.name;
      q('.sh-site-meta', card).textContent = [s.host, s.updated ? 'updated ' + s.updated : ''].filter(Boolean).join(' · ');
      var a = q('.sh-site-open', card);
      if (s.url) a.href = s.url; else { a.removeAttribute('href'); a.classList.add('off'); }
      q('.sh-site-copy', card).addEventListener('click', guard(function (e) {
        e.preventDefault();
        if (!s.url) return;
        try { navigator.clipboard.writeText(s.url); if (typeof showToast === 'function') showToast('Private link copied'); } catch (_) {}
      }));
      box.appendChild(card);
    });
  }

  // ---------------------------------------------------------------- Bots page (redesign part 2)
  // A bot = one profile + its routines; a routine = an engine scheduled job named "[bot:<name>] ...".
  // Data: api/shamash/bots (read-only). On/Off = the screen's own job routes (pause / resume).
  // Bots never start themselves: they arrive paused and run only after Joseph switches them on.
  // Failure rule, page side: a routine that paused itself (3 failed runs, marker from its own script) or
  // that the engine saw fail 3 runs in a row is paused here too, once, with that reason.
  var botsData = null, botsTimer = 0, botsBusy = {}, botsAutoPaused = {};
  function botsSeen(v) {
    if (v === undefined) { var n = Number(store('bots-seen') || 0); return isFinite(n) ? n : 0; }
    store('bots-seen', String(v));
  }
  function botTitleFromName(n) { var s = String(n || '').replace(/[-_]+/g, ' ').trim(); return s ? s.charAt(0).toUpperCase() + s.slice(1) : 'Bot'; }
  function isoAgo(iso) {
    if (!iso) return '';
    var t = Date.parse(iso);
    return isFinite(t) ? ago(t / 1000) : '';
  }
  function postJob(path, body) {
    if (typeof api === 'function') return api(path, { method: 'POST', body: JSON.stringify(body) });
    return fetch(path.replace(/^\//, ''), { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); });
  }
  function openBots() {
    leaveModes();
    var v = openPage('bots', 'Bots');
    if (!v) return;
    v.innerHTML = '<div class="sh-sites-inner sh-bots-inner"><div class="sh-sites-head"><h2>Bots</h2>' +
      '<button type="button" class="sh-sites-close" aria-label="Close">' + svg('close', 18) + '</button></div>' +
      '<p class="sh-sites-sub">Small helpers that each do one job on a schedule and tell you only when something matters.</p>' +
      '<div class="sh-bots-list"><div class="sh-sites-empty">Loading…</div></div></div>';
    q('.sh-sites-close', v).addEventListener('click', guard(function (e) { e.preventDefault(); closePage(); }));
    markBotsDot(false);
    if (botsData) renderBots();
    sync();
    refreshBots(true);
  }
  function refreshBots(fromPage) {
    return fetchJson('api/shamash/bots').then(function (d) {
      botsData = d || { bots: [] };
      applyBotRules();
      announceBotMessages(fromPage);
      if (pageKind === 'bots') renderBots();
    }).catch(function () {
      if (pageKind === 'bots' && !botsData) {
        var box = q('.sh-bots-list', sitesView);
        if (box) box.innerHTML = '<div class="sh-sites-empty">Could not load the bots right now.</div>';
      }
    });
  }
  function eachRoutine(fn) {
    ((botsData && botsData.bots) || []).forEach(function (b) { (b.routines || []).forEach(function (r) { fn(b, r); }); });
  }
  function applyBotRules() {
    eachRoutine(function (b, r) {
      if (!b.active_profile || !r.on || !r.id || botsAutoPaused[r.id]) return;
      // 3 failures in a row SINCE Joseph last switched it on (the engine keeps its count across a resume)
      var since = Date.parse(r.bot_resumed_at || '') || 0, last = Date.parse(r.last_run_at || '') || 0;
      var failing = Number(r.failure_streak || 0) >= 3 && (!since || last > since);
      if (!(r.self_paused || failing)) return;
      botsAutoPaused[r.id] = 1;
      postJob('/api/crons/pause', { job_id: r.id, reason: 'Paused after 3 failed runs' }).then(function () {
        r.on = false; r.paused_reason = 'Paused after 3 failed runs';
        if (!r.self_paused) {
          try { if (typeof showToast === 'function') showToast(b.title + ' paused after 3 failed runs', 8000); } catch (_) {}
        }
        if (pageKind === 'bots') renderBots();
      }).catch(function () { delete botsAutoPaused[r.id]; });
    });
  }
  // A bot's lines show up as a pop-up the next time the screen checks (about once a minute), and on the page.
  function announceBotMessages(fromPage) {
    var seen = botsSeen(), newest = seen, fresh = [];
    eachRoutine(function (b, r) {
      (r.messages || []).forEach(function (msg) {
        if (msg.at > newest) newest = msg.at;
        if (seen && msg.at > seen) fresh.push({ at: msg.at, text: msg.text, bot: b.title });
      });
    });
    if (!seen) { botsSeen(newest || Math.floor(Date.now() / 1000)); return; }   // first visit: no old pop-ups
    if (newest > seen) botsSeen(newest);
    if (!fresh.length) return;
    fresh.sort(function (a, b) { return a.at - b.at; });
    if (pageKind !== 'bots' && !fromPage) markBotsDot(true);
    if (D.hidden && typeof window.sendBrowserNotification === 'function') {
      try { window.sendBrowserNotification('Shamash', fresh.slice(-3).map(function (f) { return f.text.split('\n')[0]; }).join('\n')); } catch (_) {}
    }
    fresh.slice(-3).forEach(function (f, i) {
      setTimeout(function () {
        try { if (typeof showToast === 'function') showToast(f.text.split('\n').filter(Boolean).slice(0, 4).join('  ·  '), 9000); } catch (_) {}
      }, i * 600);
    });
  }
  function markBotsDot(on) {
    var b = q('[data-sh-nav="bots"]');
    if (!b) return;
    var d = q('.sh-nav-dot', b);
    if (on && !d) { d = el('span', 'sh-nav-dot'); d.setAttribute('aria-label', 'New'); b.appendChild(d); }
    if (!on && d) d.remove();
  }
  function renderBots() {
    if (!sitesView || pageKind !== 'bots') return;
    var box = q('.sh-bots-list', sitesView);
    if (!box) return;
    var bots = (botsData && botsData.bots) || [];
    if (!bots.length) {
      box.innerHTML = '<div class="sh-sites-empty">' + (botsData && botsData.error ? 'Could not load the bots right now.' : 'No bots yet. Joseph picks each bot; none runs until switched on.') + '</div>';
      return;
    }
    box.innerHTML = '';
    bots.forEach(function (b) {
      var card = el('section', 'sh-bot',
        '<div class="sh-bot-head"><div class="sh-site-icon">' + svg('bot', 18) + '</div>' +
        '<div class="sh-bot-headtext"><div class="sh-bot-title"></div><div class="sh-bot-profile"></div></div></div>' +
        '<p class="sh-bot-what"></p><div class="sh-bot-routines"></div>');
      q('.sh-bot-title', card).textContent = b.title || botTitleFromName(b.name);
      q('.sh-bot-profile', card).textContent = profileLabel(b.profile) + ' profile';
      var what = q('.sh-bot-what', card);
      if (b.what) what.textContent = b.what; else what.remove();
      var rbox = q('.sh-bot-routines', card);
      (b.routines || []).forEach(function (r) { rbox.appendChild(routineRow(b, r)); });
      box.appendChild(card);
    });
  }
  function routineRow(b, r) {
    var row = el('div', 'sh-routine' + (r.on ? ' on' : '') + (r.self_paused ? ' alert' : ''),
      '<div class="sh-routine-top"><div class="sh-routine-name"></div>' +
      '<button type="button" class="sh-switch" role="switch"><span class="sh-switch-knob"></span></button></div>' +
      '<div class="sh-routine-what"></div><ul class="sh-routine-facts"></ul><div class="sh-routine-alert" hidden></div><div class="sh-routine-msgs"></div>');
    q('.sh-routine-name', row).textContent = r.label || 'Routine';
    var wh = q('.sh-routine-what', row);
    if (r.what) wh.textContent = r.what; else wh.remove();
    var facts = q('.sh-routine-facts', row);
    function fact(txt, cls) { var li = el('li', cls || ''); li.textContent = txt; facts.appendChild(li); }
    fact(r.on ? r.schedule : r.schedule + ' (switched off)');
    var last = r.last_run_at ? 'Last run ' + isoAgo(r.last_run_at) + ': ' + (r.result || '') : (r.result || 'Has not run yet');
    fact(last, /Did not work|Paused itself/.test(r.result || '') ? 'bad' : '');
    if (r.down_now && r.down_now.length) fact('Down right now: ' + r.down_now.join(', '), 'bad');
    if (r.shabbos) fact('Rests on Shabbos and Yom Tov');
    if (r.daily_cap) fact('At most ' + r.daily_cap + ' messages a day' + (r.sent_today ? ' (' + r.sent_today + ' sent today)' : ''));
    var al = q('.sh-routine-alert', row);
    if (r.self_paused) {
      al.hidden = false;
      al.textContent = 'Paused itself after 3 failed runs' + (r.self_paused_reason && r.self_paused_reason.indexOf(':') !== -1 ? ' (' + r.self_paused_reason.split(':').slice(1).join(':').trim() + ')' : '') + '. Switch it on to try again.';
    } else if (!r.on && r.paused_reason && /failed/i.test(r.paused_reason)) {
      al.hidden = false;
      row.classList.add('alert');
      al.textContent = r.paused_reason + '. Switch it on to try again.';
    }
    var msgs = q('.sh-routine-msgs', row);
    var list = (r.messages || []).slice(0, 3);
    if (list.length) {
      var h = el('div', 'sh-routine-msgs-head'); h.textContent = 'Latest messages'; msgs.appendChild(h);
      list.forEach(function (m) {
        var li = el('div', 'sh-routine-msg', '<span class="sh-routine-msg-text"></span><span class="sh-routine-msg-when"></span>');
        q('.sh-routine-msg-text', li).textContent = m.text;
        q('.sh-routine-msg-when', li).textContent = ago(m.at);
        msgs.appendChild(li);
      });
    } else msgs.remove();
    var sw = q('.sh-switch', row);
    sw.setAttribute('aria-checked', r.on ? 'true' : 'false');
    sw.setAttribute('aria-label', (r.label || 'Routine') + ': ' + (r.on ? 'on' : 'off'));
    sw.title = r.on ? 'On: runs on its schedule. Tap to switch off.' : 'Off: never runs. Tap to switch on.';
    if (!b.active_profile) {
      sw.disabled = true;
      sw.title = 'Switch to the ' + profileLabel(b.profile) + ' profile to change this';
    }
    if (botsBusy[r.id]) sw.disabled = true;
    sw.addEventListener('click', guard(function (e) {
      e.preventDefault();
      if (sw.disabled || !r.id) return;
      var turnOn = !r.on;
      botsBusy[r.id] = 1; sw.disabled = true; sw.classList.add('busy');
      var p;
      if (turnOn) {
        // a routine that paused itself reads this stamp and clears its pause marker on its next run
        // every switch-on is stamped: the failure rule then counts only failures after this tap
        r.bot_resumed_at = new Date().toISOString();
        p = postJob('/api/crons/update', { job_id: r.id, bot_resumed_at: r.bot_resumed_at })
          .then(function () { return postJob('/api/crons/resume', { job_id: r.id }); });
        delete botsAutoPaused[r.id];
      } else {
        p = postJob('/api/crons/pause', { job_id: r.id, reason: 'Switched off on the Bots page' });
      }
      p.then(function () {
        try { if (typeof showToast === 'function') showToast((b.title || 'Bot') + (turnOn ? ' is on' : ' is off'), 3000); } catch (_) {}
      }, function (err) {
        try { if (typeof showToast === 'function') showToast('Could not switch ' + (b.title || 'the bot') + (turnOn ? ' on' : ' off') + ' right now', 5000); } catch (_) {}
      }).then(function () { delete botsBusy[r.id]; return refreshBots(true); });
    }));
    return row;
  }
  // Generic "job finished" pop-ups for bot routines would arrive every few minutes with a technical name:
  // hide those (the bot's own lines still pop up, from announceBotMessages), and name bots plainly in the
  // Scheduled list.
  function wrapBotToasts() {
    var BOTRE = /\[bot:[a-z0-9_-]+\]/i;
    if (typeof window.showToast === 'function' && !window.showToast.__shWrapped2) {
      var orig = window.showToast;
      var w = function (msg) {
        // only the generic "job finished" notice for a bot routine; errors (e.g. a failed pause) still show
        if (typeof msg === 'string' && BOTRE.test(msg) && !/(could not|couldn|fail|error)/i.test(msg)) return;
        return orig.apply(this, arguments);
      };
      w.__shWrapped2 = true;
      window.showToast = w;
    }
    if (typeof window._cronSendHiddenCompletionNotification === 'function' && !window._cronSendHiddenCompletionNotification.__shWrapped2) {
      var origN = window._cronSendHiddenCompletionNotification;
      var wn = function (name) {
        if (typeof name === 'string' && BOTRE.test(name)) return Promise.resolve(true);
        return origN.apply(this, arguments);
      };
      wn.__shWrapped2 = true;
      window._cronSendHiddenCompletionNotification = wn;
    }
  }

  function watchBotNames() {
    // "[bot:sites-watch] watch sites" in the Scheduled list reads "Sites watch bot: watch sites"
    ['panelTasks', 'mainTasks'].forEach(function (id) {
      var pane = byId(id);
      if (!pane || pane.__shBotNames || !window.MutationObserver) return;
      pane.__shBotNames = true;
      var RE = /\[bot:([a-z0-9_-]+)\]\s*/gi;
      var pending = false, mo;
      var run = guard(function () {
        pending = false;
        var w = D.createTreeWalker(pane, NodeFilter.SHOW_TEXT, null), n, list = [];
        while ((n = w.nextNode())) if (n.nodeValue.indexOf('[bot:') !== -1) list.push(n);
        list.forEach(function (t) {
          var p = t.parentElement;
          if (!p || SKIP[p.tagName] || p.isContentEditable) return;
          t.nodeValue = t.nodeValue.replace(RE, function (_, nm) { return botTitleFromName(nm) + ' bot: '; });
        });
        if (mo) mo.takeRecords();
      });
      run();
      mo = new MutationObserver(function () { if (pending) return; pending = true; (window.requestAnimationFrame || setTimeout)(run); });
      mo.observe(pane, { childList: true, subtree: true, characterData: true });
    });
  }

  // ---------------------------------------------------------------- Settings: our pages
  // Each control is moved (not copied) into its page: it keeps its id, its value and its
  // upstream save code. Anything not listed stays where it was, inside the Advanced fold.
  var PAGES = [
    { id: 'general', label: 'General', icon: 'gear', meta: 'Look, text size, language and the basics.',
      fields: ['skinPickerGrid', 'themePickerGrid', 'fontSizePickerGrid', 'settingsLanguage', 'settingsRtl', 'settingsSendKey',
        'settingsModel', 'settingsSoundEnabled', 'settingsNotificationsEnabled', 'settingsScreenReaderMode'] },
    { id: 'voice', label: 'Voice', icon: 'mic', meta: 'Read replies aloud, hands-free and dictation.',
      fields: ['settingsTtsEnabled', 'settingsTtsAutoRead', 'settingsVoiceModeEnabled', 'settingsTtsEngine', 'settingsTtsVoice',
        'settingsTtsRate', 'settingsTtsPitch', 'settingsDictationAppend', 'settingsRawAudio'] },
    { id: 'usage', label: 'Usage', icon: 'chart', meta: 'What the screen shows about plan use and reply size.',
      fields: ['settingsShowQuotaChip', 'settingsQuotaChipWindow', 'settingsShowTokenUsage', 'settingsSyncInsights'] },
    { id: 'signin', label: 'Sign-in & privacy', icon: 'lock', meta: 'Password, passkeys and what replies may show.',
      fields: ['settingsPassword', 'settingsAuthDisabledWarning', 'btnDisableAuth', 'btnSignOut', 'passkeysSettingsBlock', 'settingsApiRedact', 'btnShutdownServer'] },
    { id: 'mac', label: 'Mac', icon: 'laptop', meta: 'Shamash working on your Mac.', fields: [] },
    { id: 'connections', label: 'Connections', icon: 'plug', meta: 'Tools Shamash can use: your Mac, your Chrome, the cloud browser and more.',
      fields: ['mcpServerList', 'mcpToolList'] }
  ];
  var ADV_PAGES = [   // inside the Advanced fold, in this order
    { up: 'appearance', label: 'Chat display' },
    { up: 'preferences', label: 'More options' },
    { up: 'conversation', label: 'This conversation' },
    { up: 'providers', label: 'Providers' },
    { up: 'plugins', label: 'Plugins' },
    { up: 'extensions', label: 'Extensions' },
    { up: 'system', label: 'System details' },
    { up: 'help', label: 'Help & about' }
  ];
  var RETIRED_FIELDS = ['settingsShowCronSessions', 'settingsShowClaudeCodeSessions', 'settingsShowWebhookSessions', 'settingsShowKanbanSessions',
    'settingsShowPreviousMessagingSessions', 'gatewayStatusCard', 'settingsCheckUpdates', 'settingsUpdateChannel', 'settingsIgnoreAgentUpdates',
    'settingsWhatsNewSummary', 'settingsBotName', 'settingsWorkspaceTodosTab'];
  var ALL_SH = PAGES.concat(ADV_PAGES.filter(function (p) { return p.id; }));
  function pageById(id) { for (var i = 0; i < ALL_SH.length; i++) if (ALL_SH[i].id === id) return ALL_SH[i]; return null; }
  function fieldOf(id) {
    var c = byId(id);
    if (!c) return null;
    if (c.classList && c.classList.contains('settings-field')) return c;
    var f = c.closest('.settings-field');
    if (f) return f;
    return LOOSE[id] ? c : null;   // sign-in buttons and the no-sign-in warning sit outside any field
  }
  var LOOSE = { settingsAuthDisabledWarning: 1, btnDisableAuth: 1, btnSignOut: 1 };
  var shPane = {}, shItem = {}, advFold = null, advToggle = null, shActive = null, building = false;

  function settingsMain() { var p = byId('settingsPaneAppearance'); return p ? p.parentNode : null; }
  function makePane(pg) {
    var pane = el('div', 'settings-pane sh-pane', '<div class="settings-section-head"><div><div class="settings-section-title"></div><div class="settings-section-meta"></div></div></div>');
    pane.id = 'shSettingsPane-' + pg.id;
    q('.settings-section-title', pane).textContent = pg.label;
    q('.settings-section-meta', pane).textContent = pg.meta || '';
    (pg.fields || []).forEach(function (fid) {
      var f = fieldOf(fid);
      if (f && !pane.contains(f)) pane.appendChild(f);
    });
    return pane;
  }
  function settingsMenuItem(id, label, icon) {
    var b = el('button', 'side-menu-item sh-menu-entry', svg(icon, 16) + '<span></span>');
    b.type = 'button';
    b.setAttribute('data-sh-settings', id);
    q('span', b).textContent = label;
    b.addEventListener('click', guard(function (e) { e.preventDefault(); openSettingsPage(id, true); }));
    return b;
  }
  function relabelUpstream(item, label) {
    if (!item) return;
    var span = q('span[data-i18n]', item) || q('span', item);
    if (span) { span.removeAttribute('data-i18n'); span.textContent = label; }
    else item.textContent = label;
  }
  function buildSettings() {
    var menu = q('#settingsMenu .settings-menu-items');
    var main = settingsMain();
    if (!menu || !main || menu.getAttribute('data-sh') === '2') return;
    var up = function (s) { return q('.side-menu-item[data-settings-section="' + s + '"]', menu); };
    if (!up('appearance') || !up('system')) return; // not the menu we know: leave it as it is
    building = true;
    menu.setAttribute('data-sh', '2');
    // retired settings: hidden, code stays
    RETIRED_FIELDS.forEach(function (fid) { var f = fieldOf(fid); if (f) f.classList.add('sh-retired'); });
    // our pages + their menu entries
    PAGES.concat(ADV_PAGES.filter(function (p) { return p.id; })).forEach(function (pg) {
      var pane = makePane(pg);
      main.appendChild(pane);
      shPane[pg.id] = pane;
      shItem[pg.id] = settingsMenuItem(pg.id, pg.label, pg.icon);
    });
    // the Look field first in General, with a plainer label
    var lookField = fieldOf('skinPickerGrid');
    if (lookField) { var lab = q('label', lookField); if (lab) { lab.removeAttribute('data-i18n'); lab.textContent = 'Look'; } }
    var themeField = fieldOf('themePickerGrid');
    if (themeField) { var tl = q('label', themeField); if (tl) { tl.removeAttribute('data-i18n'); tl.textContent = 'Light or dark (used by Auto and the other skins)'; } }
    PAGES.forEach(function (pg) { menu.appendChild(shItem[pg.id]); });
    advToggle = el('button', 'side-menu-item sh-adv-toggle', svg('chevron', 14) + '<span>Advanced</span><span class="sh-adv-hint">Chat display, providers, plugins, system</span>');
    advToggle.type = 'button';
    advToggle.setAttribute('aria-controls', 'shSettingsAdvanced');
    advToggle.addEventListener('click', guard(function (e) { e.preventDefault(); setAdvOpen(advFold.hidden, true); }));
    advFold = el('div', 'sh-adv-fold');
    advFold.id = 'shSettingsAdvanced';
    advFold.setAttribute('role', 'group');
    advFold.setAttribute('aria-label', 'Advanced');
    ADV_PAGES.forEach(function (pg) {
      if (pg.id) { advFold.appendChild(shItem[pg.id]); return; }
      var it = up(pg.up);
      if (it) { relabelUpstream(it, pg.label); advFold.appendChild(it); }
    });
    // anything we don't know about goes into the fold too (nothing is lost)
    qa(':scope > .side-menu-item[data-settings-section]', menu).forEach(function (it) { advFold.appendChild(it); });
    menu.appendChild(advToggle);
    menu.appendChild(advFold);
    // upstream pane titles follow the new menu words
    ADV_PAGES.forEach(function (pg) {
      if (!pg.up) return;
      var pane = byId('settingsPane' + pg.up.charAt(0).toUpperCase() + pg.up.slice(1));
      var t = pane && q('.settings-section-title', pane);
      if (t) { t.removeAttribute('data-i18n'); t.textContent = pg.label; }
    });
    setAdvOpen(store('adv-open') === '1');
    renderMacPage();
    renderConnections();
    plainSettingsWords();
    addPasswordSave();
    building = false;
    // Settings may already be open (e.g. reopened on a remembered section): show our General
    if (curPanel() === 'settings' && !shActive) openSettingsPage(store('settings-page') || 'general');
  }
  function setAdvOpen(open, remember) {
    if (!advFold || !advToggle) return;
    if (remember) store('adv-open', open ? '1' : '0');
    advFold.hidden = !open;
    advToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    advToggle.classList.toggle('open', open);
  }
  function markMenu(which) {
    qa('#settingsMenu .side-menu-item').forEach(function (it) {
      var mine = it.getAttribute('data-sh-settings');
      if (mine) it.classList.toggle('active', mine === which);
      else if (which) it.classList.remove('active');
    });
  }
  var opening = false;
  function openSettingsPage(id, fromMenu) {
    closeMenu(); closeSites();
    var upIds = ['appearance', 'preferences', 'conversation', 'providers', 'plugins', 'extensions', 'system', 'help'];
    if (upIds.indexOf(id) !== -1) {
      if (curPanel() !== 'settings') go('settings', { fromRailClick: true });
      setAdvOpen(true);
      try { switchSettingsSection(id, { fromSidebarItem: true }); } catch (_) {}
      return;
    }
    if (!shPane[id]) { if (curPanel() !== 'settings') go('settings', { fromRailClick: true }); return; }
    opening = true;
    if (curPanel() !== 'settings') go('settings', { fromRailClick: true });
    opening = false;
    showPane(id);
    if (fromMenu) { try { _closeMobileSidebarAfterPanelSelection(); } catch (_) {} }
  }
  function showPane(id) {
    var main = settingsMain();
    if (!main || !shPane[id]) return;
    qa(':scope > .settings-pane', main).forEach(function (p) { p.classList.toggle('active', p === shPane[id]); });
    shActive = id;
    store('settings-page', id);
    markMenu(id);
    if (ADV_PAGES.some(function (p) { return p.id === id; })) setAdvOpen(true);
    var ms = byId('mainSettings'); if (ms) ms.scrollTop = 0;
    if (id === 'connections') { refreshStatus(); if (typeof loadMcpServers === 'function') { try { loadMcpServers(); } catch (_) {} } }
    if (id === 'mac') refreshStatus();
  }
  function wrapSwitchSettings() {
    var orig = window.switchSettingsSection;
    if (typeof orig !== 'function' || orig.__shWrapped2) return;
    var wrapped = function (name, opts) {
      var r = orig.apply(this, arguments);
      try {
        if (curPanel() !== 'settings') return r;
        var reentry = !opts;
        if (reentry && shActive && shPane[shActive]) { showPane(shActive); return r; }
        // a real choice of an upstream page: our pages step aside
        shActive = null;
        Object.keys(shPane).forEach(function (k) { shPane[k].classList.remove('active'); });
        qa('#settingsMenu [data-sh-settings]').forEach(function (it) { it.classList.remove('active'); });
        if (opts && opts.fromSidebarItem) { var ms = byId('mainSettings'); if (ms) ms.scrollTop = 0; store('settings-page', ''); }
        setAdvOpen(true);
      } catch (_) {}
      return r;
    };
    wrapped.__shWrapped2 = true;
    window.switchSettingsSection = wrapped;
  }
  // Settings search: our pages are indexed too, and opened as ours
  function wrapSettingsSearch() {
    var origCollect = window._collectSettingsIndex;
    if (typeof origCollect === 'function' && !origCollect.__shWrapped2) {
      var collect = function () {
        var index = origCollect.apply(this, arguments);
        try {
          if (Array.isArray(index)) {
            for (var k = index.length - 1; k >= 0; k--) {
              var en0 = index[k], e0 = en0 && en0.el;
              if (e0 && !en0.shamashPage && e0.closest && e0.closest('.sh-pane')) index.splice(k, 1);
            }
            Object.keys(shPane).forEach(function (pid) {
              var pg = pageById(pid);
              qa('.settings-field', shPane[pid]).forEach(function (field) {
                if (field.classList.contains('sh-retired')) return;
                var labelEl = q('label', field);
                var title = labelEl ? labelEl.textContent.trim() : '';
                if (!title) return;
                index.push({ label: title, titleText: title, valueText: '', descriptionText: '',
                  searchBlob: (pg.label + ' ' + title + ' ' + field.textContent).replace(/\s+/g, ' ').trim(),
                  sectionKey: pg.label, el: field, shamashPage: pid });
              });
            });
            index.forEach(function (entry, i) { entry._settingsSearchIndex = i; });
          }
        } catch (_) {}
        return index;
      };
      collect.__shWrapped2 = true;
      window._collectSettingsIndex = collect;
    }
    var origNav = window._navigateToSettingsField;
    if (typeof origNav === 'function' && !origNav.__shWrapped2) {
      var nav = function (entry) {
        if (entry && entry.shamashPage) {
          openSettingsPage(entry.shamashPage);
          var f = entry.el;
          if (f && f.isConnected) setTimeout(function () {
            f.scrollIntoView({ block: 'center', behavior: 'smooth' });
            f.classList.add('sh-flash'); setTimeout(function () { f.classList.remove('sh-flash'); }, 1600);
          }, 80);
          return;
        }
        return origNav.apply(this, arguments);
      };
      nav.__shWrapped2 = true;
      window._navigateToSettingsField = nav;
    }
  }
  function wrapSwitchPanel() {
    var orig = window.switchPanel;
    if (typeof orig !== 'function' || orig.__shWrapped2) return;
    var wrapped = function (name) {
      if (name !== 'chat') closeSites();
      var r = orig.apply(this, arguments);
      try {
        if (name === 'settings' && !opening && menuReady()) {
          var pg = shActive || store('settings-page') || 'general';
          if (shPane[pg]) showPane(pg);
        }
      } catch (_) {}
      guard(sync)();
      syncSoon();
      if (r && typeof r.then === 'function') r.then(syncSoon, syncSoon);
      return r;
    };
    wrapped.__shWrapped2 = true;
    window.switchPanel = wrapped;
  }
  function menuReady() { var m = q('#settingsMenu .settings-menu-items'); return !!(m && m.getAttribute('data-sh') === '2'); }

  // --- the Mac page
  function renderMacPage() {
    var pane = shPane.mac;
    if (!pane) return;
    var box = q('.sh-mac-box', pane);
    if (!box) { box = el('div', 'settings-field sh-mac-box'); pane.appendChild(box); }
    var mac = status && status.mac;
    var html;
    if (!mac) html = '<label>Mac link</label><div class="sh-mac-line">Checking…</div>';
    else if (mac.state === 'self') html = '<label>Mac link</label><div class="sh-mac-line"><span class="sh-mac-dot up"></span>This is the Shamash on your Mac. It works on this Mac directly.</div>';
    else if (mac.state === 'connected') html = '<label>Mac link</label><div class="sh-mac-line"><span class="sh-mac-dot up"></span>Connected. Shamash can open apps, files and your Chrome on your Mac.</div>' +
      '<div class="sh-mac-help">Your Mac must stay awake for Mac jobs. Chrome asks "Allow remote debugging?" on the Mac the first time each session; only you click Allow.</div>';
    else html = '<label>Mac link</label><div class="sh-mac-line"><span class="sh-mac-dot"></span>Not connected right now. Your Mac is asleep, offline or restarting.</div>' +
      '<div class="sh-mac-help">Chats still work. Wake the Mac (open the lid or press a key) and it reconnects by itself within a minute.</div>';
    box.innerHTML = html;
  }

  // --- Connections: plain list first, the technical list folded underneath
  function renderConnections() {
    var pane = shPane.connections;
    if (!pane) return;
    var box = q('.sh-conn-box', pane);
    if (!box) {
      box = el('div', 'settings-field sh-conn-box');
      var head = q('.settings-section-head', pane);
      pane.insertBefore(box, head ? head.nextSibling : pane.firstChild);
      var tech = el('details', 'sh-conn-tech', '<summary>Technical list (for setup)</summary>');
      qa(':scope > .settings-field:not(.sh-conn-box)', pane).forEach(function (f) { tech.appendChild(f); });
      pane.appendChild(tech);
    }
    var mac = status && status.mac;
    var macLine = !mac ? 'Checking…' : mac.state === 'self' ? 'This is the Shamash on your Mac' :
      mac.state === 'connected' ? 'Connected' : 'Not connected (Mac asleep or offline)';
    var on = !!(mac && (mac.state === 'self' || mac.state === 'connected'));
    var rows = [
      ['Your Mac', macLine, on],
      ['Your own Chrome', on ? 'Works through your Mac (Chrome asks you to Allow once per session)' : 'Needs your Mac awake', on],
      ['Cloud browser', 'Website chores while your Mac sleeps (server Shamash)', null]
    ];
    box.innerHTML = '<label>Connected tools</label>';
    rows.forEach(function (r) {
      var line = el('div', 'sh-mac-line', '<span class="sh-mac-dot"></span><span class="sh-conn-name"></span><span class="sh-conn-note"></span>');
      if (r[2]) q('.sh-mac-dot', line).classList.add('up');
      if (r[2] === null) q('.sh-mac-dot', line).classList.add('na');
      q('.sh-conn-name', line).textContent = r[0];
      q('.sh-conn-note', line).textContent = ' · ' + r[1];
      box.appendChild(line);
    });
  }
  // --- vendor names out of everyday settings; option values stay the same
  function plainSettingsWords() {
    var eng = byId('settingsTtsEngine');
    if (eng) {
      var names = { browser: "This device's voice", edge: 'Online voice (free)', elevenlabs: 'Premium online voice (needs a key)', openai: 'Second online voice (needs a key)' };
      qa('option', eng).forEach(function (o) { if (names[o.value]) o.textContent = names[o.value]; });
      var f = fieldOf('settingsTtsEngine');
      var lab = f && q('label', f); if (lab) { lab.removeAttribute('data-i18n'); lab.textContent = 'Where the voice comes from'; }
      var d = f && q('[data-i18n="settings_desc_tts_engine"]', f); if (d) { d.removeAttribute('data-i18n'); d.textContent = "This device's voice works offline; online voices sound more natural and run on the server."; }
    }
    var qf = fieldOf('settingsShowQuotaChip');
    if (qf) {
      var ql = q('[data-i18n="settings_label_quota_chip"]', qf); if (ql) { ql.removeAttribute('data-i18n'); ql.textContent = 'Show plan usage in the message box'; }
      var qd = q('[data-i18n="settings_desc_quota_chip"]', qf); if (qd) { qd.removeAttribute('data-i18n'); qd.textContent = 'How much of your plan is left, shown under the message box on wide screens, when your plan reports it.'; }
    }
  }
  // --- Sign-in page: its own Save button for a new password
  function addPasswordSave() {
    var pane = shPane.signin, pw = byId('settingsPassword');
    if (!pane || !pw || byId('shSavePassword')) return;
    var f = fieldOf('settingsPassword');
    var b = el('button', 'sm-btn sh-save-pw');
    b.id = 'shSavePassword'; b.type = 'button'; b.textContent = 'Save password';
    b.addEventListener('click', guard(function (e) {
      e.preventDefault();
      if (!pw.value) { if (typeof showToast === 'function') showToast('Type a new password first'); return; }
      if (typeof saveSettings === 'function') saveSettings(false);
    }));
    if (f) f.appendChild(b);
  }

  // ---------------------------------------------------------------- plain words (English labels only)
  function patchWords() {
    if (typeof LOCALES === 'undefined' || !LOCALES || !LOCALES.en) return;
    var en = LOCALES.en;
    var words = {
      tab_tasks: 'Scheduled', tab_kanban: 'Board', tab_workspaces: 'Files',
      tab_profiles: 'Profiles', tab_todos: 'Task list',
      settings_tab_system: 'System details', settings_tab_help: 'Help & about',
      kanban_no_data: 'Nothing on the board yet', kanban_unavailable: 'Board unavailable',
      sessions_source_webui: 'App chats ({0})', sessions_source_cli: 'Other chats ({0})',
      agent_soul: "Shamash's identity", no_soul_yet: 'No identity written yet.',
      profiles_empty_title: 'Select a profile',
      profiles_empty_sub: 'Each profile is a separate Shamash with its own memory, skills, settings and keys. Pick one to see it, or make a new one.',
      workspaces_empty_title: 'Select a folder',
      workspaces_empty_sub: 'Pick a folder from the list to see its files and settings, or add a new one.',
      settings_help_issue_desc: 'The Shamash screen project page on GitHub.',
      settings_help_issue_link: 'Open project page'
    };
    try { if (typeof APP_TITLEBAR_KEYS !== 'undefined' && APP_TITLEBAR_KEYS && !APP_TITLEBAR_KEYS.kanban) APP_TITLEBAR_KEYS.kanban = 'tab_kanban'; } catch (_) {}
    Object.keys(words).forEach(function (k) { if (k in en && typeof en[k] === 'string') en[k] = words[k]; });
    // the step summary reads like Claude's: "Thought for 1m 45s"
    try {
      if (typeof _i18nProcessedElapsed === 'function') en.processed_elapsed = function (d) { return _i18nProcessedElapsed('Thought for', d); };
    } catch (_) {}
    try { if (typeof applyLocaleToDOM === 'function') applyLocaleToDOM(); } catch (_) {}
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
    if (/WebUI/.test(s)) s = s.replace(/(^|[^A-Za-z])WebUI\b/g, '$1Shamash');
    if (!/hermes/i.test(s)) return s;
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
      if (p.closest('.provider-card-model-tag')) return;
      t.nodeValue = cleanText(t.nodeValue);
    });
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
    var run = guard(function () { pending = false; cleanTree(pane); if (mo) mo.takeRecords(); });
    run();
    if (!window.MutationObserver) return;
    mo = new MutationObserver(function () {
      if (pending) return;
      pending = true;
      (window.requestAnimationFrame || setTimeout)(run);
    });
    mo.observe(pane, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['title', 'aria-label', 'data-tooltip', 'placeholder'] });
  }

  // ---------------------------------------------------------------- keep the bar in step
  function activeNav() {
    var p = curPanel();
    if (p === 'chat') {
      if (pageKind === 'chats') return pageFromSearch ? 'search' : 'chats';
      if (pageKind) return pageKind;
      return emptyChat() ? 'new' : '';
    }
    return PANEL_NAV[p] || '';
  }
  var syncTimer = 0;
  function sync() {
    if (pageKind && curPanel() !== 'chat') closePage();
    var a = activeNav();
    qa('[data-sh-nav]').forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-sh-nav') === a); });
    D.body.classList.toggle('sh-chat-list', curPanel() === 'chat');
    D.body.classList.toggle('sh-folded', isDesktop() && collapsed());
    steadyRecents(false);
  }

  // ---------------------------------------------------------------- Recents: one steady list
  // Recents is always the same list (the app's chats, every project), on Home and in a chat.
  // Filters picked on the Chats / Projects pages end when that page closes. A brand-new chat
  // with no message yet is not listed (like Claude: it appears after the first message).
  var lastRepaint = 0;
  function steadyRecents(force) {
    if (pageKind === 'chats' || pageKind === 'projects') return;
    try { if (typeof _sessionSourceFilter !== 'undefined' && _sessionSourceFilter !== 'webui' && typeof _setSessionSourceFilter === 'function') _setSessionSourceFilter('webui'); } catch (_) {}
    try { if (typeof _activeProject !== 'undefined' && _activeProject && typeof _setActiveProjectFilter === 'function') _setActiveProjectFilter(null); } catch (_) {}
    try {
      var list = byId('sessionList');
      if (curPanel() === 'chat' && list && !q('.session-item', list) && Array.isArray(_allSessions) && _allSessions.length &&
          typeof renderSessionListFromCache === 'function' && (force || Date.now() - lastRepaint > 3000)) {
        lastRepaint = Date.now();
        renderSessionListFromCache();
      }
    } catch (_) {}
  }
  function wrapRecents() {
    var orig = window._sessionRowsWithActiveEphemeralSession;
    if (typeof orig === 'function' && !orig.__shWrapped2) {
      var w = function (rows) {
        var out = orig.apply(this, arguments);
        try {
          // the screen adds the open, still-empty chat as a row on top: leave it out of Recents
          if (Array.isArray(out) && Array.isArray(rows) && out.length === rows.length + 1 && out[0] &&
              rows.indexOf(out[0]) === -1 && !(Number(out[0].message_count) > 0)) return out.slice(1);
        } catch (_) {}
        return out;
      };
      w.__shWrapped2 = true;
      window._sessionRowsWithActiveEphemeralSession = w;
    }
    // opening any chat (a link, a notice, a Recents row) ends a page laid over the chat
    var ls = window.loadSession;
    if (typeof ls === 'function' && !ls.__shWrapped2) {
      var w3 = function (sid) {
        var cur = null;
        try { cur = (S && S.session && S.session.session_id) || null; } catch (_) {}
        var r = ls.apply(this, arguments);
        try { if (pageKind && sid) closePage(); } catch (_) {}
        return r;
      };
      w3.__shWrapped2 = true;
      window.loadSession = w3;
    }
    // the Chats / Projects pages follow every list refresh (new titles, new chats)
    var rl = window.renderSessionListFromCache;
    if (typeof rl === 'function' && !rl.__shWrapped2) {
      var w2 = function () {
        var r = rl.apply(this, arguments);
        try { if (pageKind === 'chats' || pageKind === 'projects') renderChatRowsSoon(); } catch (_) {}
        return r;
      };
      w2.__shWrapped2 = true;
      window.renderSessionListFromCache = w2;
    }
  }

  // ---------------------------------------------------------------- switching chats: a light skeleton
  // The screen writes "Loading conversation..." over the whole chat while the next one loads. We show
  // a quiet skeleton in its place (same words kept for screen readers) and fade the new chat in.
  function watchChatLoading() {
    var mi = byId('msgInner');
    if (!mi || mi.__shSkel || !window.MutationObserver) return;
    mi.__shSkel = true;
    var fadeT = 0;
    new MutationObserver(guard(function () {
      var c = mi.firstElementChild;
      if (mi.children.length === 1 && c && !c.classList.contains('sh-skel') && /^\s*Loading conversation/i.test(c.textContent || '')) {
        c.removeAttribute('style');
        c.className = 'sh-skel';
        c.setAttribute('aria-busy', 'true');
        c.innerHTML = '<span class="sr-only">Loading conversation...</span>' +
          '<div class="sh-skel-user"></div><div class="sh-skel-line w90"></div><div class="sh-skel-line w75"></div><div class="sh-skel-line w60"></div>' +
          '<div class="sh-skel-user short"></div><div class="sh-skel-line w85"></div><div class="sh-skel-line w40"></div>';
        mi.classList.add('sh-loading');
        mi.classList.remove('sh-fade-in');
        return;
      }
      if (mi.classList.contains('sh-loading') && !(c && c.classList.contains('sh-skel'))) {
        mi.classList.remove('sh-loading');
        if (mi.children.length) {
          mi.classList.add('sh-fade-in');
          clearTimeout(fadeT);
          fadeT = setTimeout(function () { mi.classList.remove('sh-fade-in'); }, 260);
        }
      }
    })).observe(mi, { childList: true });
  }

  // ---------------------------------------------------------------- message box: one "+" (Claude's)
  // Add files or photos, saved prompts, projects, skills, connections and this chat's folder, in one
  // small menu. The old paperclip and bookmark buttons stay in the page, hidden; these items call them.
  function touchOnly() { try { return typeof _shouldOfferCameraChoice === 'function' && !!_shouldOfferCameraChoice(); } catch (_) { return false; } }
  function buildPlus() {
    var left = q('.composer-left');
    if (!left || byId('shPlusBtn')) return;
    var b = el('button', 'sh-plus', svg('plus', 18));
    b.id = 'shPlusBtn';
    b.type = 'button';
    b.title = 'Add files and more';
    b.setAttribute('aria-label', 'Add files, saved prompts, projects, skills and connections');
    b.setAttribute('aria-haspopup', 'menu');
    b.setAttribute('aria-expanded', 'false');
    b.addEventListener('click', guard(function (e) { e.preventDefault(); e.stopPropagation(); toggleMenu('plus', b); }));
    var attach = byId('btnAttach');
    left.insertBefore(b, attach && attach.parentNode === left ? attach : left.firstChild);
    D.documentElement.classList.add('sh-plus-on');
  }
  function buildPlusMenu(m) {
    var touch = touchOnly();
    m.appendChild(menuItem('clip', 'Add files or photos', '', function () { addFiles('files'); }));
    if (touch) m.appendChild(menuItem('camera', 'Take a photo', '', function () { addFiles('camera'); }));
    m.appendChild(menuItem('bookmark', 'Saved prompts', 'Use one, or save what you typed', function () {
      setTimeout(function () { try { if (typeof toggleSavedPromptsPopup === 'function') toggleSavedPromptsPopup(); } catch (_) {} }, 0);
    }));
    var sub = el('div', 'sh-menu-sub');
    sub.appendChild(menuItem('projects', 'Projects', '', function () { openProjects(); }));
    sub.appendChild(menuItem('bolt', 'Skills', '', function () { openPanel('skills'); }));
    sub.appendChild(menuItem('plug', 'Connections', '', function () { openSettingsPage('connections'); }));
    sub.appendChild(menuItem('folder', "This chat's folder", 'See and open its files', function () {
      try { if (typeof toggleWorkspacePanel === 'function') toggleWorkspacePanel(true); } catch (_) {}
    }));
    m.appendChild(sub);
  }
  function addFiles(kind) {
    if (typeof _openAttachInput === 'function' && (kind === 'camera' || touchOnly())) {
      return _openAttachInput(byId(kind === 'camera' ? 'cameraFileInput' : 'fileInput'));
    }
    var a = byId('btnAttach');
    if (a) a.click();
  }
  // ---------------------------------------------------------------- files in replies: cards (Claude's)
  // A reply that names a file by its full path (e.g. /home/me/joseph-hub/inbox/files/x.pdf or
  // ~/joseph-hub/x.png) gets a card for it under the reply: name, kind, Open and Download, plus a
  // preview (PDF pages in the screen's own viewer, pictures inline, sound and video players).
  // Only files the screen's own file route already serves get a card (the chat's folder, Shamash's
  // own folder, /tmp, or a MEDIA: line in the reply); nothing new is opened up. MEDIA: lines keep
  // working as before (the screen draws those itself).
  var FILE_EXTS = 'pdf|png|jpe?g|gif|webp|docx|xlsx|pptx|mp4|mp3|csv|html';   // not txt/md: hub pages are named in replies all the time
  var PATH_IN_TEXT = new RegExp('(^|[\\s(\\[\'"\u201c\u2018:*])((?:~|/)(?:[^\\s`\'"<>()\\[\\]|*]+/)*[^\\s`\'"<>()\\[\\]|*/]+\\.(?:' + FILE_EXTS + '))(?=$|[\\s)\\]\'"\u201d\u2019,;:!?*]|\\.(?:\\s|$))', 'gi');
  var PATH_WHOLE = new RegExp('^(?:~|/)[^\\n`<>|*]*\\.(?:' + FILE_EXTS + ')$', 'i');
  var fileOk = {};   // path -> true | false | promise
  function homeDir() { return (status && typeof status.home === 'string') ? status.home.replace(/\/+$/, '') : ''; }
  function fullPath(p) {
    if (p.charAt(0) !== '~') return p;
    var h = homeDir();
    return h && p.charAt(1) === '/' ? h + p.slice(1) : '';
  }
  function kindOf(p) {
    var x = (p.split('.').pop() || '').toLowerCase();
    if (x === 'pdf') return 'pdf';
    if (/^(png|jpe?g|gif|webp)$/.test(x)) return 'image';
    if (x === 'mp4') return 'video';
    if (x === 'mp3') return 'audio';
    if (x === 'csv' || x === 'xlsx') return 'table';
    return 'doc';
  }
  var KIND_ICON = { pdf: 'doc', image: 'image', video: 'film', audio: 'music', table: 'table', doc: 'doc' };
  var KIND_WORD = { pdf: 'PDF', png: 'Picture', jpg: 'Picture', jpeg: 'Picture', gif: 'Picture', webp: 'Picture', docx: 'Word document',
    xlsx: 'Spreadsheet', pptx: 'Slides', mp4: 'Video', mp3: 'Sound', csv: 'Table', txt: 'Text', md: 'Text', html: 'Web page' };
  function sidQuery() { try { return (S && S.session && S.session.session_id) ? '&session_id=' + encodeURIComponent(S.session.session_id) : ''; } catch (_) { return ''; } }
  function mediaUrl(p, extra) { return 'api/media?path=' + encodeURIComponent(p) + sidQuery() + (extra || ''); }
  function checkFile(p) {
    if (fileOk[p] === true || fileOk[p] === false) return Promise.resolve(fileOk[p]);
    if (fileOk[p] && fileOk[p].then) return fileOk[p];
    var ctl = window.AbortController ? new AbortController() : null;
    var pr = fetch(mediaUrl(p), { credentials: 'same-origin', signal: ctl ? ctl.signal : undefined }).then(function (r) {
      var ok = !!r.ok;
      try { if (ctl) ctl.abort(); } catch (_) {}
      fileOk[p] = ok;
      return ok;
    }).catch(function () { fileOk[p] = false; return false; });
    fileOk[p] = pr;
    return pr;
  }
  function pathsIn(body) {
    var found = [], seen = {};
    function add(raw) {
      var p = fullPath(String(raw || '').trim());
      if (!p || seen[p]) return;
      seen[p] = 1; found.push(p);
    }
    // already drawn by the screen (MEDIA: lines): skip those
    var drawn = {};
    qa('[data-path]', body).forEach(function (e) { if (!e.closest('.sh-files')) drawn[e.getAttribute('data-path')] = 1; });
    qa('img[src*="api/media?path="], a[href*="api/media?path="], video[src*="api/media"], audio[src*="api/media"], source[src*="api/media"]', body).forEach(function (e) {
      if (e.closest('.sh-files')) return;   // our own cards
      var u = e.getAttribute('src') || e.getAttribute('href') || '';
      var m = /[?&]path=([^&]+)/.exec(u);
      if (m) { try { drawn[decodeURIComponent(m[1])] = 1; } catch (_) {} }
    });
    var w = D.createTreeWalker(body, NodeFilter.SHOW_TEXT, null), n;
    while ((n = w.nextNode())) {
      var pe = n.parentElement;
      if (!pe || pe.closest('pre, a, .sh-files, .msg-artifact-image, .pdf-preview-wrap, .pdf-preview-load, .tool-worklog, script, style, textarea')) continue;
      var t = n.nodeValue || '';
      if (t.indexOf('/') === -1) continue;
      if (pe.tagName === 'CODE') {
        var whole = t.trim();
        if (PATH_WHOLE.test(whole)) { add(whole); continue; }
      }
      PATH_IN_TEXT.lastIndex = 0;
      var m;
      while ((m = PATH_IN_TEXT.exec(t))) add(m[2]);
    }
    return found.filter(function (p) { return !drawn[p]; });
  }
  // MEDIA: lines are drawn by the screen itself (PDF viewer, picture); give them the same card frame
  function adoptDrawn(body) {
    qa('.pdf-preview-load[data-path], .pdf-preview-wrap, .msg-artifact-image', body).forEach(function (e) {
      if (e.closest('.sh-file')) return;
      var p = e.getAttribute('data-path') || '';
      if (!p) {
        var a = q('a[href*="api/media?path="]', e) || q('img[src*="api/media?path="]', e);
        var u = a ? (a.getAttribute('href') || a.getAttribute('src') || '') : '';
        var m = /[?&]path=([^&]+)/.exec(u);
        try { p = m ? decodeURIComponent(m[1]) : ''; } catch (_) { p = ''; }
      }
      if (!p) return;
      var card = fileCard(p, true);
      var pv = el('div', 'sh-file-preview');
      card.appendChild(pv);
      e.parentNode.insertBefore(card, e);
      pv.appendChild(e);
      var img = q('img', pv);
      if (img) img.addEventListener('click', function () { try { window.open(mediaUrl(p, '&inline=1'), '_blank', 'noopener'); } catch (_) {} });
    });
  }
  function fileCard(p, headOnly) {
    var name = p.split('/').pop() || p;
    var ext = (name.split('.').pop() || '').toLowerCase();
    var kind = kindOf(p);
    var card = el('div', 'sh-file sh-file-' + kind,
      '<div class="sh-file-head"><span class="sh-file-icon">' + svg(KIND_ICON[kind] || 'doc', 18) + '</span>' +
      '<span class="sh-file-text"><span class="sh-file-name"></span><span class="sh-file-kind"></span></span>' +
      '<span class="sh-file-actions"></span></div>');
    card.setAttribute('data-sh-path', p);
    q('.sh-file-name', card).textContent = name;
    q('.sh-file-name', card).title = p;
    q('.sh-file-kind', card).textContent = KIND_WORD[ext] || ext.toUpperCase();
    var acts = q('.sh-file-actions', card);
    if (kind === 'pdf' || kind === 'image') {
      var op = el('a', 'sh-file-btn sh-file-open', '<span>Open</span>');
      op.href = mediaUrl(p, '&inline=1'); op.target = '_blank'; op.rel = 'noopener';
      acts.appendChild(op);
    }
    var dl = el('a', 'sh-file-btn sh-file-dl', svg('download', 15) + '<span>Download</span>');
    dl.href = mediaUrl(p, '&download=1');
    dl.setAttribute('download', name);
    acts.appendChild(dl);
    // preview: the screen's own renderers
    var html = '';
    if (headOnly) return card;
    try {
      if ((kind === 'pdf' || kind === 'image' || kind === 'video' || kind === 'audio' || ext === 'csv') && typeof _inlineMediaHtmlForRef === 'function') {
        html = _inlineMediaHtmlForRef(p, (S && S.session && S.session.session_id) || '', name);
      }
    } catch (_) { html = ''; }
    if (html) {
      var pv = el('div', 'sh-file-preview', html);
      card.appendChild(pv);
      if (kind === 'image') {
        var img = q('img', pv);
        if (img) img.addEventListener('click', function () { try { window.open(mediaUrl(p, '&inline=1'), '_blank', 'noopener'); } catch (_) {} });
      }
    }
    return card;
  }
  var cardsTimer = 0;
  function scanReplies() {
    var root = byId('msgInner');
    if (!root) return;
    qa('.msg-row[data-role="assistant"]', root).forEach(function (row) {
      if (row.id === 'liveAssistantTurn' || row.querySelector('.msg-streaming, .streaming-cursor')) return;
      var bodies = qa('.msg-body', row).filter(function (b) { return !b.closest('.tool-worklog, .tool-worklog-list'); });
      if (!bodies.length) return;
      bodies.forEach(function (b) { try { adoptDrawn(b); } catch (_) {} });
      var paths = [];
      bodies.forEach(function (b) { pathsIn(b).forEach(function (p) { if (paths.indexOf(p) === -1) paths.push(p); }); });
      var last = bodies[bodies.length - 1];
      var box = q(':scope > .sh-files', last);
      var sig = paths.join('\n');
      if (box && box.getAttribute('data-sig') === sig) return;
      if (box) box.remove();
      if (!paths.length) return;
      box = el('div', 'sh-files');
      box.setAttribute('data-sig', sig);
      last.appendChild(box);
      paths.forEach(function (p) {
        var slot = el('div', 'sh-file-slot');
        box.appendChild(slot);
        checkFile(p).then(guard(function (ok) {
          if (!ok || !slot.isConnected) { if (slot.isConnected) slot.remove(); return; }
          var card = fileCard(p);
          slot.replaceWith(card);
          try { if (typeof loadPdfInline === 'function') loadPdfInline(card); } catch (_) {}
          try { if (typeof loadCsvInline === 'function') loadCsvInline(card); } catch (_) {}
        }));
      });
    });
  }
  // Files (left bar): a folder's page lists its newest finished files first (PDF, pictures,
  // documents...), each with Open and Download, above the screen's own folder details.
  function wrapFolderDetail() {
    var orig = window._renderWorkspaceDetail;
    if (typeof orig !== 'function' || orig.__shWrapped2) return;
    var w = function (ws) {
      var r = orig.apply(this, arguments);
      try { folderFiles(ws); } catch (_) {}
      return r;
    };
    w.__shWrapped2 = true;
    window._renderWorkspaceDetail = w;
  }
  function folderFiles(ws) {
    var body = byId('workspaceDetailBody');
    var wrap = body && q('.main-view-content', body);
    if (!wrap || !ws || !ws.path) return;
    var card = el('div', 'detail-card sh-folder-files', '<div class="detail-card-title">Files</div><div class="sh-ff-list"><div class="sh-ff-note">Looking…</div></div>');
    wrap.insertBefore(card, wrap.firstChild);
    var path = ws.path;
    fetchJson('api/shamash/files?path=' + encodeURIComponent(path)).then(function (d) {
      if (!card.isConnected) return;
      var list = q('.sh-ff-list', card);
      var files = (d && d.files) || [];
      if (d && d.not_current) { list.innerHTML = '<div class="sh-ff-note">Files open from the chat\'s current folder. Pick this folder for a chat (+ menu, This chat\'s folder) to see its files here.</div>'; return; }
      if (!files.length) { list.innerHTML = '<div class="sh-ff-note">No PDFs, pictures or documents in this folder yet.</div>'; return; }
      list.innerHTML = '';
      files.forEach(function (f) {
        var kind = kindOf(f.path);
        var row = el('div', 'sh-ff-row',
          '<span class="sh-file-icon">' + svg(KIND_ICON[kind] || 'doc', 16) + '</span>' +
          '<a class="sh-ff-main" target="_blank" rel="noopener"><span class="sh-ff-name"></span><span class="sh-ff-meta"></span></a>' +
          '<a class="sh-file-btn sh-ff-dl" title="Download">' + svg('download', 15) + '<span>Download</span></a>');
        q('.sh-ff-name', row).textContent = f.name;
        q('.sh-ff-meta', row).textContent = [f.folder, ago(f.mtime)].filter(Boolean).join(' · ');
        q('.sh-ff-main', row).href = mediaUrl(f.path, '&inline=1');
        q('.sh-ff-main', row).title = f.path;
        var dl = q('.sh-ff-dl', row);
        dl.href = mediaUrl(f.path, '&download=1');
        dl.setAttribute('download', f.name);
        list.appendChild(row);
      });
    }).catch(function () { var l = q('.sh-ff-list', card); if (l && card.isConnected) l.innerHTML = '<div class="sh-ff-note">Could not read this folder right now.</div>'; });
  }

  function watchFileCards() {
    var root = byId('msgInner');
    if (!root || root.__shFiles || !window.MutationObserver) return;
    root.__shFiles = true;
    new MutationObserver(function (recs) {
      for (var i = 0; i < recs.length; i++) {
        var t = recs[i].target;
        if (t && t.closest && t.closest('.sh-files')) continue;   // our own cards changing
        clearTimeout(cardsTimer);
        cardsTimer = setTimeout(guard(scanReplies), 450);
        return;
      }
    }).observe(root, { childList: true, subtree: true });
    setTimeout(guard(scanReplies), 600);
  }

  function syncSoon() { clearTimeout(syncTimer); syncTimer = setTimeout(guard(sync), 120); }
  function watchShell() {
    if (!window.MutationObserver) return;
    var side = sidebarEl(), lay = q('.layout');
    var mo = new MutationObserver(syncSoon);
    if (side) mo.observe(side, { attributes: true, attributeFilter: ['class'] });
    if (lay) mo.observe(lay, { attributes: true, attributeFilter: ['class'] });
    var es = byId('emptyState');
    if (es) new MutationObserver(function () { guard(sync)(); syncSoon(); }).observe(es, { attributes: true, attributeFilter: ['style', 'class'] });
    // a chat picked from Recents: the Chats/Search/Projects modes end
    var list = byId('sessionList');
    if (list) list.addEventListener('click', guard(function () { leaveModes(); closeSites(); later(sync); }), true);
  }
  function onGlobalClick(e) {
    if (menuEl && !menuEl.hidden && !menuEl.contains(e.target) && !(e.target.closest && e.target.closest('[aria-haspopup="menu"]'))) closeMenu();
    syncSoon();
  }

  // Profiles list: the model and provider line names vendors; keep only the skills count there
  function watchProfiles() {
    var pane = byId('panelProfiles');
    if (!pane || !window.MutationObserver) return;
    var fix = guard(function () {
      qa('.profile-card-meta', pane).forEach(function (m) {
        var txt = m.textContent || '';
        var keep = (txt.match(/\d+\s*\/\s*\d+\s*skills?/i) || [''])[0];
        if (!keep || txt.indexOf('\u00b7') === -1) return;   // only the "model · provider · N / M skills" line
        if (txt !== keep) m.textContent = keep;
      });
    });
    fix();
    new MutationObserver(function () { (window.requestAnimationFrame || setTimeout)(fix); }).observe(pane, { childList: true, subtree: true });
  }

  // the job's progress list shows inside the chat (Claude-style), once per browser; the user can change it later
  function chatTaskListOnce() {
    if (store('chat-todos-default') === '1') return;
    var c = byId('settingsChatTodosInChat');
    if (!c) return;
    store('chat-todos-default', '1');
    if (!c.checked) { try { c.click(); } catch (_) {} }
  }

  var start = guard(function () {
    if (store('retired-show') === '1') D.documentElement.classList.add('sh-show-retired');
    patchWords();
    buildBar();
    wrapSwitchPanel();
    wrapSwitchSettings();
    wrapSettingsSearch();
    buildSettings();
    ['settingsPanePlugins', 'settingsPaneExtensions', 'settingsPaneProviders', 'panelSkills', 'mainSkills'].forEach(watchPane);
    watchShell();
    watchProfiles();
    D.addEventListener('click', onGlobalClick, true);
    D.addEventListener('keydown', function (e) { if (e.key === 'Escape') { var wasMenu = menuEl && !menuEl.hidden; closeMenu(); if (pageKind && !wasMenu) closePage(); } });
    wrapRecents();
    watchChatLoading();
    buildPlus();
    watchFileCards();
    wrapFolderDetail();
    var lastW = window.innerWidth;
    window.addEventListener('resize', function () { if (window.innerWidth !== lastW) { lastW = window.innerWidth; closeMenu(); } syncSoon(); });
    refreshProfiles();
    refreshStatus();
    setInterval(guard(refreshStatus), 60000);
    wrapBotToasts();
    setTimeout(guard(wrapBotToasts), 1500);
    watchBotNames();
    setTimeout(guard(function () { refreshBots(false); }), 2500);
    botsTimer = setInterval(guard(function () { refreshBots(pageKind === 'bots'); }), 60000);
    setTimeout(guard(chatTaskListOnce), 3000);
    sync();
    later(sync);
    // Settings menu is sometimes rebuilt late: try again a few times
    [500, 1500, 4000].forEach(function (ms) { setTimeout(guard(buildSettings), ms); });
  });
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
