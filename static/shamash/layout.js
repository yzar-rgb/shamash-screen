// Shamash layout v2 (Dec 2, 2026, redesign part 1, option B): see shamash/README.md
// The Claude-style shell, built at runtime on top of the screen's own parts. Nothing is
// re-implemented or deleted: the original strip and phone icon row stay in the page (hidden),
// every new button calls the same upstream functions (switchPanel, switchSettingsSection, ...).
//   Left bar:  flame + Shamash, New chat, Search, Customize, Chats, Projects, Sites, Scheduled,
//              Files, then Recents (the chat list); account button bottom-left (Settings, looks,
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
    update: '<path d="M21 12a9 9 0 1 1-2.6-6.4"/><path d="M21 4v5h-5"/>'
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
  var chatsMode = false, searchMode = false, projectsMode = false, sitesOpen = false;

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
    // "Mac connected" tag, top right
    var tb = q('.app-titlebar');
    if (tb && !q('.sh-mac-tag', tb)) {
      macTag = el('button', 'sh-mac-tag', '<span class="sh-mac-dot"></span><span class="sh-mac-text">Mac</span>');
      macTag.type = 'button';
      macTag.hidden = true;
      macTag.addEventListener('click', guard(function (e) { e.preventDefault(); openSettingsPage('mac'); }));
      var spacer = q('.app-titlebar-spacer', tb);
      if (spacer && spacer.nextSibling) tb.insertBefore(macTag, spacer.nextSibling); else tb.appendChild(macTag);
    }
  }

  // ---------------------------------------------------------------- actions
  function leaveModes() { chatsMode = false; searchMode = false; projectsMode = false; }
  function goHome() {
    closeMenu(); closeSites(); leaveModes();
    closeDrawer();
    if (curPanel() !== 'chat') go('chat');
    var nb = byId('btnNewChat');
    if (nb) { try { nb.click(); } catch (_) {} }
    try { D.dispatchEvent(new CustomEvent('shamash:home')); } catch (_) {}
    later(sync);
  }
  function goChats(search) {
    closeMenu(); closeSites();
    leaveModes();
    chatsMode = !search; searchMode = !!search;
    if (isDesktop()) expandIfFolded();
    if (curPanel() !== 'chat') go('chat', { fromRailClick: true });
    else if (!isDesktop() && !drawerOpen()) { try { toggleMobileSidebar(); } catch (_) {} }
    sync();
    var s = byId('sessionSearch');
    if (s) setTimeout(function () { try { s.focus({ preventScroll: true }); if (search) s.select(); } catch (_) {} }, 80);
    later(sync);
  }
  function goProjects() {
    closeMenu(); closeSites();
    leaveModes(); projectsMode = true;
    if (isDesktop()) expandIfFolded();
    if (curPanel() !== 'chat') go('chat', { fromRailClick: true });
    else if (!isDesktop() && !drawerOpen()) { try { toggleMobileSidebar(); } catch (_) {} }
    sync();
    setTimeout(guard(function () {
      var row = projectRow();
      if (row) { row.scrollIntoView({ block: 'nearest' }); row.classList.add('sh-flash'); setTimeout(function () { row.classList.remove('sh-flash'); }, 1600); }
    }), 120);
    later(sync);
  }
  function projectRow() {
    var p = byId('panelChat');
    if (!p) return null;
    var cands = qa('[class*="project"]', p).filter(function (e) { return e.offsetParent !== null && e.children.length > 0; });
    return cands[0] || null;
  }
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
    m.style.left = m.style.top = m.style.bottom = m.style.width = '';
    var r = anchor ? anchor.getBoundingClientRect() : { left: 12, right: 260, top: 200, bottom: 240, width: 248 };
    if (kind === 'account') {
      m.style.left = Math.round(Math.max(8, r.left)) + 'px';
      m.style.width = Math.round(Math.max(248, Math.min(300, r.width))) + 'px';
      m.style.bottom = Math.round(window.innerHeight - r.top + 6) + 'px';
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
  function buildAccountMenu(m) {
    var active = (profiles && profiles.active) || 'default';
    var head = el('div', 'sh-menu-head');
    head.textContent = profileLabel(active);
    m.appendChild(head);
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
    var list = (profiles && profiles.profiles) || [];
    if (list.length > 1) {
      var ps = el('div', 'sh-menu-sub', '<div class="sh-menu-sublabel">Switch profile</div>');
      list.forEach(function (p) {
        var on = p.name === active;
        ps.appendChild(menuItem('user', profileLabel(p.name), '', function () {
          if (!on && typeof switchToProfile === 'function') { try { switchToProfile(p.name); } catch (_) {} }
        }, { check: on }));
      });
      m.appendChild(ps);
    }
    m.appendChild(menuItem('users', list.length > 1 ? 'Manage profiles' : 'Profiles', '', function () { openPanel('profiles'); }));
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
    fetchJson('api/shamash/status').then(function (d) { status = d || null; renderStatus(); }).catch(function () { status = null; renderStatus(); });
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

  // ---------------------------------------------------------------- Sites page
  var sitesView = null;
  function openSites() {
    closeMenu(); leaveModes();
    if (curPanel() !== 'chat') go('chat');
    closeDrawer();
    var main = q('main.main') || q('.main');
    if (!main) return;
    if (!sitesView) {
      sitesView = el('section', 'sh-sites');
      sitesView.setAttribute('aria-label', 'Sites');
      main.appendChild(sitesView);
    }
    sitesView.innerHTML = '<div class="sh-sites-inner"><div class="sh-sites-head"><h2>Sites</h2>' +
      '<button type="button" class="sh-sites-close" aria-label="Close">' + svg('close', 18) + '</button></div>' +
      '<p class="sh-sites-sub">Every site Shamash built for you, with its private link.</p><div class="sh-sites-list"><div class="sh-sites-empty">Loading…</div></div></div>';
    q('.sh-sites-close', sitesView).addEventListener('click', guard(function (e) { e.preventDefault(); closeSites(); }));
    sitesView.hidden = false;
    sitesOpen = true;
    D.body.classList.add('sh-sites-open');
    sync();
    fetchJson('api/shamash/sites').then(renderSites).catch(function () { renderSites({ sites: [], error: true }); });
  }
  function closeSites() {
    if (!sitesOpen) return;
    sitesOpen = false;
    if (sitesView) sitesView.hidden = true;
    D.body.classList.remove('sh-sites-open');
    sync();
  }
  function renderSites(d) {
    if (!sitesView) return;
    var box = q('.sh-sites-list', sitesView);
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
    if (sitesOpen) return 'sites';
    var p = curPanel();
    if (p === 'chat') {
      if (searchMode) return 'search';
      if (projectsMode) return 'projects';
      if (chatsMode) return 'chats';
      return emptyChat() ? 'new' : '';
    }
    leaveModes();
    return PANEL_NAV[p] || '';
  }
  var syncTimer = 0;
  function sync() {
    var a = activeNav();
    qa('[data-sh-nav]').forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-sh-nav') === a); });
    D.body.classList.toggle('sh-chat-search', curPanel() === 'chat' && (searchMode || chatsMode || projectsMode));
    D.body.classList.toggle('sh-chat-list', curPanel() === 'chat');
    D.body.classList.toggle('sh-folded', isDesktop() && collapsed());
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
    D.addEventListener('keydown', function (e) { if (e.key === 'Escape') { closeMenu(); if (sitesOpen) closeSites(); } });
    var lastW = window.innerWidth;
    window.addEventListener('resize', function () { if (window.innerWidth !== lastW) { lastW = window.innerWidth; closeMenu(); } syncSoon(); });
    refreshProfiles();
    refreshStatus();
    setInterval(guard(refreshStatus), 60000);
    setTimeout(guard(chatTaskListOnce), 3000);
    sync();
    later(sync);
    // Settings menu is sometimes rebuilt late: try again a few times
    [500, 1500, 4000].forEach(function (ms) { setTimeout(guard(buildSettings), ms); });
  });
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
