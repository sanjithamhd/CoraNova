/* CoraNova – staff page (scientists & rangers)
   Review citizen reports, create "Satellite asks you" requests with QR codes,
   run investigations and keep an auditable status history in Supabase.

   Front-end notes (Dec 2026 redesign): same IDs, data attributes, function names and
   Supabase calls as before. Status values are unchanged; <option> elements now carry
   value="<status>" so a human-readable label can be shown. Icons come from
   ../shared/icons.js (window.CN_ICONS); the page still works without it. */
(function () {
  'use strict';
  var CFG = window.CW_CONFIG || {};
  var configured = CFG.SUPABASE_URL && CFG.SUPABASE_URL.indexOf('YOUR-PROJECT') === -1 && CFG.SUPABASE_ANON_KEY && CFG.SUPABASE_ANON_KEY.indexOf('YOUR-') === -1;
  var sb = (configured && window.supabase) ? window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY) : null;
  var main = document.getElementById('main'), tabs = document.getElementById('tabs'), who = document.getElementById('who');
  var state = { tab: 'reports', user: null, filterReq: '', filterStatus: '', alertDate: '', alertStatus: '', alertConf: '', hideSeam: true, mapReports: true, prefillInv: '' };

  var CAT = { water_colour: 'Unusual water colour', dead_fish: 'Dead fish', marine_animal: 'Marine animal', oil_tar: 'Oil or tar', litter: 'Marine litter', other: 'Other' };
  var REPORT_STATUS = ['new', 'under_review', 'supports_alert', 'not_relevant'];
  var INV_STATUS = ['open', 'under_investigation', 'resolved_no_issue', 'resolved_bloom_confirmed', 'escalated', 'rejected'];
  // Human-readable label, tone and icon for every status value (value itself is unchanged)
  var STATUS = {
    'new': ['New', 'info', 'dot'],
    under_review: ['Under review', 'warning', 'clock'],
    supports_alert: ['Supports alert', 'danger', 'alert'],
    not_relevant: ['Not relevant', 'neutral', 'minus_circle'],
    open: ['Open', 'info', 'dot'],
    closed: ['Closed', 'neutral', 'check_circle'],
    under_investigation: ['Under investigation', 'warning', 'clock'],
    resolved_no_issue: ['Resolved: no issue', 'success', 'check_circle'],
    resolved_bloom_confirmed: ['Resolved: bloom confirmed (lab)', 'danger', 'flask'],
    escalated: ['Escalated', 'accent', 'flag'],
    rejected: ['Rejected', 'neutral', 'x_circle'],
    request_sent: ['Request sent', 'accent', 'qr'],
    investigating: ['Investigating', 'warning', 'clipboard'],
    dismissed: ['Dismissed', 'neutral', 'minus_circle']
  };
  var ALERT_STATUS = ['new', 'under_review', 'request_sent', 'investigating', 'dismissed'];
  // Columns of the Earth Engine CSV (earth-engine/export_alerts_csv.js) = columns of the "alerts" table
  var ALERT_NUM = ['lat', 'lon', 'area_km2', 'dist_mirfa_km', 'z_ndci_mean', 'z_ndci_max', 'z_red_mean', 'z_red_max', 'z_fai_max',
    'ndci_mean', 'base_ndci_mean', 'n_base_min', 'n_base_mean', 'chl_frac_mean', 'shallow_mean', 'scene_shift', 'z_threshold'];
  var ALERT_BOOL = ['in_marawah', 'near_seam'];
  var ALERT_TEXT = ['id', 'obs_date', 'baseline_years', 'source'];
  var CONSOLE_URL = CFG.CONSOLE_URL || 'https://coranova.projects.earthengine.app/view/coranova';
  var CHECKLIST = [
    ['safety', 'Safety briefing and PPE (gloves) before sampling'],
    ['photo', 'Photos of the water surface with GPS'],
    ['sample', 'Water sample collected (record bottle ID)'],
    ['clarity', 'Water clarity / Secchi depth measured'],
    ['do', 'Dissolved oxygen measured'],
    ['ts', 'Temperature and salinity measured'],
    ['fauna', 'Dead fish / animals counted and photographed'],
    ['seagrass', 'Seagrass condition noted (if in meadow)'],
    ['odour', 'Smell at the site noted (none, fishy, rotten egg, musty, chemical)'],
    ['gas', 'Ammonia or hydrogen sulphide tested with a field kit, if available'],
    ['lab', 'Sample sent to laboratory for species ID / toxins']
  ];
  // Smell reported by citizens (reports.odour). A smell can be an early sign of algae and bacteria activity.
  var ODOUR = { none: 'No smell', fishy: 'Fishy', rotten_egg: 'Rotten egg (sulphur)', musty: 'Musty or earthy', chemical: 'Chemical or oil' };
  // What was done after an investigation (investigations.response). CoraNova records the decision; it never triggers an action.
  var RESPONSE = ['monitor', 'advisory', 'restrict', 'sonication', 'referred', 'no_action'];
  var RESPONSE_LABEL = {
    monitor: 'Keep monitoring (next satellite pass)', advisory: 'Public advisory issued', restrict: 'Swimming or fishing restricted',
    sonication: 'Ultrasonic treatment (sonication) considered or trialled', referred: 'Referred to the environmental authority', no_action: 'No action needed'
  };
  // Field gas and oxygen readings (investigations.do_mgl, nh3_mgl, h2s_mgl), measured on site with a probe or test kit.
  // Oxygen guide: below 2 mg/L is commonly treated as hypoxic, below 4 mg/L as stressful for fish. Guide only, not a diagnosis.
  var GAS_COLS = ['do_mgl', 'nh3_mgl', 'h2s_mgl'];
  function gasFlags(x) {
    var f = [];
    if (x.do_mgl !== null && x.do_mgl !== undefined) {
      if (x.do_mgl < 2) f.push(['Very low oxygen (' + x.do_mgl + ' mg/L)', 'danger']);
      else if (x.do_mgl < 4) f.push(['Low oxygen (' + x.do_mgl + ' mg/L)', 'warning']);
    }
    if (x.nh3_mgl > 0) f.push(['Ammonia detected (' + x.nh3_mgl + ' mg/L)', 'warning']);
    if (x.h2s_mgl > 0) f.push(['Hydrogen sulphide detected (' + x.h2s_mgl + ' mg/L)', 'warning']);
    return f;
  }
  function numIn(cls, v, label) {
    return '<label>' + label + '<input class="' + cls + '" type="number" inputmode="decimal" min="0" step="0.01" value="' + (v === null || v === undefined ? '' : esc(v)) + '"></label>';
  }

  function esc(s) { return s === null || s === undefined ? '' : String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function fmt(ts) { return ts ? new Date(ts).toISOString().slice(0, 16).replace('T', ' ') + ' UTC' : ''; }
  function ic(name, cls) { return (window.CN_ICONS && window.CN_ICONS.icon) ? window.CN_ICONS.icon(name, cls) : ''; }
  function err(msg) { return '<div class="alert alert--danger err" role="alert">' + ic('alert') + '<p>' + esc(msg) + '</p></div>'; }
  function ok(msg) { return '<span class="ok" role="status">' + ic('check_circle') + esc(msg) + '</span>'; }
  function statusLabel(s) { return STATUS[s] ? STATUS[s][0] : String(s || '').replace(/_/g, ' '); }
  function pill(s) {
    var m = STATUS[s] || [statusLabel(s), 'neutral', 'dot'];
    return '<span class="pill ' + esc(s) + '" data-tone="' + m[1] + '">' + ic(m[2]) + esc(m[0]) + '</span>';
  }
  function options(list, current) {
    return list.map(function (s) { return '<option value="' + esc(s) + '"' + (s === current ? ' selected' : '') + '>' + esc(statusLabel(s)) + '</option>'; }).join('');
  }
  function catLabel(c) { return CAT[c] ? '<span class="cat"><span class="cat-icon">' + ic(c) + '</span>' + CAT[c] + '</span>' : '<span class="cat">' + esc(c) + '</span>'; }
  function loading() { return '<span class="loading" role="status">' + ic('clock') + 'Loading…</span>'; }
  function empty(text, icon) { return '<div class="card empty">' + ic(icon || 'inbox') + '<span>' + esc(text) + '</span></div>'; }
  function requestLink(r) { return CFG.CITIZEN_URL + '?req=' + encodeURIComponent(r.id) + '&lat=' + r.lat + '&lon=' + r.lon + (r.obs_date ? '&date=' + r.obs_date : ''); }

  async function history(entity, id, oldS, newS, note) {
    await sb.from('status_history').insert({ entity: entity, entity_id: String(id), old_status: oldS, new_status: newS, note: note || null, by_user: state.user.id });
  }
  // An imported alert moves forward by itself when staff act on it. It never moves back, and a dismissed alert stays dismissed.
  var ALERT_RANK = { 'new': 0, under_review: 1, request_sent: 2, investigating: 3 };
  async function promoteAlert(id, ns) {
    var a = await sb.from('alerts').select('id,status').eq('id', id).maybeSingle();
    if (a.error || !a.data || a.data.status === 'dismissed' || (ALERT_RANK[a.data.status] || 0) >= ALERT_RANK[ns]) return false;
    var u = await sb.from('alerts').update({ status: ns, updated_at: new Date().toISOString() }).eq('id', id);
    if (u.error) return false;
    await history('alert', id, a.data.status, ns, ns === 'request_sent' ? 'Request created' : 'Investigation opened');
    return true;
  }
  // Number of citizen reports nobody has reviewed yet, shown on the Citizen reports tab (refreshed every minute)
  async function refreshCounts() {
    var b = tabs.querySelector('[data-tab="reports"]'); if (!b || !state.user) return;
    var r = await sb.from('reports').select('id').eq('status', 'new').limit(1000);
    var n = r.error || !r.data ? 0 : r.data.length;
    var s = b.querySelector('.tab-count');
    if (!s) { s = document.createElement('span'); s.className = 'tab-count'; b.appendChild(s); }
    s.hidden = !n;
    s.innerHTML = n ? (n > 99 ? '99+' : n) + '<span class="visually-hidden"> new ' + (n === 1 ? 'report' : 'reports') + '</span>' : '';
  }
  var countTimer = null;

  // ------------------------------------------------------------ auth
  async function boot() {
    if (!sb) { main.innerHTML = err('Not connected: set SUPABASE_URL and SUPABASE_ANON_KEY in config.js (see docs/SETUP.md).'); return; }
    var s = await sb.auth.getSession();
    state.user = s.data.session ? s.data.session.user : null;
    if (!state.user) return loginView();
    var staff = await sb.from('staff').select('user_id').eq('user_id', state.user.id).maybeSingle();
    if (staff.error || !staff.data) {
      main.innerHTML = err('Signed in as ' + state.user.email + ', but this account is not on the staff list. Ask an admin to run: insert into staff (user_id, name) values (\'' + state.user.id + '\', \'Your name\');') +
        '<button type="button" class="btn ghost" id="out">' + ic('logout', 'icon--dir') + 'Sign out</button>';
      document.getElementById('out').onclick = function () { sb.auth.signOut().then(boot); };
      return;
    }
    who.innerHTML = '<span class="who-email">' + ic('user') + esc(state.user.email) + '</span><a href="#" id="signout" class="link-btn">' + ic('logout', 'icon--dir') + 'Sign out</a>';
    document.getElementById('signout').onclick = function (e) { e.preventDefault(); sb.auth.signOut().then(function () { location.reload(); }); };
    tabs.hidden = false;
    var params = new URLSearchParams(location.search);
    if (params.get('req')) { state.tab = 'requests'; }
    show();
    if (!countTimer) countTimer = setInterval(function () { if (!document.hidden) refreshCounts(); }, 60000);
  }

  // Show / hide password (eye button on the sign-in form)
  var EYE_OPEN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
  var EYE_SHUT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M3 3l18 18"/><path d="M10.6 5.1A10.8 10.8 0 0 1 12 5c6.4 0 10 7 10 7a17.6 17.6 0 0 1-3.2 4.2M6.6 6.6C3.9 8.4 2 12 2 12s3.6 7 10 7a9.7 9.7 0 0 0 5.4-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>';
  function loginView() {
    main.innerHTML = '<div class="login card"><h2>Staff sign in</h2><p class="lead">For scientists and rangers. Citizens use the public reporting page.</p>' +
      '<label for="em">Email</label><input id="em" type="email" autocomplete="username" inputmode="email"><label for="pw">Password</label><div class="pw-wrap"><input id="pw" type="password" autocomplete="current-password"><button type="button" class="pw-eye" id="pweye" aria-controls="pw" aria-pressed="false" aria-label="Show password" title="Show password">' + EYE_OPEN + '</button></div>' +
      '<div class="actions"><button type="button" class="btn" id="go">Sign in</button><button type="button" class="btn ghost" id="su">Create account</button></div><div id="msg" aria-live="polite"></div></div>';
    document.getElementById('pweye').onclick = function () {
      var pw = document.getElementById('pw'), show = pw.type === 'password';
      pw.type = show ? 'text' : 'password';
      this.setAttribute('aria-pressed', show ? 'true' : 'false');
      this.setAttribute('aria-label', show ? 'Hide password' : 'Show password'); this.title = this.getAttribute('aria-label');
      this.innerHTML = show ? EYE_SHUT : EYE_OPEN;
      pw.focus();
    };
    document.getElementById('pw').addEventListener('keydown', function (e) { if (e.key === 'Enter') document.getElementById('go').click(); });
    document.getElementById('go').onclick = async function () {
      var r = await sb.auth.signInWithPassword({ email: val('em'), password: val('pw') });
      if (r.error) document.getElementById('msg').innerHTML = err(r.error.message); else boot();
    };
    document.getElementById('su').onclick = async function () {
      var r = await sb.auth.signUp({ email: val('em'), password: val('pw') });
      document.getElementById('msg').innerHTML = r.error ? err(r.error.message) : '<p class="ok" role="status">' + ic('check_circle') + 'Account created. Confirm your email if asked, then an admin must add you to the staff list.</p>';
    };
  }
  function val(id) { var el = document.getElementById(id); return el ? el.value.trim() : ''; }

  tabs.addEventListener('click', function (e) {
    var b = e.target.closest('[data-tab]'); if (!b) return;
    state.tab = b.getAttribute('data-tab'); show();
  });
  function show() {
    Array.prototype.forEach.call(tabs.querySelectorAll('button'), function (b) {
      var on = b.getAttribute('data-tab') === state.tab;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      if (on && b.scrollIntoView && tabs.scrollWidth > tabs.clientWidth) b.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    });
    if (state.tab === 'reports') reportsView();
    if (state.tab === 'alerts') alertsView();
    if (state.tab === 'requests') requestsView();
    if (state.tab === 'investigations') investigationsView();
    refreshCounts();
  }

  // ------------------------------------------------------------ reports
  async function reportsView() {
    main.innerHTML = '<h2>Citizen reports</h2><p class="lead">Supporting evidence only. A report can raise an alert to “Independently corroborated” after review, never to “confirmed bloom”.</p>' +
      '<div class="filters"><div><label for="fr">Request / anomaly ID</label><input id="fr" value="' + esc(state.filterReq) + '" placeholder="CW-…"></div>' +
      '<div><label for="fs">Status</label><select id="fs"><option value="">All</option>' + options(REPORT_STATUS, state.filterStatus) + '</select></div>' +
      '<button type="button" class="btn ghost" id="apply">' + ic('search') + 'Filter</button></div><div id="list">' + loading() + '</div>';
    document.getElementById('apply').onclick = function () { state.filterReq = val('fr'); state.filterStatus = document.getElementById('fs').value; reportsView(); };
    var qy = sb.from('reports_with_request').select('*').order('created_at', { ascending: false }).limit(100);
    if (state.filterReq) qy = qy.eq('request_id', state.filterReq);
    if (state.filterStatus) qy = qy.eq('status', state.filterStatus);
    var r = await qy;
    var list = document.getElementById('list'); if (!list) return;   // user switched tab while loading
    if (r.error) { list.innerHTML = err(r.error.message); return; }
    if (!r.data.length) { list.innerHTML = empty(state.filterReq || state.filterStatus ? 'No reports match this filter.' : 'No reports yet.'); return; }
    list.innerHTML = r.data.map(function (x) {
      return '<article class="card row" data-id="' + x.id + '">' +
        '<div class="thumb" id="t-' + x.id + '">' + (x.photo_path ? 'Loading photo…' : 'No photo') + '</div>' +
        '<div class="meta"><div class="meta-head">' + catLabel(x.category) + ' ' + pill(x.status) + '</div>' +
        '<div><span class="k">Received</span>' + fmt(x.created_at) + ' · ' + (x.lang === 'ar' ? 'Arabic' : x.lang === 'en' ? 'English' : esc(x.lang)) + '</div>' +
        '<div><span class="k">Location</span>' + (x.lat !== null ? x.lat.toFixed(5) + '°N, ' + x.lon.toFixed(5) + '°E ±' + Math.round(x.accuracy_m || 0) + ' m' : 'Not shared') + '</div>' +
        (x.request_id ? '<div><span class="k">Request</span>' + esc(x.request_id) + (x.dist_km !== null && x.dist_km !== undefined ? ' · ' + x.dist_km.toFixed(1) + ' km from requested point' : '') + '</div>' : '') +
        (x.odour ? '<div><span class="k">Smell</span>' + esc(ODOUR[x.odour] || x.odour) + '</div>' : '') +
        (x.description ? '<div><span class="k">Description</span><span class="desc" dir="auto">' + esc(x.description) + '</span></div>' : '') + '</div>' +
        '<div class="review"><label>Review status<select class="st">' + options(REPORT_STATUS, x.status) + '</select></label>' +
        '<label>Staff notes<textarea class="nt">' + esc(x.staff_notes) + '</textarea></label><button type="button" class="btn save">' + ic('check') + 'Save review</button><div class="msg" aria-live="polite"></div></div></article>';
    }).join('');
    r.data.forEach(function (x) {
      if (!x.photo_path) return;
      sb.storage.from('report-photos').createSignedUrl(x.photo_path, 3600).then(function (s) {
        var el = document.getElementById('t-' + x.id);
        if (el) el.innerHTML = s.error ? 'Photo unavailable' : '<a href="' + s.data.signedUrl + '" target="_blank" rel="noopener" aria-label="Open citizen photo in a new tab"><img alt="Citizen photo: ' + esc(CAT[x.category] || x.category) + '" src="' + s.data.signedUrl + '"></a>';
      });
    });
    Array.prototype.forEach.call(list.querySelectorAll('.save'), function (b) {
      b.onclick = async function () {
        var card = b.closest('[data-id]'), id = card.getAttribute('data-id');
        var old = r.data.filter(function (x) { return x.id === id; })[0];
        var ns = card.querySelector('.st').value, notes = card.querySelector('.nt').value;
        var u = await sb.from('reports').update({ status: ns, staff_notes: notes, reviewed_by: state.user.id, reviewed_at: new Date().toISOString() }).eq('id', id);
        if (!u.error && old.status !== ns) await history('report', id, old.status, ns, notes);
        card.querySelector('.msg').innerHTML = u.error ? err(u.error.message) : ok('Saved');
        if (!u.error) { var p = card.querySelector('.pill'); if (p) p.outerHTML = pill(ns); refreshCounts(); }
        old.status = ns;
      };
    });
  }

  // ------------------------------------------------------------ satellite alerts
  // Patches from the Earth Engine analysis, imported from its CSV export. Satellite evidence only:
  // the second-pass check, the straight-strip test and the High/Medium/Low priority stay in the console.
  function num(v, d) { return v === null || v === undefined || isNaN(v) ? '—' : Number(v).toFixed(d); }
  function pct(v) { return v === null || v === undefined || isNaN(v) ? '—' : Math.round(v * 100) + '%'; }
  // Red-brown blooms (e.g. red tides) raise the red band as well as the chlorophyll index, so "turbidity up" alone
  // must not rule them out. When both are up, the patch is kept as "possible red-brown bloom or sediment".
  // Same rule as the console (earth-engine/coranova_app.js).
  function redBrown(x) {
    var k = x.z_threshold || 3, shift = x.scene_shift || 0;
    return (x.z_red_mean || 0) >= k && (x.z_ndci_max || 0) - shift >= k && (x.z_ndci_mean || 0) - shift >= k / 2;
  }
  function alertType(x) {
    var k = x.z_threshold || 3, chl = x.chl_frac_mean || 0, shallow = x.shallow_mean || 0, sed = (x.z_red_mean || 0) >= k;
    if (x.near_seam && (x.area_km2 || 0) < 2) return 'Likely image artefact (tile seam)';
    if (shallow >= 0.5) return 'Shallow-water colour change (likely tide or sea floor)';
    if (redBrown(x)) return 'Possible red-brown bloom or sediment (check on site)';
    if (sed && chl < 0.5) return 'Turbid water / sediment (no chlorophyll signal)';
    if (chl >= 0.5 && !sed) return 'Possible chlorophyll signal';
    return 'Observed water-colour anomaly';
  }
  function tag(text, tone, icon) { return '<span class="pill" data-tone="' + tone + '">' + ic(icon) + esc(text) + '</span>'; }

  // ---- Confidence: a transparent, rule-based score from the exported statistics (not a probability).
  // Same thresholds as the console (earth-engine/coranova_app.js). The console adds the previous/next-pass check.
  var CONF = { high: ['High confidence', 'danger', 'alert'], medium: ['Medium confidence', 'warning', 'clock'], low: ['Low confidence', 'neutral', 'minus_circle'] };
  var CONF_RANK = { high: 0, medium: 1, low: 2 };
  var CONF_COLOR = { high: '#A1282E', medium: '#C98A1E', low: '#7A7262' };
  var REPEAT_KM = 1;
  function kmBetween(a, b) {
    var R = 6371, dLat = (b.lat - a.lat) * Math.PI / 180, dLon = (b.lon - a.lon) * Math.PI / 180;
    var s = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(a.lat * Math.PI / 180) * Math.cos(b.lat * Math.PI / 180) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return 2 * R * Math.asin(Math.sqrt(s));
  }
  // Other imported patches within 1 km of this one on a different date (history of the location)
  function repeatsOf(x, all) {
    return all.filter(function (y) { return y.obs_date !== x.obs_date && y.lat !== null && y.lon !== null && kmBetween(x, y) <= REPEAT_KM; })
      .sort(function (a, b) { return a.obs_date < b.obs_date ? 1 : -1; });
  }
  function assess(x, repeats) {
    var k = x.z_threshold || 3, zc = (x.z_ndci_max || 0) - (x.scene_shift || 0);
    var chlShare = x.chl_frac_mean || 0, shallow = x.shallow_mean || 0, area = x.area_km2 || 0;
    var sed = (x.z_red_mean || 0) >= k, fai = (x.z_fai_max || 0) >= k, seam = !!x.near_seam && area < 2;
    var hist = x.n_base_min === null || x.n_base_min === undefined ? null : x.n_base_min;
    var chl = chlShare >= 0.5 && !sed, rb = redBrown(x);
    var checks = [], against = null;
    function add(state, title, text) { checks.push({ s: state, t: title, x: text }); if (state === 'fail' && !against && title !== 'Chlorophyll signal') against = title; }
    add('pass', 'Clouds and haze', 'Removed before the comparison (Cloud Score+ below 0.65, plus a 300 m border around clouds).');
    if (hist === null) add('info', 'Past images', 'Number of past images not in the export.');
    else add(hist >= 8 ? 'pass' : 'fail', 'Past images', hist >= 8 ? 'Compared with at least ' + num(hist, 0) + ' past images of the same spot and season (' + esc(x.baseline_years || '2021-2025') + ').'
      : 'Only ' + num(hist, 0) + ' past images: too little history to know what is normal here.');
    if (seam) add('fail', 'Tile seam', 'Small patch where two satellite tiles meet. Each tile is compared with its own history, so small steps appear along the join.');
    else add('pass', 'Tile seam', x.near_seam ? 'Near a tile join, but too large to be a seam step.' : 'Not on a join between satellite tiles.');
    add(shallow >= 0.5 ? 'fail' : 'pass', 'Sea floor and tide', shallow >= 0.5 ? pct(shallow) + ' of the patch is shallow, clear water: the sea floor or the tide can change the colour.'
      : 'Mostly deeper water (' + pct(shallow) + ' shallow), so the sea floor is unlikely to show.');
    if (rb) add('info', 'Sediment or red-brown bloom', 'Turbidity (z ' + num(x.z_red_mean, 1) + ') and the chlorophyll index (z up to ' + num(zc, 1) + ') are both up. This could be stirred-up sediment or a red-brown bloom such as a red tide, which also raises the red band, so it is not ruled out.');
    else add(sed ? 'fail' : 'pass', 'Sediment', sed ? 'Turbidity is also unusual (z ' + num(x.z_red_mean, 1) + ') with no matching chlorophyll rise: stirred-up sand or runoff may explain the colour.'
      : 'No matching rise in turbidity (z ' + num(x.z_red_mean, 1) + '), so sediment is unlikely.');
    if (rb) add('pass', 'Chlorophyll signal', 'Chlorophyll index up to ' + num(zc, 1) + ' standard deviations above normal (patch average ' + num((x.z_ndci_mean || 0) - (x.scene_shift || 0), 1) + '), together with turbidity.');
    else add(chl ? 'pass' : 'fail', 'Chlorophyll signal', chl ? 'Chlorophyll index up to ' + num(zc, 1) + ' standard deviations above normal, with a chlorophyll-type signal over ' + pct(chlShare) + ' of the patch.'
      : 'No clear chlorophyll-type signal (' + pct(chlShare) + ' of the patch).');
    add(fai ? 'pass' : 'info', 'Floating algae', fai ? 'Floating Algae Index also unusual (z ' + num(x.z_fai_max, 1) + '): algae may be gathering at the surface.'
      : 'Floating Algae Index normal (z ' + num(x.z_fai_max, 1) + '). Blooms below the surface do not show in this index, so this neither confirms nor rules one out.');
    add(repeats.length ? 'pass' : 'info', 'Seen here on other dates', repeats.length ? 'Also flagged within ' + REPEAT_KM + ' km on ' + esc(repeats.map(function (y) { return y.obs_date; }).filter(function (d, j, a) { return a.indexOf(d) === j; }).join(', ')) + '.'
      : 'Only seen on this date among the imported alerts. The console checks the previous and next pass.');
    var score = (chl ? 2 : rb ? 1 : 0) + (zc >= 2 * k ? 1 : 0) + (fai ? 1 : 0) + (repeats.length ? 1 : 0) + ((x.n_base_mean || 0) >= 15 ? 1 : 0);
    var level, head;
    if (against) { level = 'low'; head = 'Likely false alarm: ' + against.toLowerCase(); }
    else if (rb) { level = 'medium'; head = 'Possible red-brown bloom or sediment: check on site'; }
    else if (chl && score >= 5) { level = 'high'; head = 'Strong chlorophyll-type signal that repeats'; }
    else if (score >= 3) { level = 'medium'; head = chl ? 'Chlorophyll-type signal worth checking' : 'Unusual colour worth checking'; }
    else { level = 'low'; head = chl ? 'Weak chlorophyll-type signal' : 'Weak or unclear signal'; }
    return { level: level, score: score, max: 6, head: head, checks: checks, repeats: repeats, k: k, zc: zc };
  }
  function confPill(level) { var m = CONF[level]; return '<span class="pill conf-pill" data-tone="' + m[1] + '">' + ic(m[2]) + esc(m[0]) + '</span>'; }
  // Anomaly score bars: how far each index is from normal, with the alert threshold marked
  function meter(label, z, k) {
    var v = z === null || z === undefined || isNaN(z) ? null : Number(z), w = v === null ? 0 : Math.max(0, Math.min(1, v / (3 * k))) * 100;
    return '<div class="meter' + (v !== null && v >= k ? ' over' : '') + '"><span class="meter-label">' + esc(label) + '</span>' +
      '<span class="meter-bar" aria-hidden="true"><i style="width:' + w.toFixed(0) + '%"></i><b style="left:33.3%"></b></span>' +
      '<span class="meter-val">z ' + num(v, 1) + '</span></div>';
  }
  var CHECK_ICON = { pass: 'check_circle', fail: 'x_circle', info: 'info' };
  // From satellite to response: where this alert is in the workflow
  function journey(x, ctx) {
    var reps = ctx.reports[x.id] || [], inv = ctx.inv[x.id], smelly = reps.filter(function (r) { return r.odour && r.odour !== 'none'; }).length;
    var steps = [
      ['Detected', 'Satellite ' + x.obs_date, true],
      ['Reviewed', x.status === 'new' ? 'Not yet' : x.status === 'dismissed' ? 'Dismissed' : 'Done', x.status !== 'new'],
      ['Request sent', ctx.req[x.id] ? 'Link and QR ready' : 'Not yet', !!ctx.req[x.id]],
      ['Shore reports', reps.length ? reps.length + (reps.length === 1 ? ' report' : ' reports') + (smelly ? ', ' + smelly + ' with a smell' : '') : (ctx.req[x.id] ? 'Waiting' : 'Not yet'), reps.length > 0],
      ['Investigation', inv ? statusLabel(inv.status) + gasFlags(inv).map(function (g) { return ', ' + g[0].toLowerCase(); }).join('') : 'Not opened', !!inv],
      ['Lab result', inv && inv.lab_result ? (inv.status === 'resolved_bloom_confirmed' ? 'Bloom confirmed' : inv.status === 'resolved_no_issue' ? 'No bloom' : 'Recorded') : 'None yet', !!(inv && inv.lab_result)],
      ['Response', inv && inv.response ? (RESPONSE_LABEL[inv.response] || inv.response) : 'None yet', !!(inv && inv.response)]
    ];
    var current = -1;
    steps.forEach(function (s, i) { if (current === -1 && !s[2]) current = i; });
    if (x.status === 'dismissed') current = -1;
    return '<ol class="journey" aria-label="Progress from satellite to response">' + steps.map(function (s, i) {
      var cls = s[2] ? 'done' : i === current ? 'now' : 'todo';
      return '<li class="' + cls + '"><span class="j-dot" aria-hidden="true">' + (s[2] ? ic('check') : '') + '</span><span class="j-name">' + esc(s[0]) + '</span><span class="j-val">' + esc(s[1]) + '</span>' +
        '<span class="visually-hidden">' + (s[2] ? ' (done)' : i === current ? ' (next step)' : '') + '</span></li>';
    }).join('') + '</ol>';
  }

  // ---- Map of alerts and citizen reports (Leaflet + OpenStreetMap tiles, loaded in index.html)
  var amap = null, amapLayer = null;
  function drawMap(list, info, reports) {
    var box = document.getElementById('amap'); if (!box) return;
    if (!window.L) { box.innerHTML = '<p class="map-fallback">' + ic('map') + 'The map could not load. Check the internet connection and reload the page.</p>'; return; }
    if (!amap || amap.getContainer() !== box) {
      if (amap) { try { amap.remove(); } catch (e) { /* old map already gone */ } }
      amap = window.L.map(box, { scrollWheelZoom: false }).setView([24.35, 53.15], 9);
      window.L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '&copy; OpenStreetMap contributors' }).addTo(amap);
      amapLayer = window.L.layerGroup().addTo(amap);
      box.addEventListener('click', function (e) {
        var g = e.target.closest('[data-goto]'); if (!g) return;
        var card = document.querySelector('#alist [data-id="' + (window.CSS && CSS.escape ? CSS.escape(g.dataset.goto) : g.dataset.goto) + '"]');
        if (card) { card.scrollIntoView({ behavior: 'smooth', block: 'start' }); card.classList.add('flash'); setTimeout(function () { card.classList.remove('flash'); }, 1600); }
      });
    }
    amapLayer.clearLayers();
    var pts = [];
    if (state.mapReports) reports.forEach(function (r) {
      if (r.lat === null || r.lon === null || r.lat === undefined) return;
      window.L.circleMarker([r.lat, r.lon], { radius: 5, color: '#0A4A75', weight: 2, fillColor: '#FFFFFF', fillOpacity: 1 })
        .bindPopup('<b>Citizen report</b><br>' + esc(CAT[r.category] || r.category) + ' · ' + esc(fmt(r.created_at)) + (r.odour ? '<br>Smell: ' + esc(ODOUR[r.odour] || r.odour) : '') + (r.request_id ? '<br>Request ' + esc(r.request_id) : ''))
        .addTo(amapLayer);
    });
    list.forEach(function (x) {
      var a = info[x.id];
      window.L.circleMarker([x.lat, x.lon], { radius: 9, color: '#FFFFFF', weight: 2, fillColor: CONF_COLOR[a.level], fillOpacity: 0.95 })
        .bindPopup('<b>' + esc(x.id) + '</b><br>' + esc(x.obs_date) + ' · ' + esc(CONF[a.level][0]) + ' (' + a.score + '/' + a.max + ')<br>' + esc(a.head) +
          (a.repeats.length ? '<br>Also seen here: ' + esc(a.repeats.map(function (y) { return y.obs_date; }).filter(function (d, j, arr) { return arr.indexOf(d) === j; }).join(', ')) : '') +
          '<br><button type="button" class="link-btn" data-goto="' + esc(x.id) + '">Show details</button>')
        .addTo(amapLayer);
      pts.push([x.lat, x.lon]);
    });
    if (pts.length) amap.fitBounds(pts, { padding: [40, 40], maxZoom: 12 });
    setTimeout(function () { if (amap) amap.invalidateSize(); }, 50);
  }

  // Small CSV reader (quoted fields allowed)
  function parseCsv(text) {
    var rows = [], row = [], cell = '', q = false, i, c;
    text = text.replace(/^﻿/, '');
    for (i = 0; i < text.length; i++) {
      c = text[i];
      if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
      else if (c === '"') q = true;
      else if (c === ',') { row.push(cell); cell = ''; }
      else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
      else cell += c;
    }
    if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
    return rows.filter(function (r) { return r.length > 1 || (r[0] || '').trim() !== ''; });
  }
  function csvToAlerts(text) {
    var rows = parseCsv(text);
    if (rows.length < 2) throw new Error('The file has no data rows.');
    var head = rows[0].map(function (h) { return h.trim(); });
    if (head.indexOf('obs_date') === -1 && head.indexOf('date') !== -1) head[head.indexOf('date')] = 'obs_date';
    ['id', 'obs_date', 'lat', 'lon'].forEach(function (c) { if (head.indexOf(c) === -1) throw new Error('Missing column "' + c + '". Use the CSV from export_alerts_csv.js.'); });
    var out = [], skipped = 0;
    rows.slice(1).forEach(function (r) {
      var o = {};
      head.forEach(function (h, j) {
        var v = (r[j] === undefined ? '' : String(r[j])).trim();
        if (ALERT_NUM.indexOf(h) !== -1) o[h] = v === '' || isNaN(+v) ? null : +v;
        else if (ALERT_BOOL.indexOf(h) !== -1) o[h] = v === '' ? null : /^(true|1|t|yes)$/i.test(v);
        else if (ALERT_TEXT.indexOf(h) !== -1) o[h] = v === '' ? null : v;
      });
      if (o.obs_date) o.obs_date = String(o.obs_date).slice(0, 10);
      if (!o.id || !o.obs_date || o.lat === null || o.lon === null) { skipped++; return; }
      out.push(o);
    });
    return { rows: out, skipped: skipped };
  }

  async function alertsView() {
    main.innerHTML = '<h2>Satellite alerts</h2><p class="lead">Patches of unusual water colour found by the Earth Engine analysis, imported from its CSV export. Satellite evidence only: the second-pass check and the High/Medium/Low priority are in the satellite console.</p>' +
      '<details class="card import"' + (state.alertDate ? '' : ' open') + '><summary>' + ic('inbox') + 'Import alerts from Earth Engine</summary>' +
      '<ol class="steps-small"><li>In the Earth Engine Code Editor, run <b>export_alerts_csv</b> for a date and start the task.</li><li>Download the CSV from Google Drive (folder <b>coastwatch_exports</b>).</li><li>Choose it here. Importing the same date again updates the numbers and keeps your status and notes.</li></ol>' +
      '<label for="acsv">CSV file</label><input id="acsv" type="file" accept=".csv,text/csv">' +
      '<button type="button" class="btn" id="aimp">' + ic('satellite') + 'Import CSV</button><div id="amsg" aria-live="polite"></div></details>' +
      '<div class="filters"><div><label for="ad">Satellite date</label><select id="ad"><option value="">All dates</option></select></div>' +
      '<div><label for="ast">Status</label><select id="ast"><option value="">All</option>' + options(ALERT_STATUS, state.alertStatus) + '</select></div>' +
      '<div><label for="acf">Confidence</label><select id="acf"><option value="">All</option>' + ['high', 'medium', 'low'].map(function (c) { return '<option value="' + c + '"' + (c === state.alertConf ? ' selected' : '') + '>' + CONF[c][0] + '</option>'; }).join('') + '</select></div>' +
      '<div class="check-filter"><label><input type="checkbox" id="aseam"' + (state.hideSeam ? ' checked' : '') + '> Hide likely tile-seam patches</label></div></div>' +
      '<section class="card mapcard" aria-labelledby="amap-title"><div class="map-head"><h3 id="amap-title">Map of alerts</h3>' +
        '<ul class="legend"><li><i style="background:' + CONF_COLOR.high + '"></i>High</li><li><i style="background:' + CONF_COLOR.medium + '"></i>Medium</li><li><i style="background:' + CONF_COLOR.low + '"></i>Low</li><li><i class="rep"></i>Citizen report</li></ul>' +
        '<label class="map-toggle"><input type="checkbox" id="amapr"' + (state.mapReports ? ' checked' : '') + '> Show citizen reports</label></div>' +
        '<div id="amap" class="amap" role="region" aria-label="Map of satellite alerts and citizen reports"></div>' +
        '<p class="item-meta">Shows the alerts in the list below. Click a dot for details and its history at that spot.</p></section>' +
      '<div id="alist">' + loading() + '</div>';
    document.getElementById('aimp').onclick = importAlerts;
    document.getElementById('ad').onchange = function () { state.alertDate = this.value; loadAlerts(); };
    document.getElementById('ast').onchange = function () { state.alertStatus = this.value; loadAlerts(); };
    document.getElementById('acf').onchange = function () { state.alertConf = this.value; loadAlerts(); };
    document.getElementById('aseam').onchange = function () { state.hideSeam = this.checked; loadAlerts(); };
    document.getElementById('amapr').onchange = function () { state.mapReports = this.checked; loadAlerts(); };
    loadAlerts();
  }

  async function importAlerts() {
    var msg = document.getElementById('amsg'), f = document.getElementById('acsv').files[0];
    if (!f) { msg.innerHTML = err('Choose the CSV file first.'); return; }
    var parsed;
    try { parsed = csvToAlerts(await f.text()); } catch (e) { msg.innerHTML = err(e.message); return; }
    if (!parsed.rows.length) { msg.innerHTML = err('No usable rows: each row needs id, obs_date, lat and lon.'); return; }
    msg.innerHTML = loading();
    var now = new Date().toISOString();
    for (var i = 0; i < parsed.rows.length; i += 100) {
      var batch = parsed.rows.slice(i, i + 100).map(function (o) { o.updated_at = now; return o; });
      var r = await sb.from('alerts').upsert(batch, { onConflict: 'id' });
      if (r.error) { msg.innerHTML = err('Import stopped: ' + r.error.message); return; }
    }
    var dates = parsed.rows.map(function (o) { return o.obs_date; }).filter(function (d, j, a) { return a.indexOf(d) === j; });
    msg.innerHTML = ok('Imported ' + parsed.rows.length + (parsed.rows.length === 1 ? ' patch' : ' patches') + ' for ' + dates.join(', ') + (parsed.skipped ? ' (' + parsed.skipped + (parsed.skipped === 1 ? ' row' : ' rows') + ' skipped: missing id, date or position)' : ''));
    state.alertDate = dates.length === 1 ? dates[0] : '';
    loadAlerts();
  }

  async function loadAlerts() {
    var el = document.getElementById('alist'); if (!el) return;
    var all = await sb.from('alerts').select('*').order('obs_date', { ascending: false }).limit(1000);
    if (all.error) { el.innerHTML = err(all.error.message); return; }
    var reqs = await sb.from('verification_requests').select('id').limit(1000);
    var invs = await sb.from('investigations').select('*').order('updated_at', { ascending: false }).limit(1000);
    var reps = await sb.from('reports_with_request').select('*').order('created_at', { ascending: false }).limit(1000);
    var hasReq = {}, hasInv = {}, ctx = { req: hasReq, inv: {}, reports: {} };
    (reqs.data || []).forEach(function (x) { hasReq[x.id] = 1; });
    (invs.data || []).forEach(function (x) { hasInv[x.alert_id] = 1; if (!ctx.inv[x.alert_id]) ctx.inv[x.alert_id] = x; });   // newest investigation per alert
    (reps.data || []).forEach(function (x) { if (x.request_id) (ctx.reports[x.request_id] = ctx.reports[x.request_id] || []).push(x); });
    var info = {};
    all.data.forEach(function (x) { info[x.id] = assess(x, repeatsOf(x, all.data)); });

    // date list
    var dates = all.data.map(function (x) { return x.obs_date; }).filter(function (d, j, a) { return d && a.indexOf(d) === j; });
    if (state.alertDate && dates.indexOf(state.alertDate) === -1) state.alertDate = '';
    var sel = document.getElementById('ad');
    if (sel) sel.innerHTML = '<option value="">All dates</option>' + dates.map(function (d) {
      var n = all.data.filter(function (x) { return x.obs_date === d; }).length;
      return '<option value="' + esc(d) + '"' + (d === state.alertDate ? ' selected' : '') + '>' + esc(d) + ' (' + n + ')</option>';
    }).join('');

    var list = all.data.filter(function (x) {
      if (state.alertDate && x.obs_date !== state.alertDate) return false;
      if (state.alertStatus && x.status !== state.alertStatus) return false;
      if (state.hideSeam && x.near_seam && (x.area_km2 || 0) < 2) return false;
      if (state.alertConf && info[x.id].level !== state.alertConf) return false;
      return true;
    }).sort(function (a, b) {
      return (a.obs_date < b.obs_date ? 1 : a.obs_date > b.obs_date ? -1 : 0) || (CONF_RANK[info[a.id].level] - CONF_RANK[info[b.id].level]) ||
        (info[b.id].score - info[a.id].score) || ((b.z_ndci_max || 0) - (a.z_ndci_max || 0));
    });
    var hidden = all.data.filter(function (x) { return (!state.alertDate || x.obs_date === state.alertDate) && state.hideSeam && x.near_seam && (x.area_km2 || 0) < 2; }).length;

    if (!all.data.length) { el.innerHTML = empty('No alerts yet. Import a CSV from Earth Engine above.', 'satellite'); drawMap([], info, reps.data || []); return; }
    var counts = { high: 0, medium: 0, low: 0 };
    list.forEach(function (x) { counts[info[x.id].level]++; });
    el.innerHTML = '<p class="item-meta conf-summary">' + list.length + (list.length === 1 ? ' alert' : ' alerts') + ' shown: ' + counts.high + ' high, ' + counts.medium + ' medium, ' + counts.low + ' low confidence' +
        (hidden ? ' · ' + hidden + (hidden === 1 ? ' likely tile-seam patch' : ' likely tile-seam patches') + ' hidden' : '') + '.</p>' + (list.length ? list.map(function (x) {
      var a = info[x.id], nPass = a.checks.filter(function (c) { return c.s === 'pass'; }).length, nFail = a.checks.filter(function (c) { return c.s === 'fail'; }).length;
      return '<article class="card alert-card" data-id="' + esc(x.id) + '" data-conf="' + a.level + '"><div class="item-head"><span class="item-id">' + esc(x.id) + '</span> ' + pill(x.status) +
        (x.in_marawah ? ' ' + tag('Inside Marawah reserve', 'accent', 'shield') : '') +
        (x.dist_mirfa_km !== null && x.dist_mirfa_km <= 10 ? ' ' + tag('Within 10 km of Mirfa plant', 'accent', 'pin') : '') +
        (a.repeats.length ? ' ' + tag('Seen here on other dates', 'warning', 'clock') : '') + '</div>' +
        '<div class="item-meta">Satellite date ' + esc(x.obs_date) + ' · ' + num(x.lat, 4) + '°N, ' + num(x.lon, 4) + '°E · ' + num(x.area_km2, 2) + ' km² · ' + num(x.dist_mirfa_km, 1) + ' km from the Mirfa plant</div>' +
        journey(x, ctx) +
        '<div class="grid2"><div>' +
          '<div class="conf">' + confPill(a.level) + '<span class="conf-score">Evidence score <b>' + a.score + ' / ' + a.max + '</b></span><span class="conf-head">' + esc(a.head) + '</span></div>' +
          '<div class="meters">' + meter('Chlorophyll index (NDCI)', a.zc, a.k) + meter('Turbidity (red band)', x.z_red_mean, a.k) + meter('Floating Algae Index', x.z_fai_max, a.k) +
            '<p class="meter-key">Standard deviations from this spot\'s normal. The mark is the alert threshold (z ' + num(a.k, 0) + ').</p></div>' +
          '<div><span class="k">Likely type</span>' + esc(alertType(x)) + '</div>' +
          '<div><span class="k">Chlorophyll index</span>' + num(x.ndci_mean, 3) + ' vs normal ' + num(x.base_ndci_mean, 3) + '</div>' +
          '<details class="evid-box"><summary>Evidence checks: ' + nPass + ' for, ' + nFail + ' against</summary><ul class="evid">' +
            a.checks.map(function (c) { return '<li class="' + c.s + '">' + ic(CHECK_ICON[c.s]) + '<span><b>' + esc(c.t) + '.</b> ' + c.x + '</span></li>'; }).join('') + '</ul>' +
            '<p class="note note--info">' + ic('info') + '<span>Confidence is a rule-based score from these checks, not a probability. Only a lab result confirms a bloom. The console adds the previous/next-pass check and the final priority.</span></p></details>' +
          '<div class="actions"><button type="button" class="btn ghost" data-req="' + esc(x.id) + '">' + ic('qr') + 'Create request</button>' +
          '<button type="button" class="btn ghost" data-inv="' + esc(x.id) + '">' + ic('clipboard') + 'Open investigation</button>' +
          '<button type="button" class="btn ghost" data-see="' + esc(x.id) + '">' + ic('inbox') + 'Citizen reports</button>' +
          '<a class="btn ghost" href="' + esc(CONSOLE_URL) + '" target="_blank" rel="noopener" title="Pick ' + esc(x.obs_date) + ' in the console">' + ic('external') + 'Console</a></div>' +
        '</div><div class="review"><label>Review status<select class="st">' + options(ALERT_STATUS, x.status) + '</select></label>' +
        '<label>Staff notes<textarea class="nt">' + esc(x.staff_notes) + '</textarea></label><button type="button" class="btn save">' + ic('check') + 'Save</button><div class="msg" aria-live="polite"></div></div></div></article>';
    }).join('') : empty('No alerts match this filter.', 'satellite'));
    drawMap(list, info, reps.data || []);

    el.onclick = async function (e) {
      var b = e.target.closest('button'); if (!b) return;
      var x = all.data.filter(function (y) { return y.id === (b.dataset.req || b.dataset.inv || b.dataset.see || b.closest('[data-id]').getAttribute('data-id')); })[0];
      if (!x) return;
      if (b.dataset.req) {
        var q = '?req=' + encodeURIComponent(x.id) + '&lat=' + x.lat + '&lon=' + x.lon + '&date=' + x.obs_date;
        if (window.history && window.history.replaceState) window.history.replaceState(null, '', location.pathname + q);
        state.tab = 'requests'; show(); window.scrollTo(0, 0); return;
      }
      if (b.dataset.inv) { state.prefillInv = x.id; state.tab = 'investigations'; show(); window.scrollTo(0, 0); return; }
      if (b.dataset.see) { state.filterReq = x.id; state.filterStatus = ''; state.tab = 'reports'; show(); return; }
      if (b.classList.contains('save')) {
        var card = b.closest('[data-id]'), ns = card.querySelector('.st').value, notes = card.querySelector('.nt').value;
        var u = await sb.from('alerts').update({ status: ns, staff_notes: notes, updated_at: new Date().toISOString() }).eq('id', x.id);
        if (!u.error && x.status !== ns) await history('alert', x.id, x.status, ns, notes);
        card.querySelector('.msg').innerHTML = u.error ? err(u.error.message) : ok('Saved');
        if (!u.error) { var p = card.querySelector('.item-head .pill'); if (p) p.outerHTML = pill(ns); x.status = ns; x.staff_notes = notes; }
      }
    };
  }

  // ------------------------------------------------------------ requests
  async function requestsView() {
    var p = new URLSearchParams(location.search);
    main.innerHTML = '<h2>Verification requests · “Satellite asks you”</h2><p class="lead">Create a request from an anomaly/alerts from the Satellite alerts. Share the link or QR code (print it at the harbour, send it to local fishermen). Reports from that link appear under Citizen reports with this ID.</p>' +
      '<div class="card grid2"><div><label for="rid">Anomaly ID (from the Earth Engine App)</label><input id="rid" value="' + esc(p.get('req') || '') + '" placeholder="CW-20261206-24.188N53.378E">' +
      '<div class="grid2"><div><label for="rlat">Latitude</label><input id="rlat" inputmode="decimal" value="' + esc(p.get('lat') || '') + '"></div><div><label for="rlon">Longitude</label><input id="rlon" inputmode="decimal" value="' + esc(p.get('lon') || '') + '"></div></div>' +
      '<label for="rdate">Satellite observation date</label><input id="rdate" type="date" value="' + esc(p.get('date') || '') + '">' +
      '<label for="rctx">What should people check?</label><textarea id="rctx" placeholder="e.g. Is the water discoloured near the jetty? Any dead fish?"></textarea>' +
      '<button type="button" class="btn" id="rsave">' + ic('qr') + 'Create request</button><div id="rmsg" aria-live="polite"></div></div>' +
      '<div id="rqr"><div class="qr-empty">' + ic('qr') + '<p class="lead">The link and QR code appear here.</p></div></div></div><h3 class="view-title">Recent requests</h3><div id="rlist">' + loading() + '</div>';
    document.getElementById('rsave').onclick = async function () {
      var row = { id: val('rid'), lat: parseFloat(val('rlat')), lon: parseFloat(val('rlon')), obs_date: val('rdate') || null, context: val('rctx') || null, created_by: state.user.id };
      if (!row.id || isNaN(row.lat) || isNaN(row.lon)) { document.getElementById('rmsg').innerHTML = err('ID, latitude and longitude are required.'); return; }
      var r = await sb.from('verification_requests').upsert(row);
      if (r.error) { document.getElementById('rmsg').innerHTML = err(r.error.message); return; }
      await history('request', row.id, null, 'open', row.context);
      var moved = await promoteAlert(row.id, 'request_sent');
      document.getElementById('rmsg').innerHTML = ok(moved ? 'Request saved · alert marked “Request sent”' : 'Request saved');
      drawQr(row); loadRequests();
    };
    loadRequests();
  }
  function drawQr(row) {
    var link = requestLink(row), box = document.getElementById('rqr');
    box.innerHTML = '<label for="qrlink">Link for citizens</label><input id="qrlink" readonly value="' + esc(link) + '" onclick="this.select()">' +
      '<div class="share-row"><button type="button" class="btn ghost" id="qrcopy">' + ic('link') + '<span>Copy link</span></button>' +
      '<a class="btn ghost" id="qrwa" href="https://wa.me/?text=' + encodeURIComponent(shareText(link)) + '" target="_blank" rel="noopener">' + ic('send') + 'Share on WhatsApp</a></div>' +
      '<div class="qr" id="qrcode" role="img" aria-label="QR code for the citizen link of ' + esc(row.id) + '"></div>' +
      '<p class="note">' + ic('info') + '<span>WhatsApp opens with a ready message in Arabic and English; you choose who to send it to. Print the QR code for a harbour or beach.</span></p>';
    document.getElementById('qrcopy').onclick = function () {
      var btn = this, done = function () { btn.querySelector('span').textContent = 'Copied'; setTimeout(function () { btn.querySelector('span').textContent = 'Copy link'; }, 2000); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(link).then(done, function () { fallbackCopy(); });
      else fallbackCopy();
      function fallbackCopy() { var i = document.getElementById('qrlink'); i.select(); try { if (document.execCommand('copy')) done(); } catch (e) { /* the link stays selected for manual copy */ } }
    };
    if (window.QRCode) new window.QRCode(document.getElementById('qrcode'), { text: link, width: 180, height: 180 });
    else document.getElementById('qrcode').textContent = 'QR library not loaded';
  }
  // Message for WhatsApp: the same words the citizen page shows, Arabic first
  function shareText(link) {
    return 'القمر الصناعي يسألك: رصد القمر الصناعي تغيراً في لون المياه قرب هذا الموقع. هل يمكنك النظر وإرسال صورة؟\n' +
      'Satellite asks you: a satellite noticed a change in water colour near this spot. Could you take a look and send a photo?\n' + link;
  }
  async function loadRequests() {
    var r = await sb.from('verification_requests').select('*').order('created_at', { ascending: false }).limit(50);
    var el = document.getElementById('rlist'); if (!el) return;
    if (r.error) { el.innerHTML = err(r.error.message); return; }
    el.innerHTML = r.data.length ? r.data.map(function (x, i) {
      return '<article class="card"><div class="item-head"><span class="item-id">' + esc(x.id) + '</span> ' + pill(x.status) + '</div>' +
        '<div class="item-meta">' + x.lat + '°N, ' + x.lon + '°E · observed ' + (esc(x.obs_date) || '—') + ' · created ' + fmt(x.created_at) + '</div>' +
        (x.context ? '<div>' + esc(x.context) + '</div>' : '') +
        '<div class="actions"><button type="button" class="btn ghost" data-qr="' + i + '">' + ic('qr') + 'Show QR</button><button type="button" class="btn ghost" data-see="' + esc(x.id) + '">' + ic('inbox') + 'See reports</button>' +
        '<button type="button" class="btn ghost" data-close="' + esc(x.id) + '">' + (x.status === 'open' ? ic('check_circle') + 'Close' : ic('dot') + 'Re-open') + '</button></div></article>';
    }).join('') : empty('No requests yet.', 'satellite');
    el.onclick = async function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.qr) { drawQr(r.data[+b.dataset.qr]); window.scrollTo(0, 0); }
      if (b.dataset.see) { state.filterReq = b.dataset.see; state.tab = 'reports'; show(); }
      if (b.dataset.close) {
        var x = r.data.filter(function (y) { return y.id === b.dataset.close; })[0], ns = x.status === 'open' ? 'closed' : 'open';
        await sb.from('verification_requests').update({ status: ns }).eq('id', x.id); await history('request', x.id, x.status, ns); loadRequests();
      }
    };
  }

  // ------------------------------------------------------------ investigations
  async function investigationsView() {
    main.innerHTML = '<h2>Investigations</h2><p class="lead">Open an investigation for an anomaly ID, assign it, follow the field checklist and record findings. “Bloom confirmed” requires a laboratory result.</p>' +
      '<div class="card"><div class="grid2"><div><label for="iid">Anomaly ID</label><input id="iid" placeholder="CW-…"></div><div><label for="ias">Assign to</label><input id="ias" placeholder="Ranger / scientist name"></div></div>' +
      '<button type="button" class="btn" id="inew">' + ic('clipboard') + 'Open investigation</button><div id="imsg" aria-live="polite"></div></div><div id="ilist">' + loading() + '</div>';
    document.getElementById('inew').onclick = async function () {
      if (!val('iid')) { document.getElementById('imsg').innerHTML = err('Anomaly ID required.'); return; }
      var r = await sb.from('investigations').insert({ alert_id: val('iid'), assignee: val('ias') || null, created_by: state.user.id }).select().single();
      if (r.error) { document.getElementById('imsg').innerHTML = err(r.error.message); return; }
      await history('investigation', r.data.id, null, 'open', 'Opened for ' + r.data.alert_id);
      var moved = await promoteAlert(r.data.alert_id, 'investigating');
      document.getElementById('imsg').innerHTML = ok(moved ? 'Investigation opened · alert marked “Investigating”' : 'Investigation opened');
      loadInvestigations();
    };
    if (state.prefillInv) { document.getElementById('iid').value = state.prefillInv; state.prefillInv = ''; document.getElementById('ias').focus(); }
    loadInvestigations();
  }
  async function loadInvestigations() {
    var r = await sb.from('investigations').select('*').order('updated_at', { ascending: false }).limit(50);
    var h = await sb.from('status_history').select('*').eq('entity', 'investigation').order('at', { ascending: false }).limit(300);
    var el = document.getElementById('ilist'); if (!el) return;
    if (r.error) { el.innerHTML = err(r.error.message); return; }
    if (!r.data.length) { el.innerHTML = empty('No investigations yet.', 'clipboard'); return; }
    el.innerHTML = r.data.map(function (x) {
      var hist = (h.data || []).filter(function (y) { return y.entity_id === x.id; });
      return '<article class="card" data-id="' + x.id + '"><div class="item-head"><span class="item-id">' + esc(x.alert_id) + '</span> ' + pill(x.status) + '</div><div class="item-meta">Opened ' + fmt(x.created_at) + (x.assignee ? ' · assigned to ' + esc(x.assignee) : '') + '</div>' +
        '<div class="grid2"><div><label>Status<select class="st">' + options(INV_STATUS, x.status) + '</select></label>' +
        '<label>Assignee<input class="as" value="' + esc(x.assignee) + '"></label>' +
        '<label>Field findings<textarea class="fd">' + esc(x.findings) + '</textarea></label>' +
        '<label>Laboratory result (species / toxins)<textarea class="lb">' + esc(x.lab_result) + '</textarea></label>' +
        '<fieldset class="gas"><legend class="checks-title">Water and gas readings at the site</legend><div class="grid3">' +
          numIn('g-do', x.do_mgl, 'Dissolved oxygen (mg/L)') + numIn('g-nh3', x.nh3_mgl, 'Ammonia (mg/L)') + numIn('g-h2s', x.h2s_mgl, 'Hydrogen sulphide (mg/L)') + '</div>' +
          (gasFlags(x).length ? '<p class="gas-flags">' + gasFlags(x).map(function (g) { return tag(g[0], g[1], 'alert'); }).join(' ') + '</p>' : '') +
          '<p class="item-meta">Leave empty if not measured. Low oxygen, ammonia and hydrogen sulphide can follow a bloom as algae die and bacteria break them down. Below 2 mg/L oxygen is commonly treated as hypoxic.</p></fieldset>' +
        '<label>Response decided<select class="rs"><option value="">None yet</option>' + RESPONSE.map(function (s) { return '<option value="' + s + '"' + (s === x.response ? ' selected' : '') + '>' + esc(RESPONSE_LABEL[s]) + '</option>'; }).join('') + '</select></label>' +
        '<p class="note note--info">' + ic('info') + '<span>Records what the authority decided, for example ultrasonic treatment instead of a full field campaign. CoraNova never starts an action by itself.</span></p></div>' +
        '<fieldset class="checks"><legend class="checks-title">Field checklist</legend>' + CHECKLIST.map(function (c) {
          return '<label><input type="checkbox" data-c="' + c[0] + '"' + (x.checklist && x.checklist[c[0]] ? ' checked' : '') + '> ' + c[1] + '</label>';
        }).join('') + '</fieldset></div><div class="actions"><button type="button" class="btn save">' + ic('check') + 'Save</button><a class="btn ghost" href="#" data-see="' + esc(x.alert_id) + '">' + ic('inbox') + 'Citizen reports for this ID</a></div><div class="msg" aria-live="polite"></div>' +
        '<div class="history">' + (hist.length ? '<span class="history-title">Status history</span>' : '') + hist.map(function (y) { return fmt(y.at) + ' · ' + esc(statusLabel(y.old_status) || '—') + ' → ' + esc(statusLabel(y.new_status)) + (y.note ? ' · ' + esc(y.note) : ''); }).join('<br>') + '</div></article>';
    }).join('');
    el.onclick = async function (e) {
      var see = e.target.closest('[data-see]');
      if (see) { e.preventDefault(); state.filterReq = see.dataset.see; state.tab = 'reports'; show(); return; }
      var b = e.target.closest('.save'); if (!b) return;
      var card = b.closest('[data-id]'), id = card.getAttribute('data-id');
      var old = r.data.filter(function (x) { return x.id === id; })[0];
      var ns = card.querySelector('.st').value, lab = card.querySelector('.lb').value.trim();
      if (ns === 'resolved_bloom_confirmed' && !lab) { card.querySelector('.msg').innerHTML = err('A laboratory result is required to mark a bloom as confirmed.'); return; }
      var checklist = {};
      Array.prototype.forEach.call(card.querySelectorAll('[data-c]'), function (c) { checklist[c.getAttribute('data-c')] = c.checked; });
      var upd = { status: ns, assignee: card.querySelector('.as').value, findings: card.querySelector('.fd').value,
        lab_result: lab || null, checklist: checklist, response: card.querySelector('.rs').value || null, updated_at: new Date().toISOString() };
      [['g-do', 'do_mgl'], ['g-nh3', 'nh3_mgl'], ['g-h2s', 'h2s_mgl']].forEach(function (g) {
        var v = card.querySelector('.' + g[0]).value.trim(); upd[g[1]] = v === '' || isNaN(+v) || +v < 0 ? null : +v;
      });
      var u = await sb.from('investigations').update(upd).eq('id', id);
      // Database not updated yet (supabase/feedback_update.sql not run): save everything except the response
      if (u.error && /response|do_mgl|nh3_mgl|h2s_mgl/i.test(u.error.message || '')) {
        delete upd.response; GAS_COLS.forEach(function (c) { delete upd[c]; });
        u = await sb.from('investigations').update(upd).eq('id', id);
        if (!u.error) { card.querySelector('.msg').innerHTML = err('Saved, but the response and gas readings need supabase/feedback_update.sql to be run first.'); return; }
      }
      if (!u.error && old.status !== ns) await history('investigation', id, old.status, ns, card.querySelector('.fd').value.slice(0, 200));
      card.querySelector('.msg').innerHTML = u.error ? err(u.error.message) : ok('Saved');
      if (!u.error) loadInvestigations();
    };
  }

  boot();
})();