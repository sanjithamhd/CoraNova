/* CoraNova accessibility panel (homepage).
   A floating button opens a small panel: text size, high contrast, stop animations, highlight links and an
   easier-to-read font. Choices apply at once, are remembered on this device (localStorage "coranova.a11y"),
   and the panel follows the page language (English / Arabic). No dependencies. */
(function () {
  'use strict';
  var KEY = 'coranova.a11y';
  var root = document.documentElement;
  var DEF = { size: 0, contrast: false, motion: false, links: false, font: false };
  var state = load();

  var L = {
    en: { open: 'Accessibility options', title: 'Accessibility', close: 'Close accessibility options', size: 'Text size',
      smaller: 'Smaller text', normal: 'Normal text', larger: 'Larger text', largest: 'Largest text',
      contrast: 'High contrast', contrastHint: 'Darker text and stronger edges', motion: 'Stop animations', motionHint: 'No moving water, globe or slide-ins',
      links: 'Highlight links', linksHint: 'Underline every link and button', font: 'Readable font', fontHint: 'Plain letters with more spacing',
      reset: 'Reset all', saved: 'Your choices are saved on this device.', on: 'On', off: 'Off' },
    ar: { open: 'خيارات إمكانية الوصول', title: 'إمكانية الوصول', close: 'إغلاق خيارات إمكانية الوصول', size: 'حجم النص',
      smaller: 'نص أصغر', normal: 'نص عادي', larger: 'نص أكبر', largest: 'أكبر نص',
      contrast: 'تباين عالٍ', contrastHint: 'نص أغمق وحواف أوضح', motion: 'إيقاف الحركة', motionHint: 'بلا مياه متحركة أو كرة أرضية أو ظهور تدريجي',
      links: 'إبراز الروابط', linksHint: 'خط تحت كل رابط وزر', font: 'خط سهل القراءة', fontHint: 'حروف بسيطة ومسافات أوسع',
      reset: 'إعادة الضبط', saved: 'تُحفظ اختياراتك على هذا الجهاز.', on: 'تشغيل', off: 'إيقاف' }
  };
  function lang() { return root.lang === 'ar' ? 'ar' : 'en'; }
  function t(k) { return L[lang()][k]; }

  function load() {
    try { var v = JSON.parse(localStorage.getItem(KEY) || 'null'); if (v && typeof v === 'object') return Object.assign({}, DEF, v); } catch (e) { /* ignore */ }
    return Object.assign({}, DEF);
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* storage blocked */ } }

  function apply() {
    root.classList.remove('a11y-size-1', 'a11y-size-2', 'a11y-size-3');
    if (state.size > 0) root.classList.add('a11y-size-' + state.size);
    root.classList.toggle('a11y-contrast', !!state.contrast);
    root.classList.toggle('a11y-motion', !!state.motion);
    root.classList.toggle('a11y-links', !!state.links);
    root.classList.toggle('a11y-font', !!state.font);
    if (state.motion) Array.prototype.forEach.call(document.querySelectorAll('.reveal, .reveal-img'), function (el) { el.classList.add('in'); });
    try { document.dispatchEvent(new CustomEvent('coranova:a11y', { detail: state })); } catch (e) { /* old browsers */ }
  }
  apply();

  // ---- UI
  var ICON = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="4.2" r="2.2"/><path d="M4 8.2c2.7.8 5.3 1.2 8 1.2s5.3-.4 8-1.2M12 9.4v5.2M12 14.6l-3.4 6.4M12 14.6l3.4 6.4"/></svg>';
  var btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'a11y-btn'; btn.id = 'a11y-btn';
  btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-controls', 'a11y-panel');
  btn.innerHTML = ICON + '<span class="a11y-sr"></span>';

  var panel = document.createElement('div');
  panel.className = 'a11y-panel'; panel.id = 'a11y-panel'; panel.hidden = true;
  panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-modal', 'false'); panel.setAttribute('aria-labelledby', 'a11y-title');
  panel.setAttribute('data-no-i18n', '');

  var SIZES = ['normal', 'larger', 'largest'];
  var TOGGLES = ['contrast', 'motion', 'links', 'font'];

  function render() {
    btn.setAttribute('aria-label', t('open')); btn.title = t('open');
    btn.querySelector('.a11y-sr').textContent = t('open');
    var h = '<div class="a11y-head"><h2 id="a11y-title">' + t('title') + '</h2>' +
      '<button type="button" class="a11y-x" data-act="close" aria-label="' + t('close') + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>';
    h += '<div class="a11y-group" role="group" aria-labelledby="a11y-size-l"><p id="a11y-size-l" class="a11y-label">' + t('size') + '</p><div class="a11y-sizes">';
    SIZES.forEach(function (k, i) {
      var lvl = i === 0 ? 0 : i + 1; // 0, 2, 3 (115% and 130%)
      h += '<button type="button" class="a11y-size" data-size="' + lvl + '" aria-pressed="' + (state.size === lvl) + '" aria-label="' + t(k) + '"><span style="font-size:' + (15 + i * 4) + 'px">A</span></button>';
    });
    h += '</div></div>';
    TOGGLES.forEach(function (k) {
      h += '<button type="button" class="a11y-toggle" data-toggle="' + k + '" aria-pressed="' + !!state[k] + '">' +
        '<span class="a11y-tt"><b>' + t(k) + '</b><small>' + t(k + 'Hint') + '</small></span>' +
        '<span class="a11y-switch" aria-hidden="true"><i></i></span><span class="a11y-sr">' + (state[k] ? t('on') : t('off')) + '</span></button>';
    });
    h += '<div class="a11y-foot"><button type="button" class="a11y-reset" data-act="reset">' + t('reset') + '</button><p>' + t('saved') + '</p></div>';
    panel.innerHTML = h;
  }

  function open(on) {
    panel.hidden = !on; btn.setAttribute('aria-expanded', on ? 'true' : 'false');
    root.classList.toggle('a11y-open', on);
    if (on) { var first = panel.querySelector('.a11y-size[aria-pressed="true"]') || panel.querySelector('button'); if (first) first.focus(); }
  }

  btn.addEventListener('click', function () { open(panel.hidden); });
  panel.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    var focusKey = null;
    if (b.dataset.act === 'close') { open(false); btn.focus(); return; }
    if (b.dataset.act === 'reset') { state = Object.assign({}, DEF); focusKey = '[data-act="reset"]'; }
    if (b.dataset.size !== undefined) { state.size = +b.dataset.size; focusKey = '[data-size="' + b.dataset.size + '"]'; }
    if (b.dataset.toggle) { state[b.dataset.toggle] = !state[b.dataset.toggle]; focusKey = '[data-toggle="' + b.dataset.toggle + '"]'; }
    save(); apply(); render();
    var f = focusKey && panel.querySelector(focusKey); if (f) f.focus();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !panel.hidden) { open(false); btn.focus(); }
  });
  document.addEventListener('click', function (e) {
    var path = e.composedPath ? e.composedPath() : [e.target];
    if (!panel.hidden && path.indexOf(panel) === -1 && path.indexOf(btn) === -1) open(false);
  });
  document.addEventListener('coranova:lang', render);

  render();
  document.body.appendChild(panel);
  document.body.appendChild(btn);
})();
