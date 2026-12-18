/* CoraNova public homepage: header state, mobile menu, gentle reveals and image fallbacks. No dependencies. */
(function () {
  'use strict';
  document.documentElement.classList.remove('no-js');

  // If a remote photo fails, try the next one in data-fallback, then stop (never show a broken-image icon).
  function useFallback(img) {
    var list = (img.getAttribute('data-fallback') || '').split('|').filter(Boolean);
    if (!list.length) { img.style.visibility = 'hidden'; return; }
    img.setAttribute('data-fallback', list.slice(1).join('|'));
    img.src = list[0];
  }
  Array.prototype.forEach.call(document.querySelectorAll('img'), function (img) {
    img.addEventListener('error', function () { useFallback(img); });
    if (img.complete && img.naturalWidth === 0 && img.getAttribute('src')) useFallback(img);
  });

  // Header: transparent over the hero, solid after it
  var nav = document.getElementById('nav'), hero = document.querySelector('.hero');
  function onScroll() {
    var limit = hero ? hero.offsetHeight - 90 : 40;
    nav.classList.toggle('solid', window.scrollY > limit);
  }
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  // Mobile menu
  var toggle = document.getElementById('nav-toggle'), links = document.getElementById('nav-links');
  function setOpen(open) {
    nav.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  toggle.addEventListener('click', function () { setOpen(!nav.classList.contains('open')); });
  links.addEventListener('click', function (e) { if (e.target.closest('a')) setOpen(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && nav.classList.contains('open')) { setOpen(false); toggle.focus(); } });

  // Coast map: each place pin shows its story in the panel beside the map
  var info = document.getElementById('map-info'), pins = document.querySelectorAll('.pin');
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  Array.prototype.forEach.call(pins, function (pin) {
    pin.setAttribute('aria-pressed', 'false');
    pin.addEventListener('click', function () {
      Array.prototype.forEach.call(pins, function (p) { p.setAttribute('aria-pressed', p === pin ? 'true' : 'false'); });
      if (info) info.innerHTML = '<p class="map-info-name">' + esc(pin.dataset.name) + '</p><p class="map-info-text">' + esc(pin.dataset.text) + '</p>' +
        (pin.dataset.href ? '<a href="' + esc(pin.dataset.href) + '">' + esc(window.CoraNovaI18n ? window.CoraNovaI18n.t('Read more') : 'Read more') + '</a>' : '');
    });
  });


  // Language switch: if a place is open, redraw its text in the new language
  // (the default text in the panel is translated by home-i18n.js itself)
  // Language switch: if a place is selected, rebuild its panel in the new language.
  // (The default panel text is translated in place by home-i18n.js, so it is left alone here.)
  document.addEventListener('coranova:lang', function () {
    var on = document.querySelector('.pin[aria-pressed="true"]');
    if (on) on.click();
  });

  // Active section in the menu (Home, The Challenge, How It Works, Our Coast, About Us)
  var spyLinks = document.querySelectorAll('.nav-links a[data-spy]');
  var spyMap = { top: 'top', challenge: 'challenge', gap: 'challenge', how: 'how', platform: 'how', coast: 'coast', life: 'coast', community: 'coast', about: 'about', final: 'about' };
  function setActive(id) {
    Array.prototype.forEach.call(spyLinks, function (a) {
      var on = a.getAttribute('data-spy') === id;
      a.classList.toggle('active', on);
      if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
  }
  var spySections = Object.keys(spyMap).map(function (id) { return document.getElementById(id); }).filter(Boolean);
  function spy() {
    var line = window.innerHeight * 0.35, current = 'top';
    spySections.forEach(function (s) { if (s.getBoundingClientRect().top <= line) current = spyMap[s.id]; });
    setActive(current);
  }
  var spyTick = false;
  window.addEventListener('scroll', function () { if (!spyTick) { spyTick = true; requestAnimationFrame(function () { spyTick = false; spy(); }); } }, { passive: true });
  spy();

  // See → Check → Act walkthrough: accessible tabs (click, arrow keys, Home/End)
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.walk-tabs [role="tab"]'));
  function selectTab(tab, focus) {
    tabs.forEach(function (t) {
      var on = t === tab, panel = document.getElementById(t.getAttribute('aria-controls'));
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.tabIndex = on ? 0 : -1;
      if (!panel) return;
      panel.hidden = !on;
      if (on) { panel.classList.remove('enter'); void panel.offsetWidth; panel.classList.add('enter'); }
    });
    if (focus) tab.focus();
  }
  tabs.forEach(function (tab, i) {
    tab.addEventListener('click', function () { selectTab(tab, false); });
    tab.addEventListener('keydown', function (e) {
      var k = e.key, n = tabs.length, j = -1;
      if (k === 'ArrowRight' || k === 'ArrowDown') j = (i + 1) % n;
      else if (k === 'ArrowLeft' || k === 'ArrowUp') j = (i - 1 + n) % n;
      else if (k === 'Home') j = 0; else if (k === 'End') j = n - 1;
      if (j > -1) { e.preventDefault(); selectTab(tabs[j], true); }
    });
  });

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('a11y-motion');

  // Gentle parallax on the large photographs (off when the visitor prefers less motion)
  var layers = reduce ? [] : Array.prototype.map.call(document.querySelectorAll('[data-parallax]'), function (el) {
    return { box: el, move: el, speed: parseFloat(el.getAttribute('data-parallax')) || 0.15 };
  });
  var ticking = false;
  function parallax() {
    ticking = false;
    var vh = window.innerHeight;
    var still = document.documentElement.classList.contains('a11y-motion');
    layers.forEach(function (l) {
      if (!l.move) return;
      if (still) { l.move.style.transform = ''; return; }
      var r = l.box.parentElement.getBoundingClientRect();
      if (r.bottom < -100 || r.top > vh + 100) return;
      var shift = (r.top + r.height / 2 - vh / 2) * -l.speed;
      var max = l.box.offsetHeight * 0.075;
      shift = Math.max(-max, Math.min(max, shift));
      l.move.style.transform = 'translate3d(0,' + shift.toFixed(1) + 'px,0)';
    });
  }
  if (layers.length) {
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(parallax); } }, { passive: true });
    window.addEventListener('resize', parallax);
    parallax();
  }

  // Restrained reveal on scroll
  var items = document.querySelectorAll('.reveal, .reveal-img');
  if (!('IntersectionObserver' in window) || reduce) {
    Array.prototype.forEach.call(items, function (el) { el.classList.add('in'); });
    return;
  }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  Array.prototype.forEach.call(items, function (el) { io.observe(el); });
})();
