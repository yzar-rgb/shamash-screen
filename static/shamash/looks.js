// Shamash looks: six choosable looks (Settings > General > Look, and the account menu).
// Glow (today's look, key "shamash", stays the default), Quiet Flame, Candlelight, Desk, and since
// Dec 2 (redesign part 1) Auto (Desk by day / light setting, Glow by night / dark setting, like
// Claude's "System") and Paper (warm cream light look, closest to Claude's own).
// A look changes colours, fonts and the flame only; the layout is the same in every look.
// Each look = colour tokens (here) + fonts, flame colour and Home styling (looks.css / home.css).
// The pick is remembered per browser by the skin system itself (localStorage "hermes-skin").
// Looks only: no API calls, nothing sent anywhere.
(function () {
  'use strict';

  var LOOKS = [
    { value: 'shamash', name: 'Glow', scheme: 'dark', colors: ['#0D0F0E', '#3FB48C', '#EEF1EF'],
      tokens: {
        '--bg': '#0D0F0E', '--sidebar': '#101312', '--sidebar-text': '#A9B0AC',
        '--surface': '#141716', '--surface2': '#1A1E1C', '--surface-subtle': '#1E2321', '--hover-bg': '#1A1E1C',
        '--text': '#EEF1EF', '--text2': '#A9B0AC', '--muted': '#858C88',
        '--accent': '#3FB48C', '--accent2': '#8FDDBF', '--accent3': '#1E7A5F',
        '--accent-hover': '#4cc79c', '--accent-contrast': '#06120D', '--accent-text': '#8FDDBF',
        '--accent-bg': 'rgba(63,180,140,0.10)', '--accent-bg-strong': 'rgba(63,180,140,0.22)', '--accent-rgb': '63, 180, 140',
        '--border': 'rgba(255,255,255,0.07)', '--border2': 'rgba(255,255,255,0.11)',
        '--user-bubble': '#1A1E1C', '--assistant-bubble': '#141716',
        '--code-bg': '#101312', '--code-text': '#EEF1EF', '--link': '#8FDDBF',
        '--success': '#3FB48C', '--warning': '#F2C46B', '--danger': '#FF9F8C', '--info': '#8FDDBF'
      } },
    { value: 'quietflame', name: 'Quiet Flame', scheme: 'dark', colors: ['#0D0F0E', '#3FB48C', '#B0B7B3'],
      tokens: {
        '--bg': '#0D0F0E', '--sidebar': '#0F1211', '--sidebar-text': '#B0B7B3',
        '--surface': '#151817', '--surface2': '#1C201E', '--surface-subtle': '#1A1E1C', '--hover-bg': '#1A1E1C',
        '--text': '#EEF1EF', '--text2': '#B0B7B3', '--muted': '#8A918D',
        '--accent': '#3FB48C', '--accent2': '#8FDDBF', '--accent3': '#1E7A5F',
        '--accent-hover': '#4cc79c', '--accent-contrast': '#06120D', '--accent-text': '#8FDDBF',
        '--accent-bg': 'rgba(63,180,140,0.10)', '--accent-bg-strong': 'rgba(63,180,140,0.22)', '--accent-rgb': '63, 180, 140',
        '--border': 'rgba(255,255,255,0.06)', '--border2': 'rgba(255,255,255,0.12)',
        '--user-bubble': '#1C201E', '--assistant-bubble': '#151817',
        '--code-bg': '#0F1211', '--code-text': '#EEF1EF', '--link': '#8FDDBF',
        '--success': '#3FB48C', '--warning': '#F2C46B', '--danger': '#FF9F8C', '--info': '#8FDDBF'
      } },
    { value: 'candlelight', name: 'Candlelight', scheme: 'dark', colors: ['#121110', '#E8B45A', '#F3EEE5'],
      tokens: {
        '--bg': '#121110', '--sidebar': '#161412', '--sidebar-text': '#C9C1B4',
        '--surface': '#1C1A17', '--surface2': '#25221E', '--surface-subtle': '#221F1B', '--hover-bg': '#221F1B',
        '--text': '#F3EEE5', '--text2': '#C9C1B4', '--muted': '#A0988B',
        '--accent': '#E8B45A', '--accent2': '#F2CF8F', '--accent3': '#A87A2E',
        '--accent-hover': '#F0C270', '--accent-contrast': '#1A1206', '--accent-text': '#F2CF8F',
        '--accent-bg': 'rgba(232,180,90,0.10)', '--accent-bg-strong': 'rgba(232,180,90,0.22)', '--accent-rgb': '232, 180, 90',
        '--border': 'rgba(243,238,229,0.07)', '--border2': 'rgba(243,238,229,0.14)',
        '--user-bubble': '#25221E', '--assistant-bubble': '#1C1A17',
        '--code-bg': '#161412', '--code-text': '#F3EEE5', '--link': '#F2CF8F',
        '--success': '#8FCB9B', '--warning': '#E8B45A', '--danger': '#FF9F8C', '--info': '#F2CF8F'
      } },
    { value: 'desk', name: 'Desk', scheme: 'light', colors: ['#F6F5F1', '#1E7A5F', '#16241D'],
      tokens: {
        '--bg': '#F6F5F1', '--sidebar': '#EFEEE8', '--sidebar-text': '#3E433F',
        '--surface': '#FFFFFF', '--surface2': '#E9E7E0', '--surface-subtle': '#F1F0EB', '--hover-bg': '#E4E2DA',
        '--text': '#161816', '--text2': '#3E433F', '--muted': '#5E635F',
        '--accent': '#16241D', '--accent2': '#1E7A5F', '--accent3': '#16241D',
        '--accent-hover': '#24372D', '--accent-contrast': '#FFFFFF', '--accent-text': '#1A6B53',
        '--accent-bg': 'rgba(30,122,95,0.09)', '--accent-bg-strong': 'rgba(30,122,95,0.18)', '--accent-rgb': '30, 122, 95',
        '--border': '#E3E1D9', '--border2': '#D6D3C9',
        '--user-bubble': '#ECEAE3', '--assistant-bubble': '#FFFFFF',
        '--code-bg': '#F1F0EB', '--code-text': '#161816', '--link': '#1A6B53',
        '--success': '#1E7A5F', '--warning': '#8A5A00', '--danger': '#B3261E', '--info': '#1A6B53'
      } },
    { value: 'paper', name: 'Paper', scheme: 'light', colors: ['#FAF9F5', '#C96442', '#1F1E1B'],
      tokens: {
        '--bg': '#FAF9F5', '--sidebar': '#F3F1EA', '--sidebar-text': '#3D3A33',
        '--surface': '#FFFFFF', '--surface2': '#EFEDE4', '--surface-subtle': '#F5F3EC', '--hover-bg': '#ECE9DF',
        '--text': '#1F1E1B', '--text2': '#3D3A33', '--muted': '#6B675E',
        '--accent': '#C96442', '--accent2': '#D97757', '--accent3': '#9A4A1F',
        '--accent-hover': '#B5583A', '--accent-contrast': '#FFFFFF', '--accent-text': '#A4501F',
        '--accent-bg': 'rgba(201,100,66,0.09)', '--accent-bg-strong': 'rgba(201,100,66,0.18)', '--accent-rgb': '201, 100, 66',
        '--border': '#E6E2D6', '--border2': '#D9D4C5',
        '--user-bubble': '#EFEDE4', '--assistant-bubble': '#FFFFFF',
        '--code-bg': '#F3F1EA', '--code-text': '#1F1E1B', '--link': '#A4501F',
        '--success': '#3D7A52', '--warning': '#8A5A00', '--danger': '#B3261E', '--info': '#A4501F'
      } }
  ];
  // Auto: no fixed light/dark of its own; it follows the Theme setting (System = the Mac or phone).
  // Dark -> Glow's colours, light -> Desk's colours (the rule below is stronger than the skin's own).
  var GLOW = LOOKS[0], DESK = LOOKS[3];
  LOOKS.splice(4, 0, { value: 'auto', name: 'Auto', scheme: '', colors: ['#0D0F0E', '#3FB48C', '#F6F5F1'], tokens: GLOW.tokens, auto: true });
  var KEYS = LOOKS.map(function (l) { return l.value; });
  function autoStyle() {
    if (document.getElementById('shAutoLook')) return;
    var decl = function (tok) { return Object.keys(tok).map(function (k) { return k + ':' + tok[k]; }).join(';'); };
    var s = document.createElement('style');
    s.id = 'shAutoLook';
    s.textContent = 'html:root[data-skin="auto"]:not(.dark){' + decl(DESK.tokens) + '}\n' +
      'html:root[data-skin="auto"].dark{' + decl(GLOW.tokens) + '}';
    document.head.appendChild(s);
  }
  // Pick a look from anywhere (the account menu uses this). Auto also sets Theme to System.
  function pick(value) {
    if (typeof window._pickSkin !== 'function') return;
    window._pickSkin(value);
    if (value === 'auto' && !window._pickSkin.__shWrapped2 && typeof window._pickTheme === 'function' && localStorage.getItem('hermes-theme') !== 'system') window._pickTheme('system');
  }
  window.ShamashLooks = { list: LOOKS, pick: pick };
  // Auto picked from the Settings grid too (upstream _pickSkin): also follow the device
  function wrapPickSkin() {
    var orig = window._pickSkin;
    if (typeof orig !== 'function' || orig.__shWrapped2) return;
    var w = function (name) {
      var r = orig.apply(this, arguments);
      try { if (name === 'auto' && typeof window._pickTheme === 'function' && localStorage.getItem('hermes-theme') !== 'system') window._pickTheme('system'); } catch (_) {}
      return r;
    };
    w.__shWrapped2 = true;
    window._pickSkin = w;
  }
  wrapPickSkin();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wrapPickSkin, { once: true });

  function register() {
    if (typeof window.registerHermesSkin !== 'function') return false;
    LOOKS.forEach(function (l) {
      window.registerHermesSkin({ name: l.name, value: l.value, label: l.name, scheme: l.scheme || undefined, colors: l.colors, tokens: l.tokens });
    });
    return true;
  }

  // The 4 looks first in the picker; the other skins stay below them, under a small "More skins" label.
  function orderPicker() {
    var grid = document.getElementById('skinPickerGrid');
    if (!grid) return;
    var last = null;
    for (var i = KEYS.length - 1; i >= 0; i--) {
      var b = grid.querySelector('.skin-pick-btn[data-skin-val="' + KEYS[i] + '"]');
      if (!b) continue;
      b.classList.add('sh-look-btn');
      if (!last) last = b;
      if (grid.firstElementChild !== b) grid.insertBefore(b, grid.firstElementChild);
    }
    var label = grid.querySelector('.sh-skin-more');
    var others = grid.querySelector('.skin-pick-btn:not(.sh-look-btn)');
    if (!last || !others) { if (label) label.remove(); return; }
    if (!label) {
      label = document.createElement('button'); label.type = 'button'; label.className = 'sh-skin-more'; label.textContent = 'More skins';
      label.addEventListener('click', function (e) { e.preventDefault(); grid.classList.toggle('sh-skins-open'); });
    }
    if (last.nextElementSibling !== label) grid.insertBefore(label, last.nextElementSibling);
  }
  function pickerInOrder(grid) {
    var first = grid.firstElementChild;
    if (!first || first.dataset.skinVal !== KEYS[0]) return false;
    var others = grid.querySelector('.skin-pick-btn:not(.sh-look-btn)');
    return !others || !!grid.querySelector('.sh-skin-more');
  }

  // Our 4 looks each have a fixed design (Glow, Quiet Flame, Candlelight dark; Desk light), so the
  // Light / Dark / System buttons would light up but change nothing. While one of them is active the
  // Theme buttons are shown as unavailable, with a short note; upstream skins get them back unchanged.
  function look(k) { for (var i = 0; i < LOOKS.length; i++) if (LOOKS[i].value === k && !LOOKS[i].auto) return LOOKS[i]; return null; }
  function syncTheme() {
    var grid = document.getElementById('themePickerGrid');
    if (!grid) return;
    var l = look((document.documentElement.dataset.skin || '').toLowerCase());
    var btns = grid.querySelectorAll('.theme-pick-btn');
    for (var i = 0; i < btns.length; i++) {
      var b = btns[i];
      if (l) {
        if (!b.disabled) { b.disabled = true; b.dataset.shLocked = '1'; }
        b.setAttribute('aria-disabled', 'true');
        b.title = l.name + ' has its own ' + l.scheme + ' design';
      } else if (b.dataset.shLocked) {
        b.disabled = false; delete b.dataset.shLocked;
        b.removeAttribute('aria-disabled'); b.removeAttribute('title');
      }
    }
    var note = document.getElementById('shThemeNote');
    if (!note) {
      note = document.createElement('div');
      note.id = 'shThemeNote'; note.className = 'sh-theme-note';
      grid.parentNode.insertBefore(note, grid.nextSibling);
    }
    note.hidden = !l;
    if (l) note.textContent = l.scheme === 'light'
      ? l.name + ' is a light look with its own design, so Theme does not change it. For a dark look, pick Glow, Quiet Flame or Candlelight; to follow your Mac or phone, pick Auto.'
      : l.name + ' is a dark look with its own design, so Theme does not change it. For a light look, pick Desk or Paper; to follow your Mac or phone, pick Auto.';
  }

  // Mark the html element so CSS can tell "one of our looks" apart from the upstream skins.
  function mark() {
    var k = (document.documentElement.dataset.skin || '').toLowerCase();
    document.documentElement.classList.toggle('sh-look', KEYS.indexOf(k) >= 0);
    syncTheme();
  }

  function start() {
    if (!register()) { setTimeout(start, 150); return; }
    autoStyle();
    mark();
    orderPicker();
    new MutationObserver(mark).observe(document.documentElement, { attributes: true, attributeFilter: ['data-skin'] });
    // the picker is rebuilt whenever Settings opens or a skin registers: keep our order
    var grid = document.getElementById('skinPickerGrid');
    if (grid) new MutationObserver(function () {
      if (!pickerInOrder(grid)) orderPicker();
    }).observe(grid, { childList: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
