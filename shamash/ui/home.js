// Shamash Home: the empty-chat screen. Greeting by time of day, an optional rest-day line,
// three short lists (Needs you / Running / Done today) and starter chips.
// Everything personal is read at runtime from the user's own workspace ("brain") through the
// screen's file API: an optional file shamash/home.json in the workspace root, for example
//   {"name": "Sam", "rest_day": {"label": "Shabbos", "weekday": 6},
//    "needs_you": {"file": "START-HERE.md", "section": "Needs you"},
//    "running":   {"file": "START-HERE.md", "section": "In progress"},
//    "done_today": {"file": "log/{YYYY-MM}.md", "prefix": "{YYYY-MM-DD}"},
//    "chips": ["What's on today?", "Morning note"]}
// No file, no workspace or an error: plain greeting, no lists, generic chips. Never an error on screen.
// Also: the message box gets an "On my Mac" toggle, and its model / workspace / reasoning / profile
// switches move into the screen's own Options panel (one tap away).
(function () {
  'use strict';

  var CONFIG_PATH = 'shamash/home.json';
  var GENERIC_CHIPS = ["What's on today?", 'Help me plan something', 'Summarize a file', 'Draft a short note'];
  var MAC_PREFIX = 'On my Mac: ';
  var MAX_LINES = 4;
  var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var LISTS = [
    { key: 'needs_you', label: 'Needs you', cls: 'needs' },
    { key: 'running', label: 'Running', cls: 'running' },
    { key: 'done_today', label: 'Done today', cls: 'done' }
  ];
  var ICON = {
    mac: '<rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M8 20h8M12 16v4"/>',
    opts: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>'
  };
  function svg(name, size) {
    return '<svg aria-hidden="true" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + ICON[name] + '</svg>';
  }
  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  // ---------------------------------------------------------------- data
  var state = { cfg: null, lists: {}, key: null, loading: false, loadedAt: 0 };

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function fillDate(s, d) {
    var y = d.getFullYear(), m = pad(d.getMonth() + 1), day = pad(d.getDate());
    return String(s).replace(/\{YYYY-MM-DD\}/g, y + '-' + m + '-' + day).replace(/\{YYYY-MM\}/g, y + '-' + m)
      .replace(/\{YYYY\}/g, String(y)).replace(/\{MM\}/g, m).replace(/\{DD\}/g, day);
  }

  function currentSessionId() {
    try { if (typeof S !== 'undefined' && S && S.session && S.session.session_id) return S.session.session_id; } catch (e) { /* not ready */ }
    return null;
  }

  function getJSON(path) {
    var url = new URL(path.replace(/^\//, ''), document.baseURI || location.href);
    return fetch(url.toString(), { credentials: 'same-origin', headers: { 'Accept': 'application/json' } })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
  }

  // Workspace access goes through a chat session (the file API needs one). Each check lists the
  // folders first, so a missing file is simply "not there" (no failed requests, no error on screen).
  function lister(sid) {
    var cache = {};
    function list(dir) {
      if (!cache[dir]) {
        cache[dir] = getJSON('api/list?session_id=' + encodeURIComponent(sid) + '&path=' + encodeURIComponent(dir))
          .then(function (d) {
            var names = {};
            ((d && d.entries) || []).forEach(function (x) { if (x && x.name) names[x.name] = x.type || 'file'; });
            return names;
          })
          .catch(function () { return null; });
      }
      return cache[dir];
    }
    function exists(path) {
      var parts = String(path).split('/').filter(Boolean), i = 0;
      function step(dir) {
        return list(dir).then(function (names) {
          if (!names) return false;
          var name = parts[i], type = names[name];
          if (!type) return false;
          if (i === parts.length - 1) return type !== 'dir';
          if (type !== 'dir') return false;
          i++;
          return step(dir === '.' ? name : dir + '/' + name);
        });
      }
      return parts.length ? step('.') : Promise.resolve(false);
    }
    function read(path) {
      return exists(path).then(function (ok) {
        if (!ok) return null;
        return getJSON('api/file?session_id=' + encodeURIComponent(sid) + '&path=' + encodeURIComponent(path))
          .then(function (d) { return d && typeof d.content === 'string' ? d.content : null; })
          .catch(function () { return null; });
      });
    }
    return { sid: sid, list: list, read: read };
  }

  // The open chat's session, else the newest screen chats in the last-used workspace
  // (chats shown from outside apps are read-only and cannot read files: skipped).
  function findSession() {
    var cur = null;
    try { if (typeof S !== 'undefined' && S && S.session && S.session.session_id && !S.session.read_only) cur = S.session.session_id; } catch (e) { /* ignore */ }
    var first = cur ? lister(cur) : null;
    return (first ? first.list('.') : Promise.resolve(null)).then(function (ok) {
      if (ok) return first;
      return Promise.all([getJSON('api/sessions').catch(function () { return null; }),
                          getJSON('api/workspaces').catch(function () { return null; })])
        .then(function (r) {
          var list = (r[0] && Array.isArray(r[0].sessions)) ? r[0].sessions : [];
          var last = r[1] && r[1].last;
          var cands = list.filter(function (s) {
            return s && s.session_id && !s.read_only && s.session_source !== 'external_agent' && (!last || s.workspace === last);
          }).map(function (s) { return s.session_id; }).slice(0, 4);
          var i = 0;
          function next() {
            if (i >= cands.length) return null;
            var L = lister(cands[i++]);
            return L.list('.').then(function (names) { return names ? L : next(); });
          }
          return next();
        });
    });
  }

  // markdown -> one plain short line
  function clean(s) {
    s = String(s || '')
      .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
      .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
      .replace(/\[([^\]]+)\]\[[^\]]*\]/g, '$1')
      .replace(/<[^>]+>/g, '')
      .replace(/(\*\*|__|~~)/g, '')
      .replace(/(^|\s)\*(\S[^*]*\S|\S)\*(?=\s|$|[.,;:!?)])/g, '$1$2')
      .replace(/`([^`]*)`/g, '$1')
      .replace(/^\s*\[[ xX]\]\s+/, '')
      .replace(/\s+/g, ' ').trim();
    if (s.length > 300) s = s.slice(0, 300).replace(/\s+\S*$/, '') + '…';
    return s;
  }

  // bullet lines under the first heading whose text contains `name` (case-insensitive; emoji are fine)
  function sectionLines(md, name) {
    var want = String(name || '').toLowerCase().trim();
    if (!want) return [];
    var lines = md.split(/\r?\n/), out = [], inSec = false, level = 0;
    for (var i = 0; i < lines.length; i++) {
      var h = /^\s{0,3}(#{1,6})\s+(.*?)\s*#*\s*$/.exec(lines[i]);
      if (h) {
        if (inSec && h[1].length <= level) break;
        if (!inSec && h[2].toLowerCase().indexOf(want) >= 0) { inSec = true; level = h[1].length; }
        continue;
      }
      if (!inSec) continue;
      var b = /^\s{0,3}(?:[-*+]|\d+[.)])\s+(.*)$/.exec(lines[i]);
      if (b) { var c = clean(b[1]); if (c) out.push(c); }
    }
    return out;
  }

  // lines starting with `prefix` (e.g. today's date); shows the text after the last " | "; newest first
  function prefixLines(md, prefix) {
    var out = [];
    md.split(/\r?\n/).forEach(function (l) {
      var t = l.replace(/^\s*[-*]\s+/, '');
      if (!prefix || t.indexOf(prefix) !== 0) return;
      var cut = t.lastIndexOf(' | ');
      var c = clean(cut >= 0 ? t.slice(cut + 3) : t.slice(prefix.length));
      if (c) out.push(c);
    });
    return out.reverse();
  }

  function loadList(L, spec, now) {
    if (!spec || typeof spec !== 'object' || typeof spec.file !== 'string' || !spec.file) return Promise.resolve(null);
    var path = fillDate(spec.file, now).replace(/^\/+/, '');
    if (/(^|\/)\.\.(\/|$)/.test(path)) return Promise.resolve(null);
    return L.read(path).then(function (md) {
      if (md == null) return null;
      if (typeof spec.section === 'string') return sectionLines(md, spec.section);
      if (typeof spec.prefix === 'string') return prefixLines(md, fillDate(spec.prefix, now));
      return null;
    });
  }

  function sanitizeConfig(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    var c = {};
    if (typeof raw.name === 'string' && raw.name.trim()) c.name = raw.name.trim().slice(0, 40);
    var rd = raw.rest_day;
    if (rd && typeof rd === 'object' && typeof rd.label === 'string' && rd.label.trim() &&
        typeof rd.weekday === 'number' && rd.weekday >= 0 && rd.weekday <= 6) {
      c.rest = { label: rd.label.trim().slice(0, 30), weekday: Math.floor(rd.weekday) };
    }
    if (Array.isArray(raw.chips)) {
      c.chips = raw.chips.filter(function (x) { return typeof x === 'string' && x.trim(); })
        .map(function (x) { return x.trim().slice(0, 60); }).slice(0, 6);
    }
    c.max = (typeof raw.max_lines === 'number' && raw.max_lines >= 1) ? Math.min(6, Math.floor(raw.max_lines)) : MAX_LINES;
    LISTS.forEach(function (L) { c[L.key] = raw[L.key]; });
    return c;
  }

  function load(force) {
    if (state.loading) return;
    var now = new Date();
    var dayKey = fillDate('{YYYY-MM-DD}', now);
    // refresh at most once a minute (or when the chat / day changes)
    var sidNow = currentSessionId() || '';
    var k = sidNow + '|' + dayKey;
    if (!force && state.key === k && Date.now() - state.loadedAt < 60000) return;
    state.loading = true;
    findSession().then(function (L) {
      if (!L) return { cfg: null, lists: {} };
      return L.read(CONFIG_PATH).then(function (txt) {
        var cfg = null;
        if (txt) { try { cfg = sanitizeConfig(JSON.parse(txt)); } catch (e) { cfg = null; } }
        if (!cfg) return { cfg: null, lists: {} };
        return Promise.all(LISTS.map(function (x) { return loadList(L, cfg[x.key], now); }))
          .then(function (res) {
            var lists = {};
            LISTS.forEach(function (x, i) { lists[x.key] = res[i]; });
            return { cfg: cfg, lists: lists };
          });
      });
    }).catch(function () { return { cfg: null, lists: {} }; })
      .then(function (r) {
        state.cfg = r.cfg; state.lists = r.lists; state.key = k; state.loadedAt = Date.now(); state.loading = false;
        render();
      });
  }

  // ---------------------------------------------------------------- words
  function greeting(now) {
    var h = now.getHours();
    return h >= 5 && h < 12 ? 'Good morning' : (h >= 12 && h < 17 ? 'Good afternoon' : 'Good evening');
  }
  function restLine(rest, now) {
    if (!rest) return '';
    var diff = (rest.weekday - now.getDay() + 7) % 7;
    if (diff === 0) return rest.label + ' today';
    if (diff === 1) return rest.label + ' tomorrow';
    return rest.label + ' in ' + diff + ' days';
  }
  function partOfDay(now) {
    var h = now.getHours();
    return h >= 5 && h < 12 ? 'morning' : (h >= 12 && h < 17 ? 'afternoon' : 'evening');
  }

  // ---------------------------------------------------------------- render
  var home = null, listsBox = null;
  var expanded = {};   // list key -> true while "+N more" is open (until the Home is left)

  // How many lines each list shows before "+N more": fewer on phones and short screens,
  // so the whole Home fits without scrolling. Counted here (not hidden by CSS), so "+N more" is exact.
  function lineLimit(max) {
    var w = window.innerWidth || 1200, h = window.innerHeight || 900;
    var skin = (document.documentElement.dataset.skin || '').toLowerCase();
    if (w < 900) return Math.min(max, 2);
    if (skin === 'desk') return max;          // Desk: its own tall side column
    if (h < 960) return Math.min(max, 2);
    if (h < 1100) return Math.min(max, 3);
    return max;
  }

  function setMsg(text) {
    var ta = $('msg');
    if (!ta) return;
    ta.value = text;
    ta.dispatchEvent(new Event('input', { bubbles: true }));
    try { ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); } catch (e) { /* ignore */ }
    if (typeof window.autoResize === 'function') { try { window.autoResize(); } catch (e) { /* ignore */ } }
    syncMacBtn();
  }

  function render() {
    var m = $('messages'), keep = m ? m.scrollTop : 0;
    var lb = listsBox, keepLists = lb ? lb.scrollTop : 0;
    renderInner();
    if (m && keep && homeOn() && m.scrollTop !== keep) m.scrollTop = keep;
    if (listsBox && keepLists && listsBox.scrollTop !== keepLists) listsBox.scrollTop = keepLists;
  }
  function renderInner() {
    var es = $('emptyState');
    if (!es) return;
    if (!home || !es.contains(home)) {
      home = el('div', 'sh-home'); home.id = 'shHome';
      es.appendChild(home);
      es.classList.add('sh-has-home');
    }
    if (!listsBox) { listsBox = el('div', 'sh-home-lists'); listsBox.id = 'shHomeLists'; }
    var now = new Date(), cfg = state.cfg || {}, lists = state.lists || {};
    var max = cfg.max || MAX_LINES;
    var rest = restLine(cfg.rest, now);
    var day = DAYS[now.getDay()];
    var needs = Array.isArray(lists.needs_you) ? lists.needs_you.length : 0;

    home.textContent = '';
    var head = el('div', 'sh-home-head');
    var flame = el('div', 'sh-home-flame');
    var img = document.createElement('img');
    img.className = 'shamash-mark'; img.alt = ''; img.width = 64; img.height = 64; img.src = 'static/shamash/flame.svg';
    flame.appendChild(img);
    head.appendChild(flame);

    var eyebrow = el('div', 'sh-home-eyebrow', [day + ' ' + partOfDay(now), rest].filter(Boolean).join(' · '));
    head.appendChild(eyebrow);

    var h = el('h1', 'sh-home-greet');
    h.appendChild(document.createTextNode(greeting(now) + (cfg.name ? ', ' : '')));
    if (cfg.name) h.appendChild(el('span', 'sh-home-name', cfg.name));
    head.appendChild(h);

    var subParts = [day, rest];
    if (needs) subParts.push(needs === 1 ? '1 thing needs you' : needs + ' things need you');
    head.appendChild(el('div', 'sh-home-sub', subParts.filter(Boolean).join(' · ')));
    head.appendChild(el('div', 'sh-home-tag', partOfDay(now) === 'evening' ? 'What should we light up tonight?' : 'What should we light up today?'));
    home.appendChild(head);

    var chips = el('div', 'sh-home-chips');
    (cfg.chips && cfg.chips.length ? cfg.chips : GENERIC_CHIPS).forEach(function (c) {
      var b = el('button', 'sh-chip', c);
      b.type = 'button';
      b.addEventListener('click', function () { setMsg(c); });
      chips.appendChild(b);
    });
    home.appendChild(chips);

    // the three lists
    listsBox.textContent = '';
    var any = false;
    var side = el('div', 'sh-lists-head');
    side.appendChild(el('div', 'sh-lists-day', day));
    if (rest) side.appendChild(el('div', 'sh-lists-rest', rest));
    listsBox.appendChild(side);
    LISTS.forEach(function (L) {
      var items = lists[L.key];
      if (!Array.isArray(items)) return;   // not configured, or could not be read
      any = true;
      var sec = el('section', 'sh-list sh-list-' + L.cls);
      var t = el('h3', 'sh-list-title');
      t.appendChild(el('span', 'sh-dot'));
      t.appendChild(el('span', 'sh-list-label', L.label));
      t.appendChild(el('span', 'sh-list-count', String(items.length)));
      sec.appendChild(t);
      var ul = el('ul', 'sh-list-items');
      if (!items.length) ul.appendChild(el('li', 'sh-list-empty', L.key === 'done_today' ? 'Nothing yet today' : 'Nothing right now'));
      var limit = lineLimit(max), open = !!expanded[L.key];
      items.forEach(function (s, i) {
        var li = el('li', 'sh-item', s);
        li.title = s;
        if (i >= limit && !open) li.hidden = true;
        // a long line shows 2 lines; tap / click it (or Enter) to read it whole
        li.addEventListener('click', function () { li.classList.toggle('sh-full'); });
        ul.appendChild(li);
      });
      if (items.length > limit) {
        var mli = el('li', 'sh-list-more');
        var more = el('button', 'sh-more-btn', open ? 'Show less' : '+' + (items.length - limit) + ' more');
        more.type = 'button';
        more.setAttribute('aria-expanded', open ? 'true' : 'false');
        more.addEventListener('click', function (ev) {
          ev.stopPropagation();
          expanded[L.key] = !expanded[L.key];
          render();
          var again = listsBox.querySelector('.sh-list-' + L.cls + ' .sh-more-btn');
          if (again) try { again.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
        });
        mli.appendChild(more);
        ul.appendChild(mli);
      }
      sec.appendChild(ul);
      listsBox.appendChild(sec);
    });
    listsBox.hidden = !any;
    document.documentElement.classList.toggle('sh-home-has-lists', any);
    place();
  }

  // Desk on a wide screen: lists as a side column. Other looks on a wide screen: under the message box.
  // Phones: above the message box.
  var wide = window.matchMedia ? window.matchMedia('(min-width: 900px)') : { matches: true };
  function place() {
    if (!home || !listsBox) return;
    var skin = (document.documentElement.dataset.skin || '').toLowerCase();
    var below = wide.matches && skin !== 'desk';
    var cw = $('composerWrap');
    if (below && cw && cw.parentNode) {
      if (listsBox.previousElementSibling !== cw) cw.parentNode.insertBefore(listsBox, cw.nextSibling);
    } else if (skin === 'desk' && wide.matches) {
      if (home.firstChild !== listsBox) home.insertBefore(listsBox, home.firstChild);
    } else if (home.lastChild !== listsBox) {
      home.appendChild(listsBox);
    }
    document.documentElement.classList.toggle('sh-home-below', below);
    document.documentElement.classList.toggle('sh-home-side', !below && wide.matches);
  }

  // The Home opens at the top, so the greeting shows (a new chat scrolls the message area to its end).
  // The screen also has a 2-second "settle at the bottom" timer after a chat opens; on the Home it is skipped.
  var userScrolledAt = 0;
  function toTop() {
    var m = $('messages');
    if (m && m.scrollTop) m.scrollTop = 0;
  }
  function homeOn() { return document.documentElement.classList.contains('sh-home-on'); }
  // The Home with no messages at all: the only place a "go to the newest message" scroll is never wanted.
  function emptyHome() {
    if (!homeOn()) return false;
    var es = $('emptyState');
    if (!es || es.style.display === 'none') return false;
    try { if (typeof S !== 'undefined' && S && S.session && S.session.message_count > 0) return false; } catch (_) {}
    return true;
  }
  function guardOne(name) {
    var orig = window[name];
    if (typeof orig !== 'function' || orig.__shHome) return;
    var wrapped = function () {
      if (emptyHome()) { try { _programmaticScroll = false; } catch (_) {} return; }
      return orig.apply(this, arguments);
    };
    wrapped.__shHome = true;
    window[name] = wrapped;
  }
  function guardSettle() { guardOne('_settleFinalScroll'); guardOne('_setMessageScrollToBottom'); }
  function settleTop() {
    var since = Date.now();
    [0, 80, 300, 700, 1500, 2300, 3200].forEach(function (ms) {
      setTimeout(function () { if (homeOn() && userScrolledAt < since) toTop(); }, ms);
    });
  }
  // The person's own scrolling on the Home: touches, wheel, clicks inside the message area, or scroll keys.
  ['wheel', 'touchstart', 'touchmove', 'pointerdown', 'keydown'].forEach(function (ev) {
    document.addEventListener(ev, function (e) {
      if (ev === 'keydown') {
        if (!/^(PageUp|PageDown|ArrowUp|ArrowDown|Home|End|Tab| )$/.test(e.key || '')) return;
        var a = document.activeElement;
        if (e.key !== 'Tab' && a && (a.tagName === 'TEXTAREA' || a.tagName === 'INPUT' || a.isContentEditable)) return;
      } else {
        var m = $('messages');
        if (!m || !e.target || !m.contains(e.target)) return;
      }
      userScrolledAt = Date.now();
    }, { passive: true, capture: true });
  });
  // A chat restored empty after a reload can leave the "Loading conversation..." line on the Home.
  var loadingSeen = null, loadingSeenAt = 0, pickedAt = 0;
  document.addEventListener('pointerdown', function () { pickedAt = Date.now(); }, { passive: true, capture: true });
  document.addEventListener('keydown', function (e) { if (e.key === 'Enter') pickedAt = Date.now(); }, { passive: true, capture: true });
  function clearStaleLoading() {
    var mi = $('msgInner');
    var noSession = true;
    try { noSession = !(typeof S !== 'undefined' && S && S.session); } catch (_) {}
    var line = mi && mi.children.length <= 1 && /Loading conversation/i.test(mi.textContent || '') ? mi.firstChild : null;
    var root = document.documentElement;
    if (!line || !noSession || !homeOn()) { loadingSeen = null; root.classList.remove('sh-home-loading'); return; }
    // a real chat loading shows this line for a moment: only a line still there 2.5 s later is a leftover
    if (line !== loadingSeen) {
      loadingSeen = line; loadingSeenAt = Date.now();
      // just picked by the person (not a page reload): let the line show in place of the Home while it loads
      if (Date.now() - pickedAt < 2000) root.classList.add('sh-home-loading');
      setTimeout(clearStaleLoading, 2600); return;
    }
    if (Date.now() - loadingSeenAt >= 2500) { mi.innerHTML = ''; loadingSeen = null; root.classList.remove('sh-home-loading'); }
  }
  document.addEventListener('shamash:home', settleTop);
  // (the screen can write that line after the Home is already showing, so watch for it)
  function watchStaleLoading() {
    var mi = $('msgInner');
    if (!mi || mi._shLoadWatch || !window.MutationObserver) return;
    mi._shLoadWatch = true;
    new MutationObserver(function () { if (homeOn()) setTimeout(clearStaleLoading, 0); }).observe(mi, { childList: true });
    [500, 1500, 3000, 6000].forEach(function (ms) { setTimeout(function () { if (homeOn()) clearStaleLoading(); }, ms); });
  }

  // Is the Home (empty chat) showing?
  function syncOn() {
    var es = $('emptyState');
    var on = !!(es && es.style.display !== 'none' && !es.classList.contains('no-welcome'));
    var was = document.documentElement.classList.contains('sh-home-on');
    document.documentElement.classList.toggle('sh-home-on', on);
    if (on && !was) { expanded = {}; render(); load(false); guardSettle(); toTop(); settleTop(); }
    if (on) { clearStaleLoading(); watchStaleLoading(); }
    fitMenus();
  }

  // ---------------------------------------------------------------- composer menus on the Home
  // The screen opens the model / workspace menus upward from the message box, sized for a box at the
  // bottom. On the Home the box sits mid-screen, so the menu could run under the title bar. Cap it to
  // the room above the box (it scrolls inside), or open it downward when there is more room below.
  var MENUS = ['composerModelDropdown', 'composerWsDropdown', 'composerReasoningDropdown'];
  function fitMenus() {
    var root = document.documentElement;
    var on = root.classList.contains('sh-home-on') && (window.innerWidth || 0) > 640;
    MENUS.forEach(function (id) {
      var dd = $(id);
      if (!dd) return;
      var footer = dd.parentNode && dd.parentNode.classList && dd.parentNode.classList.contains('composer-footer') ? dd.parentNode : null;
      var open = dd.classList.contains('open') || (id === 'composerWsDropdown' && !dd.hidden);
      // (only touch the class when it changes: the menus are watched for class changes)
      if (!on || !footer || !open) { setDown(dd, false); dd.style.removeProperty('--sh-menu-max'); return; }
      var tb = document.querySelector('.app-titlebar');
      var top = tb && tb.offsetParent !== null ? tb.getBoundingClientRect().bottom : 0;
      var f = footer.getBoundingClientRect();
      var above = Math.floor(f.top - 4 - top - 8);
      var below = Math.floor((window.innerHeight || 0) - f.bottom - 4 - 8);
      var natural = Math.min(dd.scrollHeight || 0, Math.round((window.innerHeight || 0) * 0.7), 640);
      var down = above < Math.min(natural, 360) && below > above;
      setDown(dd, down);
      dd.style.setProperty('--sh-menu-max', Math.max(160, down ? below : above) + 'px');
    });
  }
  function setDown(dd, down) {
    if (dd.classList.contains('sh-menu-down') !== down) dd.classList.toggle('sh-menu-down', down);
  }
  function watchMenus() {
    MENUS.forEach(function (id) {
      var dd = $(id);
      if (!dd || dd._shWatched) return;
      dd._shWatched = true;
      new MutationObserver(function () { fitMenus(); }).observe(dd, { attributes: true, attributeFilter: ['class', 'hidden'] });
    });
  }

  // ---------------------------------------------------------------- message box: On my Mac + Options
  function syncMacBtn() {
    var b = $('shMacBtn'), ta = $('msg');
    if (!b || !ta) return;
    var on = ta.value.indexOf(MAC_PREFIX) === 0;
    b.classList.toggle('active', on);
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
  }
  function toggleMac() {
    var ta = $('msg');
    if (!ta) return;
    setMsg(ta.value.indexOf(MAC_PREFIX) === 0 ? ta.value.slice(MAC_PREFIX.length) : MAC_PREFIX + ta.value);
  }
  // True when the box holds nothing but "On my Mac:" (and no files): nothing to send yet.
  function onlyPrefix() {
    var ta = $('msg');
    if (!ta || ta.value.trim() !== MAC_PREFIX.trim()) return false;
    try { if (S.pendingFiles && S.pendingFiles.length) return false; } catch (e) { /* ignore */ }
    try { if (typeof window._hasPendingSelections === 'function' && window._hasPendingSelections()) return false; } catch (e) { /* ignore */ }
    return true;
  }
  // The screen decides Send / Stop / disabled from "does the box have content?": the prefix alone
  // counts as empty, so Send stays disabled (and Stop still shows while a reply is running).
  function guardSend() {
    if (window._shMacGuard || typeof window._composerHasContent !== 'function') return;
    var orig = window._composerHasContent;
    window._composerHasContent = function () { return onlyPrefix() ? false : orig.apply(this, arguments); };
    window._shMacGuard = true;
    var ta = $('msg'), send = $('btnSend');
    // Enter (or a click that slips through) with only the prefix: do nothing.
    if (ta) ta.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && onlyPrefix()) { e.preventDefault(); e.stopImmediatePropagation(); }
    }, true);
    if (send) send.addEventListener('click', function (e) {
      if (onlyPrefix() && !S.busy) { e.preventDefault(); e.stopImmediatePropagation(); }
    }, true);
    if (typeof window.updateSendBtn === 'function') { try { window.updateSendBtn(); } catch (e) { /* ignore */ } }
  }

  function setupComposer() {
    var attach = $('btnAttach'), ta = $('msg');
    if (!attach || !ta) return false;
    if (!$('shMacBtn')) {
      var b = el('button', 'sh-mac-btn');
      b.type = 'button'; b.id = 'shMacBtn';
      b.title = 'Ask for this to be done on your Mac';
      b.setAttribute('aria-pressed', 'false');
      b.innerHTML = svg('mac', 14) + '<span>On my Mac</span>';
      b.addEventListener('click', toggleMac);
      attach.parentNode.insertBefore(b, attach.nextSibling);
      ta.addEventListener('input', syncMacBtn);
      b.setAttribute('aria-label', 'On my Mac');
    }
    guardSend();
    var ob = $('composerMobileConfigBtn');
    if (ob && !ob.querySelector('.sh-opts-label')) {
      ob.appendChild(el('span', 'sh-opts-label', 'Options'));
      ob.title = 'Options: model, workspace, reasoning, profile';
      ob.setAttribute('aria-label', 'Options: model, workspace, reasoning, profile');
      document.documentElement.classList.add('sh-opts');
    }
    moveProfile();
    var left = document.querySelector('.composer-left');
    if (left && !left._shObserved) {
      left._shObserved = true;
      // a saved control order can put the profile chip back: return it to the Options panel
      new MutationObserver(moveProfile).observe(left, { childList: true });
    }
    return true;
  }
  function moveProfile() {
    var wrap = $('profileChipWrap'), panel = $('composerMobileConfigPanel');
    if (wrap && panel && wrap.parentNode !== panel) panel.insertBefore(wrap, panel.firstChild);
  }

  // ---------------------------------------------------------------- start
  function start() {
    var es = $('emptyState');
    if (!es || !setupComposer()) { setTimeout(start, 200); return; }
    render();
    syncOn();
    load(true);
    new MutationObserver(syncOn).observe(es, { attributes: true, attributeFilter: ['style', 'class'] });
    new MutationObserver(function () { render(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-skin'] });
    if (wide.addEventListener) wide.addEventListener('change', place);
    watchMenus();
    // lines per list depend on the screen size; menus are re-fitted when the window changes
    var rt = null;
    window.addEventListener('resize', function () {
      clearTimeout(rt);
      rt = setTimeout(function () { if (document.documentElement.classList.contains('sh-home-on')) render(); fitMenus(); }, 150);
    });
    // a new chat / switched chat may be in another workspace; the clock moves on
    setInterval(function () { if (document.documentElement.classList.contains('sh-home-on') && !document.hidden) { load(false); } }, 60000);
    document.addEventListener('visibilitychange', function () { if (!document.hidden && document.documentElement.classList.contains('sh-home-on')) load(false); });
    var lastSid = currentSessionId();
    setInterval(function () {
      var sid = currentSessionId();
      if (sid !== lastSid) { lastSid = sid; if (document.documentElement.classList.contains('sh-home-on')) load(true); }
    }, 1500);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
