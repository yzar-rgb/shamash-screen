// Shamash look for the chat screen (Hermes WebUI extension). Rebuild #3, Dec 1 2026.
// The current Shamash look (the "glow" redesign): near-black, green only in a few places, one-colour green flame.
// Only changes how things look. It calls no APIs and sends nothing anywhere.
(function () {
  'use strict';
  var FLAME = 'static/shamash/flame.svg?v=2';

  // 1. The Shamash skin. Picked automatically on the first visit only; changeable in Settings > Appearance,
  //    and an explicit pick (the upstream "Default" skin too) is respected after that.
  //    "shamash-skin-seen" marks that the first-visit choice was made in this browser: before it is set,
  //    a stored "default" can only be the screen's own normalisation of an empty choice, not a pick.
  try {
    var cur = localStorage.getItem('hermes-skin');
    var seen = localStorage.getItem('shamash-skin-seen');
    if (!cur || (!seen && cur === 'default')) localStorage.setItem('hermes-skin', 'shamash');
    if (!seen) localStorage.setItem('shamash-skin-seen', '1');
  } catch (e) { /* private mode: the skin is still offered in Settings */ }
  function addSkin() {
    if (typeof window.registerHermesSkin !== 'function') return false;
    window.registerHermesSkin({
      name: 'Shamash', value: 'shamash', label: 'Shamash', scheme: 'dark',
      colors: ['#0D0F0E', '#3FB48C', '#EEF1EF'],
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
      }
    });
    return true;
  }

  // 2. The green flame wherever the screen shows the Hermes logo: browser tab, title bar, sidebar, empty chat.
  function img(size) {
    var i = document.createElement('img');
    i.src = FLAME; i.alt = ''; i.width = size; i.height = size;
    i.className = 'shamash-mark';
    return i;
  }
  function put(el, size) {
    if (el && !el.querySelector('.shamash-mark')) { el.textContent = ''; el.appendChild(img(size)); el.classList.add('shamash-logo'); }
  }
  function tabIcon() {
    var links = document.querySelectorAll('link[rel~="icon"]');
    for (var k = 0; k < links.length; k++) {
      if (links[k].getAttribute('href') !== FLAME) { links[k].setAttribute('type', 'image/svg+xml'); links[k].setAttribute('href', FLAME); }
    }
  }
  function swapLogos() {
    put(document.querySelector('.app-titlebar-icon'), 16);
    put(document.querySelector('.sidebar-header .logo'), 22);
    put(document.querySelector('.empty-logo'), 72);
    var t = document.getElementById('appTitlebarTitle');
    if (t && t.textContent === 'Hermes') t.textContent = 'Shamash';
    tabIcon();
  }

  function start() {
    if (!addSkin()) { setTimeout(start, 200); return; }
    swapLogos();
    new MutationObserver(swapLogos).observe(document.documentElement, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
