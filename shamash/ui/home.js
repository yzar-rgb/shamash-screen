// Shamash Home: the empty-chat screen. Greeting by time of day and a few short starter chips,
// above the screen's own message box. Nothing is read from the workspace (Joseph, Dec 2: Home =
// greeting + message box + a few chips; no lists, no "On my Mac", no rest-day line).
// Also: the message box's model / workspace / reasoning / profile switches sit in the screen's
// own Options panel (one tap away).
(function () {
  'use strict';

  var CHIPS = ["What's on today?", 'Help me plan something', 'Summarize a file', 'Draft a short note'];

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
    var chips = el('div', 'sh-home-chips');
    CHIPS.forEach(function (c) {
      var b = el('button', 'sh-chip', c);
      b.type = 'button';
      b.addEventListener('click', function () { setMsg(c); });
      chips.appendChild(b);
    });
    home.appendChild(chips);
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

  // Is the Home (empty chat) showing?
  function syncOn() {
    var es = $('emptyState');
    var on = !!(es && es.style.display !== 'none' && !es.classList.contains('no-welcome'));
    var was = homeOn();
    document.documentElement.classList.toggle('sh-home-on', on);
    if (on && !was) render();   // the greeting follows the time of day
    if (on) { clearStaleLoading(); watchStaleLoading(); }
  }

  // ---------------------------------------------------------------- message box: Options
  function setupComposer() {
    if (!$('msg')) return false;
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
    new MutationObserver(syncOn).observe(es, { attributes: true, attributeFilter: ['style', 'class'] });
    // the greeting follows the clock: on Home taps, on coming back to the page, and once a minute
    document.addEventListener('shamash:home', render);
    document.addEventListener('visibilitychange', function () { if (!document.hidden && homeOn()) render(); });
    setInterval(function () { if (homeOn()) render(); }, 60000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
