// Shamash Home: the empty-chat screen, like Claude's: flame + greeting by time of day with the
// screen's own message box right under it, the pair centred in the page. Nothing is read from the
// workspace. When the first message goes out, the box glides to the bottom (no jump).
// The 4 starter chips are retired (Joseph, Dec 3): hidden, code stays; the retired switch
// (localStorage 'shamash-layout-retired-show' = '1') shows them again.
// Also: the message box's model / folder / reasoning / profile switches sit behind the model
// button on the right of the box (Claude's model picker), one tap away.
(function () {
  'use strict';

  var CHIPS = ["What's on today?", 'Help me plan something', 'Summarize a file', 'Draft a short note'];
  function chipsOn() { try { return localStorage.getItem('shamash-layout-retired-show') === '1'; } catch (_) { return false; } }

  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function greeting(now) {
    var h = now.getHours();
    return h >= 5 && h < 12 ? 'Good morning' : (h >= 12 && h < 17 ? 'Good afternoon' : 'Good evening');
  }

  function setMsg(text) {
    var ta = $('msg');
    if (!ta) return;
    ta.value = text;
    ta.dispatchEvent(new Event('input', { bubbles: true }));
    try { ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); } catch (e) { /* ignore */ }
    if (typeof window.autoResize === 'function') { try { window.autoResize(); } catch (e) { /* ignore */ } }
  }

  // ---------------------------------------------------------------- opening a chat by its link
  // (Dec 3: a direct /session/<id> link showed an empty Home for seconds before the chat.) While a chat named in
  // the address is still loading, the Home's greeting is replaced by a quiet "Opening chat..." line.
  (function openingByLink() {
    var m = /\/session\/([^\/?#]+)\/?$/.exec(location.pathname || '');
    if (!m) return;
    var want = decodeURIComponent(m[1]), root = document.documentElement, t0 = Date.now();
    root.classList.add('sh-opening');
    function done() { root.classList.remove('sh-opening'); }
    document.addEventListener('pointerdown', done, { once: true, capture: true });
    (function tick() {
      var sid = null;
      try { sid = (typeof S !== 'undefined' && S && S.session) ? (S.session.session_id || S.session.id) : null; } catch (_) {}
      var msgs = document.querySelector('#msgInner > *:not(.sh-opening-note)');
      if (sid === want || (sid && msgs) || Date.now() - t0 > 20000 || !/\/session\//.test(location.pathname)) return done();
      setTimeout(tick, 150);
    })();
  })();

  // ---------------------------------------------------------------- render
  var home = null, greetEl = null;
  function render() {
    var es = $('emptyState');
    if (!es) return;
    if (home && es.contains(home)) { greetEl.textContent = greeting(new Date()); return; }
    home = el('div', 'sh-home'); home.id = 'shHome';
    var head = el('div', 'sh-home-head');
    var flame = el('div', 'sh-home-flame');
    var img = document.createElement('img');
    img.className = 'shamash-mark'; img.alt = ''; img.width = 64; img.height = 64; img.src = 'static/shamash/flame.svg';
    flame.appendChild(img);
    head.appendChild(flame);
    greetEl = el('h1', 'sh-home-greet', greeting(new Date()));
    head.appendChild(greetEl);
    home.appendChild(head);
    home.appendChild(el('div', 'sh-opening-note', 'Opening chat\u2026'));
    if (chipsOn()) {   // retired (Dec 3): only with the retired switch on
      var chips = el('div', 'sh-home-chips');
      CHIPS.forEach(function (c) {
        var b = el('button', 'sh-chip', c);
        b.type = 'button';
        b.addEventListener('click', function () { setMsg(c); });
        chips.appendChild(b);
      });
      home.appendChild(chips);
    }
    es.appendChild(home);
    es.classList.add('sh-has-home');
  }

  // A chat restored empty after a reload can leave the "Loading conversation..." line on the Home.
  function homeOn() { return document.documentElement.classList.contains('sh-home-on'); }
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
  // (the screen can write that line after the Home is already showing, so watch for it)
  function watchStaleLoading() {
    var mi = $('msgInner');
    if (!mi || mi._shLoadWatch || !window.MutationObserver) return;
    mi._shLoadWatch = true;
    new MutationObserver(function () { if (homeOn()) setTimeout(clearStaleLoading, 0); }).observe(mi, { childList: true });
    [500, 1500, 3000, 6000].forEach(function (ms) { setTimeout(function () { if (homeOn()) clearStaleLoading(); }, ms); });
  }

  // Is the Home (empty chat) showing? The message box sits centred under the greeting while it is;
  // when that changes, the box glides between the middle and the bottom (a short slide, no jump).
  var startedAt = Date.now(), homeTop = null;
  function reducedMotion() { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } }
  // where the box sits on Home (by the time we hear the greeting went away, the page has already
  // reflowed, so the slide starts from this remembered spot)
  function rememberHomeTop() {
    var cw = $('composerWrap');
    if (homeOn() && cw) { var r = cw.getBoundingClientRect(); if (r.height) homeTop = r.top; }
  }
  function syncOn() {
    var es = $('emptyState');
    var on = !!(es && es.style.display !== 'none' && !es.classList.contains('no-welcome'));
    var was = homeOn();
    var cw = $('composerWrap');
    var r0 = (on !== was && cw) ? cw.getBoundingClientRect() : null;
    var fromTop = r0 ? (was && !on && homeTop != null ? homeTop : r0.top) : null;
    document.documentElement.classList.toggle('sh-home-on', on);
    if (on) rememberHomeTop(); else homeTop = null;
    if (r0 && r0.height && Date.now() - startedAt > 1500 && !reducedMotion()) {
      var dy = fromTop - cw.getBoundingClientRect().top;
      if (Math.abs(dy) > 6) {
        cw.style.transition = 'none';
        cw.style.transform = 'translateY(' + Math.round(dy) + 'px)';
        void cw.offsetHeight;
        cw.style.transition = 'transform .26s cubic-bezier(.2,.75,.25,1)';
        cw.style.transform = '';
        setTimeout(function () { cw.style.transition = ''; }, 320);
      }
    }
    if (on && !was) render();   // the greeting follows the time of day
    if (on) { clearStaleLoading(); watchStaleLoading(); }
  }

  // ---------------------------------------------------------------- message box: the model button
  // The screen's own options button moves to the right of the box, next to Send, and shows the
  // model's short name with a small arrow (Claude's model picker). It opens the same panel as
  // before: model, folder, reasoning, context and profile.
  var CHEV = '<svg class="sh-opts-chev" aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>';
  function modelShort() {
    var l = $('composerModelLabel');
    var s = String((l && l.textContent) || '').trim();
    if (/^[a-z0-9._\/-]+$/.test(s) && /-/.test(s)) {   // a raw id before the list loads: "claude-opus-5-5"
      s = s.split('/').pop().replace(/-/g, ' ').replace(/\b[a-z]/g, function (c) { return c.toUpperCase(); });
    }
    return shortName(s) || 'Model';
  }
  // "Claude Opus 5 5" / "claude-opus-5-5[1m]" -> "Opus 5.5" (the model list itself keeps its own names)
  function shortName(s) {
    s = String(s || '').trim().replace(/\[[^\]]*\]\s*$/, '').trim();
    if (/^[a-z0-9._\/-]+$/.test(s) && /-/.test(s)) s = s.split('/').pop().replace(/-/g, ' ').replace(/\b[a-z]/g, function (c) { return c.toUpperCase(); });
    return s.replace(/^claude[\s-]+/i, '').replace(/(\d) (\d)(?!\d)/g, '$1.$2');
  }
  function tidyChip(id) {
    var e = $(id);
    if (!e || e.__shTidy) return;
    e.__shTidy = true;
    var fix = function () {
      var target = e.children.length ? null : e;   // only plain-text chips
      if (!target) return;
      var s = shortName(target.textContent);
      if (s && s !== target.textContent) target.textContent = s;
    };
    fix();
    if (window.MutationObserver) new MutationObserver(fix).observe(e, { childList: true, characterData: true, subtree: true });
  }
  // One tap on the model button opens the model list straight away (Claude's picker); folder,
  // reasoning and profile stay in the same panel behind it.
  function wrapModelButton() {
    var orig = window.toggleMobileComposerConfig;
    if (typeof orig !== 'function' || orig.__shWrapped2) return;
    var w = function () {
      var r = orig.apply(this, arguments);
      try {
        var panel = $('composerMobileConfigPanel'), dd = $('composerModelDropdown');
        if (panel && panel.classList.contains('open') && dd && !dd.classList.contains('open') && typeof window.toggleModelDropdown === 'function') {
          (window.requestAnimationFrame || setTimeout)(function () { try { var p2 = window.toggleModelDropdown(); if (p2 && p2.catch) p2.catch(function () {}); } catch (_) {} });
        }
      } catch (_) {}
      return r;
    };
    w.__shWrapped2 = true;
    window.toggleMobileComposerConfig = w;
  }
  function syncModelLabel() {
    var lab = document.querySelector('#composerMobileConfigBtn .sh-opts-label');
    if (lab) { var s = modelShort(); if (lab.textContent !== s) lab.textContent = s; }
  }
  function placeModelBtn() {
    var ob = $('composerMobileConfigBtn'), right = document.querySelector('.composer-right'), send = $('btnSend');
    if (ob && right && ob.parentNode !== right) right.insertBefore(ob, send && send.parentNode === right ? send : null);
  }
  function setupComposer() {
    if (!$('msg')) return false;
    var ob = $('composerMobileConfigBtn');
    if (ob && !ob.querySelector('.sh-opts-label')) {
      ob.appendChild(el('span', 'sh-opts-label', 'Model'));
      ob.insertAdjacentHTML('beforeend', CHEV);
      ob.title = 'Model and options: folder, reasoning, profile';
      ob.setAttribute('aria-label', 'Model and options: folder, reasoning, profile');
      document.documentElement.classList.add('sh-opts');
      var ml = $('composerModelLabel');
      if (ml && window.MutationObserver) new MutationObserver(syncModelLabel).observe(ml, { childList: true, characterData: true, subtree: true });
    }
    placeModelBtn();
    syncModelLabel();
    tidyChip('composerMobileModelLabel');
    tidyChip('settingsModelChip');
    wrapModelButton();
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
    new MutationObserver(syncOn).observe(es, { attributes: true, attributeFilter: ['style', 'class'] });
    // the greeting follows the clock: on Home taps, on coming back to the page, and once a minute
    document.addEventListener('shamash:home', render);
    var msg = $('msg');
    if (msg) msg.addEventListener('input', function () { (window.requestAnimationFrame || setTimeout)(rememberHomeTop); });
    window.addEventListener('resize', function () { (window.requestAnimationFrame || setTimeout)(rememberHomeTop); });
    setTimeout(rememberHomeTop, 800);
    document.addEventListener('visibilitychange', function () { if (!document.hidden && homeOn()) render(); });
    setInterval(function () { if (homeOn()) render(); }, 60000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
