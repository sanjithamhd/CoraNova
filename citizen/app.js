/* CoraNova – Report to Protect (citizen page)
   Arabic-first, no sign-up. Saves photo + GPS + description to Supabase.
   A report is supporting evidence only; it can never confirm a bloom on its own.

   Front-end notes (Dec 2026 redesign):
   - Same IDs (#app, #file, #note), data-a actions, function names and Supabase calls as before.
   - Icons come from ../shared/icons.js (window.CN_ICONS); the page still works without it.
   - Chosen language is saved in localStorage ("coranova.lang"); default is Arabic.
   - Latin text inside Arabic (IDs, coordinates, numbers) is wrapped in <bdi dir="ltr">.
   - Error messages are shown in the current language; technical details go to the console. */
(function () {
  'use strict';
  var CFG = window.CW_CONFIG || {};
  var configured = CFG.SUPABASE_URL && CFG.SUPABASE_URL.indexOf('YOUR-PROJECT') === -1 && CFG.SUPABASE_ANON_KEY && CFG.SUPABASE_ANON_KEY.indexOf('YOUR-') === -1;
  var sb = (configured && window.supabase) ? window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY) : null;

  var q = new URLSearchParams(location.search);
  var request = q.get('req') ? { id: q.get('req'), lat: parseFloat(q.get('lat')), lon: parseFloat(q.get('lon')), date: q.get('date') } : null;

  // Strings are trusted constants and may contain <bdi> markup. Never put user input in here.
  var T = {
    ar: {
      dir: 'rtl', brand: 'أبلغ لتحمي', sub: 'كورا نوفا', lang: 'English', langAria: 'Switch to English', otherLang: 'en',
      docTitle: 'أبلغ لتحمي · كورا نوفا',
      title: 'هل لاحظت شيئاً غريباً في البحر؟', intro: 'مياه بلون غريب، أسماك نافقة، نفط أو نفايات؟ أخبر الفريق العلمي في أقل من دقيقة. لا حاجة للتسجيل.',
      start: 'ابدأ البلاغ', askTitle: 'القمر الصناعي يسألك', askText: 'رصد القمر الصناعي تغيراً في لون المياه قرب هذا الموقع. هل يمكنك النظر وإرسال صورة؟',
      askWhere: 'الموقع المطلوب', askDate: 'تاريخ الرصد', askYou: 'بعدك عن الموقع', idLabel: 'رقم الطلب',
      what: 'ماذا رأيت؟', water_colour: 'لون مياه غير عادي', dead_fish: 'أسماك نافقة', marine_animal: 'حيوان بحري مصاب أو نافق', oil_tar: 'نفط أو قار', litter: 'نفايات بحرية', other: 'شيء آخر',
      photo: 'أضف صورة', take: 'التقط أو اختر صورة', retake: 'تغيير الصورة', noPhoto: 'لم تُضف صورة بعد', photoAlt: 'صورتك', next: 'التالي', back: 'رجوع', skip: 'متابعة بدون صورة',
      loc: 'موقعك', locWhy: 'نستخدم موقعك فقط لمعرفة مكان ما رأيت. سيطلب المتصفح إذنك.', getLoc: 'استخدم موقعي', locating: 'جارٍ تحديد الموقع…', locOk: 'تم تحديد الموقع', acc: 'الدقة', m: 'م',
      locDenied: 'لم يتم السماح بالوصول إلى الموقع. يمكنك المتابعة، لكن البلاغ سيكون أقل فائدة.', locNA: 'المتصفح لا يدعم تحديد الموقع.', continueNoLoc: 'متابعة بدون موقع',
      note: 'وصف قصير (اختياري)', notePh: 'مثال: مياه بنية مخضرة ورائحة قوية قرب الرصيف', send: 'أرسل البلاغ', sending: 'جارٍ الإرسال…',
      thanks: 'شكراً لك!', saved: 'وصل بلاغك إلى الفريق العلمي وسيتم مراجعته.', savedReq: 'تم ربط بلاغك بطلب التحقق. سيقارنه العلماء ببيانات القمر الصناعي.',
      note2: 'بلاغك دليل مساعد ولا يؤكد وحده وجود ازدهار طحالب ضار.',
      safety: 'للسلامة: لا تلمس الحيوانات النافقة، ولا تسبح أو تصطاد في المياه المتغيرة اللون، واغسل يديك بعد ملامسة مياه البحر. في حالات الطوارئ اتصل بالجهات المختصة.',
      again: 'إرسال بلاغ آخر', notConfigured: 'غير متصل بقاعدة البيانات (لم يتم إعداد <bdi dir="ltr">config.js</bdi>). لن يتم حفظ البلاغات.',
      failed: 'تعذر الإرسال: ', km: 'كم', step: 'خطوة', of: 'من',
      errNetwork: 'تعذر الإرسال. تحقق من اتصال الإنترنت ثم حاول مرة أخرى.',
      errPhoto: 'تعذر رفع الصورة. حاول مرة أخرى بعد قليل.',
      errGeneric: 'تعذر الإرسال. حاول مرة أخرى بعد قليل.',
      smellQ: 'هل توجد رائحة؟ (اختياري)', smellHint: 'الرائحة قد تكون من أولى علامات تغيّر المياه.',
      smell_none: 'لا توجد رائحة', smell_fishy: 'رائحة سمك', smell_rotten_egg: 'رائحة بيض فاسد', smell_musty: 'رائحة عفن أو تراب', smell_chemical: 'رائحة كيميائية أو نفطية'
    },
    en: {
      dir: 'ltr', brand: 'Report to Protect', sub: 'CoraNova', lang: 'العربية', langAria: 'التبديل إلى العربية', otherLang: 'ar',
      docTitle: 'Report to Protect · CoraNova',
      title: 'Seen something unusual in the sea?', intro: 'Strange-coloured water, dead fish, oil or litter? Tell the science team in under a minute. No sign-up needed.',
      start: 'Start a report', askTitle: 'Satellite asks you', askText: 'A satellite noticed a change in water colour near this spot. Could you take a look and send a photo?',
      askWhere: 'Requested location', askDate: 'Observation date', askYou: 'Your distance', idLabel: 'Request ID',
      what: 'What did you see?', water_colour: 'Unusual water colour', dead_fish: 'Dead fish', marine_animal: 'Injured or dead marine animal', oil_tar: 'Oil or tar', litter: 'Marine litter', other: 'Other',
      photo: 'Add a photo', take: 'Take or choose a photo', retake: 'Change photo', noPhoto: 'No photo yet', photoAlt: 'Your photo', next: 'Next', back: 'Back', skip: 'Continue without photo',
      loc: 'Your location', locWhy: 'We only use your location to know where you saw this. Your browser will ask for permission.', getLoc: 'Use my location', locating: 'Finding your location…', locOk: 'Location captured', acc: 'Accuracy', m: 'm',
      locDenied: 'Location access was not allowed. You can continue, but the report will be less useful.', locNA: 'This browser cannot share location.', continueNoLoc: 'Continue without location',
      note: 'Short description (optional)', notePh: 'e.g. Greenish-brown water and a strong smell near the jetty', send: 'Send report', sending: 'Sending…',
      thanks: 'Thank you!', saved: 'Your report reached the science team and will be reviewed.', savedReq: 'Your report is linked to the verification request. Scientists will compare it with the satellite data.',
      note2: 'Your report is supporting evidence. On its own it cannot confirm a harmful algal bloom.',
      safety: 'Safety: do not touch dead animals, do not swim or fish in discoloured water, and wash your hands after contact with seawater. In an emergency, call the authorities.',
      again: 'Send another report', notConfigured: 'Not connected to the database (config.js not set). Reports will not be saved.',
      failed: 'Could not send: ', km: 'km', step: 'Step', of: 'of',
      errNetwork: 'Could not send. Check your internet connection and try again.',
      errPhoto: 'The photo could not be uploaded. Please try again in a moment.',
      errGeneric: 'Could not send. Please try again in a moment.',
      smellQ: 'Is there a smell? (optional)', smellHint: 'A smell can be one of the first signs that the water is changing.',
      smell_none: 'No smell', smell_fishy: 'Fishy', smell_rotten_egg: 'Rotten egg', smell_musty: 'Musty or earthy', smell_chemical: 'Chemical or oil'
    }
  };
  var ODOURS = ['none', 'fishy', 'rotten_egg', 'musty', 'chemical'];   // matches the reports.odour check in supabase/feedback_update.sql
  var CATS = [['water_colour', 'water_colour'], ['dead_fish', 'dead_fish'], ['marine_animal', 'marine_animal'], ['oil_tar', 'oil_tar'], ['litter', 'litter'], ['other', 'other']];

  // Language: saved choice, default Arabic
  var LANG_KEY = 'coranova.lang';
  function savedLang() {
    try { var v = localStorage.getItem(LANG_KEY); return (v === 'en' || v === 'ar') ? v : 'ar'; } catch (e) { return 'ar'; }
  }
  function saveLang(l) { try { localStorage.setItem(LANG_KEY, l); } catch (e) { /* private mode: ignore */ } }

  var st = { lang: savedLang(), screen: 'home', category: null, photoBlob: null, photoUrl: null, pos: null, locError: null, note: '', odour: null, error: null, busy: false };
  var app = document.getElementById('app');
  var lastScreen = null, lastAction = null;
  function t(k) { return T[st.lang][k]; }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function ic(name, cls) { return (window.CN_ICONS && window.CN_ICONS.icon) ? window.CN_ICONS.icon(name, cls) : ''; }
  function mk() { return (window.CN_ICONS && window.CN_ICONS.mark) ? window.CN_ICONS.mark() : ''; }
  function ltr(s) { return '<bdi dir="ltr">' + s + '</bdi>'; }
  // Errors are stored as translation keys so they follow the language toggle
  function msg(k) {
    if (k === 'notConfiguredSend') return t('failed') + t('notConfigured');
    return T[st.lang][k] !== undefined ? T[st.lang][k] : esc(k);
  }

  function distKm(a, b) {
    var R = 6371, dLat = (b.lat - a.lat) * Math.PI / 180, dLon = (b.lon - a.lon) * Math.PI / 180;
    var x = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(a.lat * Math.PI / 180) * Math.cos(b.lat * Math.PI / 180) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return 2 * R * Math.asin(Math.sqrt(x));
  }
  function steps(n) {
    return '<div class="steps"><p class="steps-label">' + t('step') + ' ' + ltr(n) + ' ' + t('of') + ' ' + ltr(4) + '</p>' +
      '<div class="steps-bar" aria-hidden="true">' + [1, 2, 3, 4].map(function (i) { return '<i class="' + (i <= n ? 'on' : '') + '"></i>'; }).join('') + '</div></div>';
  }
  function top() {
    return (configured ? '' : '<div class="alert alert--warning banner" role="note">' + ic('info') + '<p>' + t('notConfigured') + '</p></div>') +
      '<header class="top"><div class="brand">' + mk() + '<span class="brand-text"><span class="brand-name">' + t('brand') + '</span><small>' + t('sub') + '</small></span></div>' +
      '<button type="button" class="lang" data-a="lang" lang="' + t('otherLang') + '" aria-label="' + t('langAria') + '">' + ic('globe') + '<span>' + t('lang') + '</span></button></header>';
  }
  function backBtn(to) { return '<button type="button" class="back" data-a="go:' + to + '">' + ic('arrow_back', 'icon--dir') + '<span>' + t('back') + '</span></button>'; }
  function askCard() {
    if (!request || isNaN(request.lat)) return '';
    var d = st.pos ? '<div><dt>' + t('askYou') + '</dt><dd>' + ltr(distKm(st.pos, request).toFixed(1)) + ' ' + t('km') + '</dd></div>' : '';
    return '<section class="card ask"><p class="ask-title">' + ic('satellite') + t('askTitle') + '</p><p>' + t('askText') + '</p><dl class="kv-list">' +
      '<div><dt>' + t('askWhere') + '</dt><dd>' + ltr(request.lat.toFixed(4) + '°N, ' + request.lon.toFixed(4) + '°E') + '</dd></div>' +
      (request.date ? '<div><dt>' + t('askDate') + '</dt><dd>' + ltr(esc(request.date)) + '</dd></div>' : '') + d +
      '<div><dt>' + t('idLabel') + '</dt><dd>' + ltr(esc(request.id)) + '</dd></div></dl></section>';
  }
  function errBox(k) { return k ? '<div class="alert alert--danger err" role="alert">' + ic('alert') + '<p>' + msg(k) + '</p></div>' : ''; }

  function render() {
    document.documentElement.lang = st.lang; document.documentElement.dir = t('dir');
    document.title = t('docTitle');
    var h = top(), err = errBox(st.error);
    if (st.screen === 'home') {
      h += askCard() + '<h1 tabindex="-1">' + t('title') + '</h1><p>' + t('intro') + '</p><div class="spacer"></div>' +
        '<button type="button" class="btn" data-a="go:category"><span>' + t('start') + '</span>' + ic('arrow_forward', 'icon--dir') + '</button>';
    }
    if (st.screen === 'category') {
      h += backBtn('home') + steps(1) + '<h2 tabindex="-1">' + t('what') + '</h2><div class="grid">' +
        CATS.map(function (c) {
          var sel = st.category === c[0];
          return '<button type="button" class="tile' + (sel ? ' sel' : '') + '" data-a="cat:' + c[0] + '" aria-pressed="' + sel + '">' +
            (sel ? '<span class="tile-check">' + ic('check') + '</span>' : '') +
            '<span class="tile-icon">' + ic(c[1]) + '</span><span class="tile-label">' + t(c[0]) + '</span></button>';
        }).join('') + '</div>';
    }
    if (st.screen === 'photo') {
      h += backBtn('category') + steps(2) + '<h2 tabindex="-1">' + t('photo') + '</h2>' +
        '<div class="photo' + (st.photoUrl ? ' has-photo' : '') + '">' + (st.photoUrl ? '<img alt="' + t('photoAlt') + '" src="' + st.photoUrl + '">' : '<span class="photo-empty">' + ic('camera') + '<span>' + t('noPhoto') + '</span></span>') + '</div>' +
        // No "capture" attribute: phones then offer both the camera and the photo gallery
        '<input id="file" type="file" accept="image/*" hidden>' + err + '<div class="spacer"></div>' +
        '<button type="button" class="btn' + (st.photoUrl ? ' secondary' : '') + '" data-a="pick">' + ic('camera') + '<span>' + (st.photoUrl ? t('retake') : t('take')) + '</span></button>' +
        (st.photoUrl ? '<button type="button" class="btn" data-a="go:location"><span>' + t('next') + '</span>' + ic('arrow_forward', 'icon--dir') + '</button>'
          : '<button type="button" class="btn secondary" data-a="go:location"><span>' + t('skip') + '</span></button>');
    }
    if (st.screen === 'location') {
      var locHtml = st.pos ? '<div class="card loc-ok" role="status"><p class="loc-ok-title">' + ic('check_circle') + t('locOk') + '</p>' +
        '<p class="kv">' + ltr(st.pos.lat.toFixed(5) + '°N, ' + st.pos.lon.toFixed(5) + '°E') + ' · ' + t('acc') + ': ' + ltr('±' + Math.round(st.pos.acc)) + ' ' + t('m') + '</p></div>' : '';
      h += backBtn('photo') + steps(3) + '<h2 tabindex="-1">' + t('loc') + '</h2><p class="muted">' + t('locWhy') + '</p>' +
        askCard() + locHtml + errBox(st.locError) + '<div class="spacer"></div>' +
        (st.pos ? '<button type="button" class="btn" data-a="go:note"><span>' + t('next') + '</span>' + ic('arrow_forward', 'icon--dir') + '</button>'
          : '<button type="button" class="btn" data-a="loc"' + (st.busy ? ' disabled' : '') + '>' + ic('pin') + '<span>' + (st.busy ? t('locating') : t('getLoc')) + '</span></button>' +
            (st.locError ? '<button type="button" class="btn secondary" data-a="go:note"><span>' + t('continueNoLoc') + '</span></button>' : ''));
    }
    if (st.screen === 'note') {
      h += backBtn('location') + steps(4) + '<h2 tabindex="-1"><label for="note">' + t('note') + '</label></h2>' +
        '<textarea id="note" maxlength="1000" placeholder="' + t('notePh') + '">' + esc(st.note) + '</textarea>' +
        '<fieldset class="smell"><legend>' + t('smellQ') + '</legend><p class="muted smell-hint">' + t('smellHint') + '</p><div class="chips">' +
        ODOURS.map(function (o) {
          var on = st.odour === o;
          return '<button type="button" class="chip' + (on ? ' sel' : '') + '" data-a="odour:' + o + '" aria-pressed="' + on + '">' + (on ? ic('check') : '') + '<span>' + t('smell_' + o) + '</span></button>';
        }).join('') + '</div></fieldset>' + err + '<div class="spacer"></div>' +
        '<button type="button" class="btn" data-a="send"' + (st.busy ? ' disabled' : '') + '>' + ic('send', 'icon--dir') + '<span>' + (st.busy ? t('sending') : t('send')) + '</span></button>';
    }
    if (st.screen === 'done') {
      h += '<div class="done" role="status"><div class="tick" aria-hidden="true">' + ic('check') + '</div><h1 tabindex="-1">' + t('thanks') + '</h1><p>' + (request ? t('savedReq') : t('saved')) + '</p><p class="muted">' + t('note2') + '</p></div>' +
        '<aside class="alert alert--warning safety">' + ic('shield') + '<p>' + t('safety') + '</p></aside><div class="spacer"></div>' +
        '<button type="button" class="btn secondary" data-a="reset"><span>' + t('again') + '</span></button>';
    }
    app.innerHTML = h;
    var ta = document.getElementById('note');
    if (ta) ta.addEventListener('input', function () { st.note = ta.value; });
    var file = document.getElementById('file');
    if (file) file.addEventListener('change', function () { if (file.files[0]) loadPhoto(file.files[0]); });

    // Focus: after a language switch keep focus on the switch; after a screen change move it to the heading
    if (lastAction === 'lang') {
      var lb = app.querySelector('[data-a="lang"]'); if (lb) lb.focus();
    } else if (lastAction && lastAction.indexOf('odour:') === 0) {
      var ob = app.querySelector('[data-a="' + lastAction + '"]'); if (ob) ob.focus();
    } else if (lastScreen !== null && lastScreen !== st.screen) {
      var hd = app.querySelector('h1[tabindex], h2[tabindex]'); if (hd) hd.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    }
    lastScreen = st.screen; lastAction = null;
  }

  // Resize to max 1600 px JPEG to keep uploads small on mobile data
  function loadPhoto(f) {
    st.error = null;
    var img = new Image(), url = URL.createObjectURL(f);
    img.onload = function () {
      var max = 1600, s = Math.min(1, max / Math.max(img.width, img.height));
      var c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      c.toBlob(function (b) {
        st.photoBlob = b || f;
        if (st.photoUrl) URL.revokeObjectURL(st.photoUrl);
        st.photoUrl = URL.createObjectURL(st.photoBlob);
        URL.revokeObjectURL(url); render();
      }, 'image/jpeg', 0.85);
    };
    img.onerror = function () { st.photoBlob = f; st.photoUrl = url; render(); };
    img.src = url;
  }

  function getLocation() {
    if (!navigator.geolocation) { st.locError = 'locNA'; render(); return; }
    st.busy = true; st.locError = null; render();
    navigator.geolocation.getCurrentPosition(function (p) {
      st.busy = false; st.pos = { lat: p.coords.latitude, lon: p.coords.longitude, acc: p.coords.accuracy }; render();
    }, function () {
      st.busy = false; st.locError = 'locDenied'; render();
    }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 });
  }

  function uuid() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) { var r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); });
  }

  async function send() {
    st.error = null;
    if (!sb) { st.error = 'notConfiguredSend'; render(); return; }
    st.busy = true; render();
    var stage = 'insert';
    try {
      var path = null;
      if (st.photoBlob) {
        stage = 'photo';
        path = new Date().toISOString().slice(0, 10) + '/' + uuid() + '.jpg';
        var up = await sb.storage.from('report-photos').upload(path, st.photoBlob, { contentType: 'image/jpeg', upsert: false });
        if (up.error) throw up.error;
        stage = 'insert';
      }
      var row = {
        category: st.category, description: st.note ? st.note.trim().slice(0, 1000) : null,
        lat: st.pos ? st.pos.lat : null, lon: st.pos ? st.pos.lon : null, accuracy_m: st.pos ? st.pos.acc : null,
        photo_path: path, request_id: request ? request.id : null, lang: st.lang
      };
      if (st.odour) row.odour = st.odour;
      var ins = await sb.from('reports').insert(row);   // no .select(): citizens cannot read reports back
      // Database not updated yet (supabase/feedback_update.sql not run): send the report without the smell
      if (ins.error && row.odour && /odour/i.test(ins.error.message || '')) { delete row.odour; ins = await sb.from('reports').insert(row); }
      if (ins.error) throw ins.error;
      st.busy = false; st.screen = 'done'; render();
    } catch (e) {
      // Technical details stay in the console (for the team); the citizen sees a plain message in their language
      var detail = e && e.message ? e.message : String(e);
      if (window.console) console.error('[CoraNova] report not sent (' + stage + '):', detail);
      var offline = (typeof navigator.onLine === 'boolean' && !navigator.onLine) || /fetch|network|load failed/i.test(detail);
      st.busy = false; st.error = offline ? 'errNetwork' : (stage === 'photo' ? 'errPhoto' : 'errGeneric'); render();
    }
  }

  app.addEventListener('click', function (e) {
    var b = e.target.closest('[data-a]'); if (!b) return;
    var a = b.getAttribute('data-a');
    if (a === 'lang') { st.lang = st.lang === 'ar' ? 'en' : 'ar'; saveLang(st.lang); lastAction = 'lang'; }
    else if (a.indexOf('go:') === 0) { st.screen = a.slice(3); st.error = null; }
    else if (a.indexOf('cat:') === 0) { st.category = a.slice(4); st.screen = 'photo'; }
    else if (a.indexOf('odour:') === 0) { st.odour = st.odour === a.slice(6) ? null : a.slice(6); lastAction = a; }
    else if (a === 'pick') { document.getElementById('file').click(); return; }
    else if (a === 'loc') { getLocation(); return; }
    else if (a === 'send') { send(); return; }
    else if (a === 'reset') { st = { lang: st.lang, screen: 'home', category: null, photoBlob: null, photoUrl: null, pos: null, locError: null, note: '', odour: null, error: null, busy: false }; }
    render();
  });

  if (request) st.category = 'water_colour';
  render();
})();
