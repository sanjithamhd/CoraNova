/* PREVIEW ONLY: an in-browser stand-in for supabase-js v2, so citizen/ and staff/
   can be clicked through without a Supabase project. Never deploy this file.

   Supports what the two apps use:
     auth.getSession, auth.signInWithPassword, auth.signUp, auth.signOut
     from(table).select / insert / update / upsert / eq / order / limit / maybeSingle / single
     storage.from(bucket).upload / createSignedUrl
   To test error messages, run CORANOVA_MOCK.failNext = 'network' in the console before sending.
   Data is SAMPLE data (not real observations). It is kept in this browser's localStorage,
   so a report sent from preview/citizen.html shows up in preview/staff.html.
   Reset it with the "Reset sample data" button in the preview banner. */
(function () {
  'use strict';
  var DB_KEY = 'coranova.mockdb.v1', SIGNED_OUT_KEY = 'coranova.mock.signedOut';
  var DEMO_USER = { id: '00000000-0000-4000-8000-000000000001', email: 'ranger.demo@example.org' };

  function iso(s) { return new Date(s).toISOString(); }
  function uuid() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) { var r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); });
  }

  // ------------------------------------------------------------------ sample data
  function seed() {
    var REQ1 = 'CW-20261206-24.188N53.378E', REQ2 = 'CW-20261201-24.452N53.271E', REQ3 = 'CW-20261123-24.530N53.387E';
    return {
      staff: [{ user_id: DEMO_USER.id, name: 'Demo ranger (sample)' }],
      verification_requests: [
        { id: REQ1, lat: 24.188, lon: 53.378, obs_date: '2026-12-06', context: 'Is the water discoloured near the jetty? Any dead fish?', status: 'open', created_by: DEMO_USER.id, created_at: iso('2026-12-07T06:10:00Z') },
        { id: REQ2, lat: 24.452, lon: 53.271, obs_date: '2026-12-01', context: 'Check for brown or green water on the north side of the island.', status: 'open', created_by: DEMO_USER.id, created_at: iso('2026-12-02T05:40:00Z') },
        { id: REQ3, lat: 24.530, lon: 53.387, obs_date: '2026-11-23', context: 'Shallow reef edge east of the island: is the colour change sand or algae?', status: 'closed', created_by: DEMO_USER.id, created_at: iso('2026-11-24T07:05:00Z') }
      ],
      reports: [
        { id: 'a1b2c3d4-0001-4000-8000-000000000001', category: 'water_colour', description: 'مياه بنية مخضرة قرب الرصيف ورائحة خفيفة.', lat: 24.19021, lon: 53.37552, accuracy_m: 8, photo_path: 'sample/water_colour', request_id: REQ1, lang: 'ar', status: 'new', staff_notes: null, created_at: iso('2026-12-07T09:32:00Z') },
        { id: 'a1b2c3d4-0002-4000-8000-000000000002', category: 'dead_fish', description: 'Around 20 small dead fish washed up along about 100 metres of beach this morning, mostly near the rocks at the north end. The water close to the shore looked darker than usual and slightly brown. There was no oil smell. I did not touch anything. Two other fishermen said they saw the same thing yesterday evening further along the coast, but I could not check that myself.', lat: 24.30113, lon: 53.11208, accuracy_m: 15, photo_path: 'sample/dead_fish', request_id: null, lang: 'en', status: 'under_review', staff_notes: 'Asked the nearest ranger team to visit at low tide.', created_at: iso('2026-12-06T05:58:00Z') },
        { id: 'a1b2c3d4-0003-4000-8000-000000000003', category: 'litter', description: 'Plastic bottles and an old net on the beach after the wind.', lat: 24.41502, lon: 52.98471, accuracy_m: 20, photo_path: null, request_id: null, lang: 'en', status: 'not_relevant', staff_notes: 'Litter only, no link to the satellite signal. Passed to the beach clean-up team.', created_at: iso('2026-12-04T13:20:00Z') },
        { id: 'a1b2c3d4-0004-4000-8000-000000000004', category: 'water_colour', description: 'لون المياه أخضر داكن شمال الجزيرة.', lat: 24.45488, lon: 53.26831, accuracy_m: 6, photo_path: 'sample/water_colour_2', request_id: REQ2, lang: 'ar', status: 'supports_alert', staff_notes: 'Location matches the satellite patch. Field visit planned.', created_at: iso('2026-12-02T10:15:00Z') },
        { id: 'a1b2c3d4-0005-4000-8000-000000000005', category: 'marine_animal', description: null, lat: null, lon: null, accuracy_m: null, photo_path: null, request_id: null, lang: 'ar', status: 'new', staff_notes: null, created_at: iso('2026-12-08T16:45:00Z') }
      ],
      investigations: [
        { id: 'inv-0001', alert_id: REQ1, assignee: 'Ranger team A (sample)', status: 'under_investigation', findings: 'Discoloured patch about 200 m from the jetty. Water sample taken at the surface.', lab_result: null, checklist: { safety: true, photo: true, sample: true, clarity: true }, created_by: DEMO_USER.id, created_at: iso('2026-12-07T07:00:00Z'), updated_at: iso('2026-12-07T11:30:00Z') },
        { id: 'inv-0002', alert_id: REQ2, assignee: null, status: 'open', findings: null, lab_result: null, checklist: {}, created_by: DEMO_USER.id, created_at: iso('2026-12-02T08:00:00Z'), updated_at: iso('2026-12-02T08:00:00Z') },
        { id: 'inv-0003', alert_id: REQ3, assignee: 'Field scientist (sample)', status: 'resolved_no_issue', findings: 'Colour change explained by the shallow sandy bottom at low tide. No bloom indicators seen.', lab_result: null, checklist: { safety: true, photo: true, sample: true, clarity: true, do: true, ts: true, fauna: true, seagrass: true }, created_by: DEMO_USER.id, created_at: iso('2026-11-24T08:00:00Z'), updated_at: iso('2026-11-26T12:00:00Z') }
      ],
      status_history: [
        { id: 'h1', entity: 'investigation', entity_id: 'inv-0001', old_status: null, new_status: 'open', note: 'Opened for ' + REQ1, by_user: DEMO_USER.id, at: iso('2026-12-07T07:00:00Z') },
        { id: 'h2', entity: 'investigation', entity_id: 'inv-0001', old_status: 'open', new_status: 'under_investigation', note: 'Team on site at low tide.', by_user: DEMO_USER.id, at: iso('2026-12-07T09:10:00Z') },
        { id: 'h3', entity: 'investigation', entity_id: 'inv-0002', old_status: null, new_status: 'open', note: 'Opened for ' + REQ2, by_user: DEMO_USER.id, at: iso('2026-12-02T08:00:00Z') },
        { id: 'h4', entity: 'investigation', entity_id: 'inv-0003', old_status: null, new_status: 'open', note: 'Opened for ' + REQ3, by_user: DEMO_USER.id, at: iso('2026-11-24T08:00:00Z') },
        { id: 'h5', entity: 'investigation', entity_id: 'inv-0003', old_status: 'open', new_status: 'under_investigation', note: 'Field visit.', by_user: DEMO_USER.id, at: iso('2026-11-25T06:30:00Z') },
        { id: 'h6', entity: 'investigation', entity_id: 'inv-0003', old_status: 'under_investigation', new_status: 'resolved_no_issue', note: 'Sandy bottom at low tide; no bloom indicators.', by_user: DEMO_USER.id, at: iso('2026-11-26T12:00:00Z') },
        { id: 'h7', entity: 'report', entity_id: 'a1b2c3d4-0002-4000-8000-000000000002', old_status: 'new', new_status: 'under_review', note: null, by_user: DEMO_USER.id, at: iso('2026-12-06T07:00:00Z') }
      ],
      photos: {}
    };
  }

  function load() {
    try { var s = localStorage.getItem(DB_KEY); if (s) return JSON.parse(s); } catch (e) { /* ignore */ }
    var d = seed(); save(d); return d;
  }
  function save(d) {
    try { localStorage.setItem(DB_KEY, JSON.stringify(d)); return true; }
    catch (e) { console.warn('[mock-supabase] could not save to localStorage:', e && e.message); return false; }
  }
  var db = load();

  // Sample "photos": drawn placeholders, clearly labelled as not real
  var PHOTO_STYLE = {
    'sample/water_colour': ['#5f6b3a', '#8a8a4a', 'Sample image: water colour'],
    'sample/water_colour_2': ['#2f5a4a', '#4f7d5f', 'Sample image: water colour'],
    'sample/dead_fish': ['#6d7f86', '#b9c4c4', 'Sample image: shoreline']
  };
  function placeholder(path) {
    var s = PHOTO_STYLE[path] || ['#4a6b7c', '#9db3bd', 'Sample image'];
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfe0e8"/><stop offset=".45" stop-color="' + s[1] + '"/><stop offset="1" stop-color="' + s[0] + '"/></linearGradient></defs>' +
      '<rect width="400" height="300" fill="url(#g)"/><path d="M0 170c40-12 80-12 120 0s80 12 120 0 80-12 160 0" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="3"/>' +
      '<rect x="12" y="252" width="376" height="36" rx="6" fill="#10222E" fill-opacity=".75"/><text x="200" y="276" text-anchor="middle" font-family="Arial, sans-serif" font-size="16" fill="#fff">' + s[2] + ' (not a real photo)</text></svg>';
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  function distKm(a, b) {
    var R = 6371, dLat = (b.lat - a.lat) * Math.PI / 180, dLon = (b.lon - a.lon) * Math.PI / 180;
    var x = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(a.lat * Math.PI / 180) * Math.cos(b.lat * Math.PI / 180) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return 2 * R * Math.asin(Math.sqrt(x));
  }
  function clone(o) { return o === null || o === undefined ? o : JSON.parse(JSON.stringify(o)); }
  function rows(table) {
    if (table === 'reports_with_request') {
      return db.reports.map(function (r) {
        var q = r.request_id ? db.verification_requests.filter(function (v) { return v.id === r.request_id; })[0] : null;
        var o = clone(r);
        o.dist_km = (q && r.lat !== null && r.lon !== null) ? distKm({ lat: r.lat, lon: r.lon }, { lat: q.lat, lon: q.lon }) : null;
        return o;
      });
    }
    return db[table];
  }
  function defaults(table, r) {
    var now = new Date().toISOString();
    if (table === 'reports') return Object.assign({ id: uuid(), status: 'new', staff_notes: null, reviewed_by: null, reviewed_at: null, created_at: now }, r);
    if (table === 'investigations') return Object.assign({ id: uuid(), status: 'open', findings: null, lab_result: null, checklist: {}, created_at: now, updated_at: now }, r);
    if (table === 'verification_requests') return Object.assign({ status: 'open', created_at: now }, r);
    if (table === 'status_history') return Object.assign({ id: uuid(), at: now }, r);
    return Object.assign({}, r);
  }
  var WRITABLE = { reports: 1, investigations: 1, verification_requests: 1, status_history: 1, staff: 1 };

  // ------------------------------------------------------------------ query builder
  function Query(table) {
    this.table = table; this.op = 'select'; this.filters = []; this.sort = null; this.max = null;
    this.pick = null; this.payload = null; this.returning = false;
  }
  Query.prototype.select = function () { if (this.op === 'select') return this; this.returning = true; return this; };
  Query.prototype.insert = function (r) { this.op = 'insert'; this.payload = r; return this; };
  Query.prototype.update = function (o) { this.op = 'update'; this.payload = o; return this; };
  Query.prototype.upsert = function (r) { this.op = 'upsert'; this.payload = r; return this; };
  Query.prototype.eq = function (c, v) { this.filters.push([c, v]); return this; };
  Query.prototype.order = function (c, o) { this.sort = [c, !o || o.ascending !== false]; return this; };
  Query.prototype.limit = function (n) { this.max = n; return this; };
  Query.prototype.maybeSingle = function () { this.pick = 'maybe'; return this; };
  Query.prototype.single = function () { this.pick = 'one'; return this; };
  Query.prototype.then = function (ok, fail) {
    var self = this;
    return new Promise(function (resolve) { setTimeout(function () { resolve(self.run()); }, 150); }).then(ok, fail);
  };
  Query.prototype.match = function (r) { return this.filters.every(function (f) { return String(r[f[0]]) === String(f[1]); }); };
  Query.prototype.run = function () {
    var self = this, t = this.table, out;
    // Test hook: CORANOVA_MOCK.failNext = 'network' (or any message) makes the next write fail once
    if (this.op !== 'select' && window.CORANOVA_MOCK && window.CORANOVA_MOCK.failNext) {
      var f = window.CORANOVA_MOCK.failNext; window.CORANOVA_MOCK.failNext = null;
      return { data: null, error: { message: f === 'network' ? 'TypeError: Failed to fetch' : String(f) } };
    }
    var base = rows(t);
    if (!base) return { data: null, error: { message: 'relation "' + t + '" does not exist (mock)' } };
    if (this.op !== 'select' && !WRITABLE[t]) return { data: null, error: { message: 'cannot write to "' + t + '" (mock)' } };

    if (this.op === 'select') {
      out = base.filter(function (r) { return self.match(r); }).map(clone);
      if (this.sort) {
        var c = this.sort[0], asc = this.sort[1];
        out.sort(function (a, b) { var x = a[c], y = b[c]; if (x === y) return 0; if (x === null || x === undefined) return 1; if (y === null || y === undefined) return -1; return (x < y ? -1 : 1) * (asc ? 1 : -1); });
      }
      if (this.max) out = out.slice(0, this.max);
    } else if (this.op === 'insert') {
      var list = (Array.isArray(this.payload) ? this.payload : [this.payload]).map(function (r) { return defaults(t, r); });
      Array.prototype.push.apply(db[t], list);
      out = list.map(clone);
    } else if (this.op === 'upsert') {
      var r = this.payload, existing = db[t].filter(function (x) { return x.id === r.id; })[0];
      if (existing) { Object.assign(existing, r); out = [clone(existing)]; }
      else { var n = defaults(t, r); db[t].push(n); out = [clone(n)]; }
    } else if (this.op === 'update') {
      out = [];
      db[t].forEach(function (x) { if (self.match(x)) { Object.assign(x, self.payload); out.push(clone(x)); } });
    }
    if (this.op !== 'select') save(db);

    var returnsRows = this.op === 'select' || this.returning;
    if (!returnsRows) return { data: null, error: null };
    if (this.pick === 'one') return out.length === 1 ? { data: out[0], error: null } : { data: null, error: { message: 'JSON object requested, multiple (or no) rows returned (mock)' } };
    if (this.pick === 'maybe') return { data: out[0] || null, error: null };
    return { data: out, error: null };
  };

  // ------------------------------------------------------------------ auth
  function session() { return { access_token: 'mock', user: clone(DEMO_USER) }; }
  function signedOut() { try { return sessionStorage.getItem(SIGNED_OUT_KEY) === '1'; } catch (e) { return false; } }
  function setSignedOut(v) { try { if (v) sessionStorage.setItem(SIGNED_OUT_KEY, '1'); else sessionStorage.removeItem(SIGNED_OUT_KEY); } catch (e) { /* ignore */ } }
  function later(v) { return new Promise(function (r) { setTimeout(function () { r(v); }, 150); }); }
  var auth = {
    getSession: function () { return later({ data: { session: signedOut() ? null : session() }, error: null }); },
    signInWithPassword: function (c) {
      if (!c || !c.email || !c.password) return later({ data: { session: null, user: null }, error: { message: 'Enter an email and a password. In the preview any values work.' } });
      setSignedOut(false); return later({ data: { session: session(), user: clone(DEMO_USER) }, error: null });
    },
    signUp: function (c) {
      if (!c || !c.email || !c.password) return later({ data: { user: null }, error: { message: 'Enter an email and a password. In the preview any values work.' } });
      return later({ data: { user: { id: uuid(), email: c.email } }, error: null });
    },
    signOut: function () { setSignedOut(true); return later({ error: null }); }
  };

  // ------------------------------------------------------------------ storage
  function blobToDataUrl(b) {
    return new Promise(function (resolve) {
      try { var fr = new FileReader(); fr.onload = function () { resolve(fr.result); }; fr.onerror = function () { resolve(null); }; fr.readAsDataURL(b); }
      catch (e) { resolve(null); }
    });
  }
  var storage = {
    from: function () {
      return {
        upload: function (path, blob) {
          return blobToDataUrl(blob).then(function (url) {
            if (url) { db.photos[path] = url; if (!save(db)) { delete db.photos[path]; save(db); } }
            return later({ data: { path: path }, error: null });
          });
        },
        createSignedUrl: function (path) {
          return later({ data: { signedUrl: db.photos[path] || placeholder(path) }, error: null });
        }
      };
    }
  };

  window.supabase = {
    createClient: function () { return { auth: auth, storage: storage, from: function (t) { return new Query(t); } }; }
  };
  window.CORANOVA_MOCK = {
    failNext: null,
    reset: function () { try { localStorage.removeItem(DB_KEY); sessionStorage.removeItem(SIGNED_OUT_KEY); } catch (e) { /* ignore */ } location.reload(); }
  };
})();
