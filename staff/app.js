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
  var state = { tab: 'reports', user: null, filterReq: '', filterStatus: '', alertDate: '', alertStatus: '', hideSeam: true, prefillInv: '' };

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
    ['lab', 'Sample sent to laboratory for species ID / toxins']
  ];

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
  }

  function loginView() {
    main.innerHTML = '<div class="login card"><h2>Staff sign in</h2><p class="lead">For scientists and rangers. Citizens use the public reporting page.</p>' +
      '<label for="em">Email</label><input id="em" type="email" autocomplete="username" inputmode="email"><label for="pw">Password</label><input id="pw" type="password" autocomplete="current-password">' +
      '<div class="actions"><button type="button" class="btn" id="go">Sign in</button><button type="button" class="btn ghost" id="su">Create account</button></div><div id="msg" aria-live="polite"></div></div>';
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
    var list = document.getElementById('list');
    if (r.error) { list.innerHTML = err(r.error.message); return; }
    if (!r.data.length) { list.innerHTML = empty(state.filterReq || state.filterStatus ? 'No reports match this filter.' : 'No reports yet.'); return; }
    list.innerHTML = r.data.map(function (x) {
      return '<article class="card row" data-id="' + x.id + '">' +
        '<div class="thumb" id="t-' + x.id + '">' + (x.photo_path ? 'Loading photo…' : 'No photo') + '</div>' +
        '<div class="meta"><div class="meta-head">' + catLabel(x.category) + ' ' + pill(x.status) + '</div>' +
        '<div><span class="k">Received</span>' + fmt(x.created_at) + ' · ' + (x.lang === 'ar' ? 'Arabic' : x.lang === 'en' ? 'English' : esc(x.lang)) + '</div>' +
        '<div><span class="k">Location</span>' + (x.lat !== null ? x.lat.toFixed(5) + '°N, ' + x.lon.toFixed(5) + '°E ±' + Math.round(x.accuracy_m || 0) + ' m' : 'Not shared') + '</div>' +
        (x.request_id ? '<div><span class="k">Request</span>' + esc(x.request_id) + (x.dist_km !== null && x.dist_km !== undefined ? ' · ' + x.dist_km.toFixed(1) + ' km from requested point' : '') + '</div>' : '') +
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
        if (!u.error) { var p = card.querySelector('.pill'); if (p) p.outerHTML = pill(ns); }
        old.status = ns;
      };
    });
  }

  // ------------------------------------------------------------ satellite alerts
  // Patches from the Earth Engine analysis, imported from its CSV export. Satellite evidence only:
  // the second-pass check, the straight-strip test and the High/Medium/Low priority stay in the console.
  function num(v, d) { return v === null || v === undefined || isNaN(v) ? '—' : Number(v).toFixed(d); }
  function pct(v) { return v === null || v === undefined || isNaN(v) ? '—' : Math.round(v * 100) + '%'; }
  function alertType(x) {
    var k = x.z_threshold || 3, chl = x.chl_frac_mean || 0, shallow = x.shallow_mean || 0, sed = (x.z_red_mean || 0) >= k;
    if (x.near_seam && (x.area_km2 || 0) < 2) return 'Likely image artefact (tile seam)';
    if (shallow >= 0.5) return 'Shallow-water colour change (likely tide or sea floor)';
    if (sed && chl < 0.5) return 'Turbid water / sediment (no chlorophyll signal)';
    if (chl >= 0.5 && !sed) return 'Possible chlorophyll signal';
    return 'Observed water-colour anomaly';
  }
  function tag(text, tone, icon) { return '<span class="pill" data-tone="' + tone + '">' + ic(icon) + esc(text) + '</span>'; }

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
      '<div class="check-filter"><label><input type="checkbox" id="aseam"' + (state.hideSeam ? ' checked' : '') + '> Hide likely tile-seam patches</label></div></div>' +
      '<div id="alist">' + loading() + '</div>';
    document.getElementById('aimp').onclick = importAlerts;
    document.getElementById('ad').onchange = function () { state.alertDate = this.value; loadAlerts(); };
    document.getElementById('ast').onchange = function () { state.alertStatus = this.value; loadAlerts(); };
    document.getElementById('aseam').onchange = function () { state.hideSeam = this.checked; loadAlerts(); };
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
    var invs = await sb.from('investigations').select('alert_id').limit(1000);
    var hasReq = {}, hasInv = {};
    (reqs.data || []).forEach(function (x) { hasReq[x.id] = 1; });
    (invs.data || []).forEach(function (x) { hasInv[x.alert_id] = 1; });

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
      return true;
    }).sort(function (a, b) { return (a.obs_date < b.obs_date ? 1 : a.obs_date > b.obs_date ? -1 : 0) || ((b.z_ndci_max || 0) - (a.z_ndci_max || 0)); });
    var hidden = all.data.filter(function (x) { return (!state.alertDate || x.obs_date === state.alertDate) && state.hideSeam && x.near_seam && (x.area_km2 || 0) < 2; }).length;

    if (!all.data.length) { el.innerHTML = empty('No alerts yet. Import a CSV from Earth Engine above.', 'satellite'); return; }
    el.innerHTML = (hidden ? '<p class="item-meta">' + hidden + (hidden === 1 ? ' likely tile-seam patch' : ' likely tile-seam patches') + ' hidden.</p>' : '') + (list.length ? list.map(function (x) {
      var lowHistory = x.n_base_min !== null && x.n_base_min !== undefined && x.n_base_min < 8;
      return '<article class="card" data-id="' + esc(x.id) + '"><div class="item-head"><span class="item-id">' + esc(x.id) + '</span> ' + pill(x.status) +
        (x.in_marawah ? ' ' + tag('Inside Marawah reserve', 'accent', 'shield') : '') +
        (x.dist_mirfa_km !== null && x.dist_mirfa_km <= 10 ? ' ' + tag('Within 10 km of Mirfa plant', 'accent', 'pin') : '') +
        (hasReq[x.id] ? ' ' + tag('Request exists', 'info', 'qr') : '') + (hasInv[x.id] ? ' ' + tag('Investigation open', 'info', 'clipboard') : '') + '</div>' +
        '<div class="item-meta">Satellite date ' + esc(x.obs_date) + ' · ' + num(x.lat, 4) + '°N, ' + num(x.lon, 4) + '°E · ' + num(x.area_km2, 2) + ' km² · ' + num(x.dist_mirfa_km, 1) + ' km from the Mirfa plant</div>' +
        '<div class="grid2"><div>' +
          '<div><span class="k">Likely type</span>' + esc(alertType(x)) + '</div>' +
          '<div><span class="k">Chlorophyll index</span>' + num(x.ndci_mean, 3) + ' vs normal ' + num(x.base_ndci_mean, 3) + ' · z max ' + num(x.z_ndci_max, 1) + '</div>' +
          '<div><span class="k">Signal share</span>chlorophyll-type ' + pct(x.chl_frac_mean) + ' · shallow water ' + pct(x.shallow_mean) + ' · turbidity z ' + num(x.z_red_mean, 1) + '</div>' +
          '<div><span class="k">History</span>at least ' + num(x.n_base_min, 0) + ' past images (' + esc(x.baseline_years || '') + ')</div>' +
          (lowHistory ? '<p class="note">' + ic('alert') + '<span>Too little history for a reliable normal. The console rejects patches like this.</span></p>' : '') +
          '<p class="note note--info">' + ic('info') + '<span>Type is worked out from the exported statistics. Open the console for the second-pass check and the priority.</span></p>' +
          '<div class="actions"><button type="button" class="btn ghost" data-req="' + esc(x.id) + '">' + ic('qr') + 'Create request</button>' +
          '<button type="button" class="btn ghost" data-inv="' + esc(x.id) + '">' + ic('clipboard') + 'Open investigation</button>' +
          '<button type="button" class="btn ghost" data-see="' + esc(x.id) + '">' + ic('inbox') + 'Citizen reports</button>' +
          '<a class="btn ghost" href="' + esc(CONSOLE_URL) + '" target="_blank" rel="noopener" title="Pick ' + esc(x.obs_date) + ' in the console">' + ic('external') + 'Console</a></div>' +
        '</div><div class="review"><label>Review status<select class="st">' + options(ALERT_STATUS, x.status) + '</select></label>' +
        '<label>Staff notes<textarea class="nt">' + esc(x.staff_notes) + '</textarea></label><button type="button" class="btn save">' + ic('check') + 'Save</button><div class="msg" aria-live="polite"></div></div></div></article>';
    }).join('') : empty('No alerts match this filter.', 'satellite'));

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
      document.getElementById('rmsg').innerHTML = ok('Request saved');
      drawQr(row); loadRequests();
    };
    loadRequests();
  }
  function drawQr(row) {
    var link = requestLink(row), box = document.getElementById('rqr');
    box.innerHTML = '<label for="qrlink">Link for citizens</label><input id="qrlink" readonly value="' + esc(link) + '" onclick="this.select()"><div class="qr" id="qrcode" role="img" aria-label="QR code for the citizen link of ' + esc(row.id) + '"></div>' +
      '<p class="note">' + ic('info') + '<span>Delivery is manual (print, share, WhatsApp by hand). No automatic messaging is configured.</span></p>';
    if (window.QRCode) new window.QRCode(document.getElementById('qrcode'), { text: link, width: 180, height: 180 });
    else document.getElementById('qrcode').textContent = 'QR library not loaded';
  }
  async function loadRequests() {
    var r = await sb.from('verification_requests').select('*').order('created_at', { ascending: false }).limit(50);
    var el = document.getElementById('rlist');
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
      await history('investigation', r.data.id, null, 'open', 'Opened for ' + r.data.alert_id); loadInvestigations();
    };
    if (state.prefillInv) { document.getElementById('iid').value = state.prefillInv; state.prefillInv = ''; document.getElementById('ias').focus(); }
    loadInvestigations();
  }
  async function loadInvestigations() {
    var r = await sb.from('investigations').select('*').order('updated_at', { ascending: false }).limit(50);
    var h = await sb.from('status_history').select('*').eq('entity', 'investigation').order('at', { ascending: false }).limit(300);
    var el = document.getElementById('ilist');
    if (r.error) { el.innerHTML = err(r.error.message); return; }
    if (!r.data.length) { el.innerHTML = empty('No investigations yet.', 'clipboard'); return; }
    el.innerHTML = r.data.map(function (x) {
      var hist = (h.data || []).filter(function (y) { return y.entity_id === x.id; });
      return '<article class="card" data-id="' + x.id + '"><div class="item-head"><span class="item-id">' + esc(x.alert_id) + '</span> ' + pill(x.status) + '</div><div class="item-meta">Opened ' + fmt(x.created_at) + (x.assignee ? ' · assigned to ' + esc(x.assignee) : '') + '</div>' +
        '<div class="grid2"><div><label>Status<select class="st">' + options(INV_STATUS, x.status) + '</select></label>' +
        '<label>Assignee<input class="as" value="' + esc(x.assignee) + '"></label>' +
        '<label>Field findings<textarea class="fd">' + esc(x.findings) + '</textarea></label>' +
        '<label>Laboratory result (species / toxins)<textarea class="lb">' + esc(x.lab_result) + '</textarea></label></div>' +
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
      var u = await sb.from('investigations').update({ status: ns, assignee: card.querySelector('.as').value, findings: card.querySelector('.fd').value,
        lab_result: lab || null, checklist: checklist, updated_at: new Date().toISOString() }).eq('id', id);
      if (!u.error && old.status !== ns) await history('investigation', id, old.status, ns, card.querySelector('.fd').value.slice(0, 200));
      card.querySelector('.msg').innerHTML = u.error ? err(u.error.message) : ok('Saved');
      if (!u.error) loadInvestigations();
    };
  }

  boot();
})();