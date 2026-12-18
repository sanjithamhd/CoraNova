/* CoraNova guided tour engine (shared by the home page, the platform page and Investigations).
   Usage: CoraNovaTour({ id: 'home', steps: [...], mount: function (button) { ... } })
   A step: { el: 'css selector' or function returning an element (omit for a centred card),
             before: optional function run first (e.g. open a tab), wait: ms to wait after it,
             when: optional function; the step is skipped when it returns false,
             en: [title, text], ar: [title, text] (Arabic optional; English is used when missing) }
   Keyboard: → / ← (mirrored in Arabic), Esc closes, Tab stays in the card. Steps whose element is missing or
   hidden are skipped. A first visit shows a small invitation once; ?tour in the address starts the tour. */
(function () {
  'use strict';
  var UI = {
    en: { tour: 'Take the tour', next: 'Next', back: 'Back', done: 'Finish', close: 'Close the tour', of: ' of ',
      inviteT: 'New here?', inviteX: 'Take a one-minute tour of this page.', start: 'Start the tour', later: 'No thanks' },
    ar: { tour: 'جولة تعريفية', next: 'التالي', back: 'السابق', done: 'إنهاء', close: 'إغلاق الجولة', of: ' من ',
      inviteT: 'زيارتك الأولى؟', inviteX: 'خذ جولة في هذه الصفحة خلال دقيقة واحدة.', start: 'ابدأ الجولة', later: 'لا، شكراً' }
  };
  function lang() { return document.documentElement.lang === 'ar' ? 'ar' : 'en'; }
  function u(k) { return UI[lang()][k]; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function reduced() { return document.documentElement.classList.contains('a11y-motion') || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }

  var cssDone = false;
  function addCss() {
    if (cssDone) return; cssDone = true;
    var css = document.createElement('style');
    css.textContent = [
      '.tour-btn{display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:0 14px;border:1px solid var(--line-strong,#7A7262);border-radius:999px;background:var(--surface,#fff);color:var(--primary,#0A4A75);font:inherit;font-size:.9375rem;font-weight:600;cursor:pointer;white-space:nowrap}',
      '.tour-btn:hover{background:var(--primary-soft,#E2EDF5)}',
      '.tour-btn svg{width:20px;height:20px;flex:none}',
      '.tour-shade{position:fixed;inset:0;z-index:1000}',
      '.tour-hole{position:fixed;z-index:1001;border-radius:16px;box-shadow:0 0 0 4px #E2A33B,0 0 0 9999px rgba(10,24,34,.62);transition:all .35s cubic-bezier(.2,.7,.2,1);pointer-events:none}',
      '.tour-hole.none{box-shadow:0 0 0 9999px rgba(10,24,34,.62);width:0!important;height:0!important}',
      '.tour-card{position:fixed;z-index:1002;width:min(360px,calc(100vw - 24px));background:#fff;color:#10222E;border-radius:16px;padding:18px 18px 14px;box-shadow:0 24px 60px -20px rgba(0,0,0,.5);transition:top .35s cubic-bezier(.2,.7,.2,1),left .35s cubic-bezier(.2,.7,.2,1);font:400 15px/1.5 "IBM Plex Sans","IBM Plex Sans Arabic","Segoe UI",Arial,sans-serif;text-align:start}',
      'html[lang="ar"] .tour-card{font-family:"IBM Plex Sans Arabic","IBM Plex Sans",Arial,sans-serif}',
      '.tour-card h2{font:700 18px/1.3 inherit;margin:0 36px 6px 0;color:#0A4A75}',
      '[dir="rtl"] .tour-card h2{margin:0 0 6px 36px}',
      '.tour-card p{margin:0 0 14px;color:#4A5660;line-height:1.55}',
      '.tour-card .tour-step{font-size:13px;font-weight:600;color:#A63F16;margin:0 0 4px}',
      '.tour-row{display:flex;align-items:center;justify-content:space-between;gap:8px}',
      '.tour-dots{display:flex;gap:4px;flex-wrap:wrap}',
      '.tour-dots i{width:7px;height:7px;border-radius:50%;background:#C9C1B0}',
      '.tour-dots i.on{background:#0A4A75;width:18px;border-radius:4px}',
      '.tour-nav{display:flex;gap:8px;flex:none}',
      '.tour-nav button,.tour-invite button{min-height:44px;padding:0 16px;border-radius:999px;font:inherit;font-weight:600;cursor:pointer;border:1.5px solid #0A4A75}',
      '.tour-next{background:#0A4A75;color:#fff}',
      '.tour-back{background:#fff;color:#0A4A75}',
      '.tour-back[hidden]{display:none}',
      '.tour-x{position:absolute;top:8px;inset-inline-end:8px;width:40px;height:40px;border:0;border-radius:10px;background:transparent;color:#10222E;cursor:pointer;display:grid;place-items:center}',
      '.tour-x:hover{background:#F1ECE0}',
      '.tour-x svg{width:18px;height:18px}',
      '.tour-card button:focus-visible,.tour-invite button:focus-visible,.tour-btn:focus-visible{outline:3px solid #E2A33B;outline-offset:2px}',
      '.tour-invite{position:fixed;z-index:999;inset-inline-end:max(16px,env(safe-area-inset-right));bottom:max(16px,env(safe-area-inset-bottom));width:min(330px,calc(100vw - 100px));background:#fff;color:#10222E;border:1px solid #C9C1B0;border-radius:16px;padding:16px;box-shadow:0 18px 40px -16px rgba(0,0,0,.35);font:400 15px/1.5 "IBM Plex Sans","IBM Plex Sans Arabic",Arial,sans-serif}',
      '.tour-invite b{display:block;margin-bottom:2px}',
      '.tour-invite p{margin:0 0 12px;color:#4A5660}',
      '.tour-invite .go{background:#0A4A75;color:#fff}',
      '.tour-invite .no{background:#fff;color:#0A4A75}',
      '.tour-invite div{display:flex;gap:8px;flex-wrap:wrap}',
      '@media (max-width:560px){.tour-btn .tour-lbl{display:none}.tour-btn{padding:0 12px}}',
      '@media (prefers-reduced-motion:reduce){.tour-hole,.tour-card{transition:none}}',
      'html.a11y-motion .tour-hole,html.a11y-motion .tour-card{transition:none}',
      '@media print{.tour-btn,.tour-invite{display:none!important}}'
    ].join('');
    document.head.appendChild(css);
  }

  var ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/></svg>';

  window.CoraNovaTour = function (cfg) {
    addCss();
    var STEPS = cfg.steps, SEEN = 'coranova.tour.' + (cfg.id || 'page');
    var btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'tour-btn' + (cfg.btnClass ? ' ' + cfg.btnClass : ''); btn.id = cfg.btnId || 'tour-btn';
    function labelBtn() { btn.innerHTML = ICON + '<span class="tour-lbl">' + esc(u('tour')) + '</span>'; btn.setAttribute('aria-label', u('tour')); btn.title = u('tour'); }
    labelBtn();
    cfg.mount(btn);

    var shade, hole, card, i = 0, opener = null, open = false, list = [], invite = null;

    function find(s) {
      if (!s.el) return null;
      var el = typeof s.el === 'function' ? s.el() : document.querySelector(s.el);
      if (!el) return null;
      var r = el.getBoundingClientRect(), cs = getComputedStyle(el);
      if ((r.width === 0 && r.height === 0) || cs.visibility === 'hidden' || cs.display === 'none') return null;
      return el;
    }
    function text(s) { return s[lang()] || s.en; }

    function place() {
      if (!open) return;
      var s = list[i], el = find(s), pad = 8, vw = window.innerWidth, vh = window.innerHeight;
      var cw = card.offsetWidth, ch = card.offsetHeight, top, left;
      if (el) {
        var r = el.getBoundingClientRect();
        var t = Math.max(4, r.top - pad), b = Math.min(vh - 4, r.bottom + pad);
        hole.classList.remove('none');
        hole.style.top = t + 'px'; hole.style.left = (r.left - pad) + 'px';
        hole.style.width = (r.width + pad * 2) + 'px'; hole.style.height = Math.max(0, b - t) + 'px';
        if (b + 14 + ch < vh) top = b + 14;
        else if (t - 14 - ch > 0) top = t - 14 - ch;
        else top = vh - ch - 12;
        left = lang() === 'ar' ? r.right - cw : r.left;
        left = Math.max(12, Math.min(vw - cw - 12, left));
      } else {
        hole.classList.add('none'); hole.style.top = vh / 2 + 'px'; hole.style.left = vw / 2 + 'px';
        top = Math.max(12, (vh - ch) / 2); left = (vw - cw) / 2;
      }
      card.style.top = top + 'px'; card.style.left = left + 'px';
    }

    function draw() {
      var s = list[i], T = text(s), last = i === list.length - 1;
      var dots = ''; for (var k = 0; k < list.length; k++) dots += '<i class="' + (k === i ? 'on' : '') + '"></i>';
      card.innerHTML =
        '<button type="button" class="tour-x" aria-label="' + esc(u('close')) + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>' +
        '<p class="tour-step">' + (i + 1) + esc(u('of')) + list.length + '</p>' +
        '<h2 id="tour-title">' + esc(T[0]) + '</h2><p id="tour-text">' + esc(T[1]) + '</p>' +
        '<div class="tour-row"><span class="tour-dots" aria-hidden="true">' + dots + '</span><span class="tour-nav">' +
        '<button type="button" class="tour-back"' + (i === 0 ? ' hidden' : '') + '>' + esc(u('back')) + '</button>' +
        '<button type="button" class="tour-next">' + esc(last ? u('done') : u('next')) + '</button></span></div>';
    }

    function show(n, dir) {
      i = Math.max(0, Math.min(list.length - 1, n));
      var s = list[i];
      var go = function () {
        var el = find(s);
        if (s.el && !el && dir) { // element not on screen: skip this step
          if (dir > 0 && i < list.length - 1) return show(i + 1, 1);
          if (dir < 0 && i > 0) return show(i - 1, -1);
        }
        draw(); place();
        if (el) {
          var r = el.getBoundingClientRect(), top = cfg.topOffset || 70;
          if (r.top < top || r.bottom > window.innerHeight - 40) {
            var smooth = !reduced();
            var y = window.scrollY + r.top - Math.max(top + 10, (window.innerHeight - Math.min(r.height, window.innerHeight * 0.55)) / 2 - 60);
            window.scrollTo({ top: Math.max(0, y), behavior: smooth ? 'smooth' : 'auto' });
            setTimeout(place, smooth ? 480 : 30);
          }
        }
        var nx = card.querySelector('.tour-next'); if (nx) nx.focus();
      };
      if (s.before) { try { s.before(); } catch (e) { /* ignore */ } setTimeout(go, s.wait || 350); } else go();
    }

    function start() {
      if (open) return;
      list = STEPS.filter(function (s) { return !s.when || s.when(); });
      if (!list.length) return;
      open = true; dismissInvite(true);
      opener = document.activeElement;
      shade = document.createElement('div'); shade.className = 'tour-shade';
      hole = document.createElement('div'); hole.className = 'tour-hole none'; hole.setAttribute('aria-hidden', 'true');
      card = document.createElement('div'); card.className = 'tour-card'; card.setAttribute('data-no-i18n', '');
      card.setAttribute('role', 'dialog'); card.setAttribute('aria-modal', 'true');
      card.setAttribute('aria-labelledby', 'tour-title'); card.setAttribute('aria-describedby', 'tour-text');
      document.body.appendChild(shade); document.body.appendChild(hole); document.body.appendChild(card);
      shade.addEventListener('click', end);
      card.addEventListener('click', function (e) {
        var b = e.target.closest('button'); if (!b) return;
        if (b.classList.contains('tour-x')) end();
        else if (b.classList.contains('tour-back')) show(i - 1, -1);
        else if (b.classList.contains('tour-next')) { if (i === list.length - 1) end(); else show(i + 1, 1); }
      });
      window.addEventListener('resize', place); window.addEventListener('scroll', place, { passive: true });
      document.addEventListener('keydown', onKey, true);
      try { localStorage.setItem(SEEN, '1'); } catch (e) { /* ignore */ }
      show(0, 1);
    }

    function end() {
      if (!open) return; open = false;
      [shade, hole, card].forEach(function (n) { if (n && n.parentNode) n.parentNode.removeChild(n); });
      window.removeEventListener('resize', place); window.removeEventListener('scroll', place);
      document.removeEventListener('keydown', onKey, true);
      if (cfg.onEnd) try { cfg.onEnd(); } catch (e) { /* ignore */ }
      (opener && opener.focus && document.contains(opener) && opener !== document.body ? opener : btn).focus();
    }

    function onKey(e) {
      var rtl = lang() === 'ar';
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); end(); }
      else if (e.key === (rtl ? 'ArrowLeft' : 'ArrowRight')) { e.preventDefault(); if (i < list.length - 1) show(i + 1, 1); }
      else if (e.key === (rtl ? 'ArrowRight' : 'ArrowLeft')) { e.preventDefault(); if (i > 0) show(i - 1, -1); }
      else if (e.key === 'Tab') {
        var f = Array.prototype.filter.call(card.querySelectorAll('button'), function (b) { return !b.hidden; });
        if (!f.length) return;
        var a = f[0], z = f[f.length - 1];
        if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
        else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
        else if (!card.contains(document.activeElement)) { e.preventDefault(); a.focus(); }
      }
    }

    btn.addEventListener('click', start);

    function relabel() { labelBtn(); if (open) { draw(); place(); } if (invite) renderInvite(); }
    document.addEventListener('coranova:lang', function () { setTimeout(relabel, 0); });
    var lb = document.getElementById('lang-btn');
    if (lb) lb.addEventListener('click', function () { setTimeout(relabel, 0); });

    function renderInvite() {
      invite.setAttribute('aria-label', u('tour'));
      invite.innerHTML = '<b>' + esc(u('inviteT')) + '</b><p>' + esc(u('inviteX')) + '</p><div><button type="button" class="go">' + esc(u('start')) + '</button><button type="button" class="no">' + esc(u('later')) + '</button></div>';
    }
    function dismissInvite(seen) {
      if (invite && invite.parentNode) invite.parentNode.removeChild(invite);
      invite = null;
      if (seen) try { localStorage.setItem(SEEN, '1'); } catch (e) { /* ignore */ }
    }
    var seen = false;
    try { seen = localStorage.getItem(SEEN) === '1'; } catch (e) { seen = true; }
    if (cfg.invite !== false && !seen && !/[?&]notour\b/.test(location.search) && (!cfg.inviteWhen || cfg.inviteWhen())) {
      invite = document.createElement('div'); invite.className = 'tour-invite'; invite.setAttribute('role', 'region'); invite.setAttribute('data-no-i18n', '');
      renderInvite();
      invite.addEventListener('click', function (e) {
        var b = e.target.closest('button'); if (!b) return;
        if (b.classList.contains('go')) start(); else dismissInvite(true);
      });
      setTimeout(function () { if (invite && !open) document.body.appendChild(invite); }, cfg.inviteDelay || 1200);
    }
    if (/[?&]tour\b/.test(location.search)) setTimeout(start, cfg.startDelay || 400);

    return { start: start, end: end, button: btn };
  };
})();
