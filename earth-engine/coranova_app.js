/**
 * CoraNova – Earth Engine App (scientist & ranger console)
 * "From Space to Shore"
 *
 * Requires coranova_lib and coranova_science saved in the same repository.
 * Publish: Code Editor → Apps → New App → choose this script.
 *
 * Every number on screen is either an observation, a model output or a
 * calculated metric, and is labelled as such. Nothing is simulated.
 */
var CW = require('users/sanjithamhd/coranova:coranova_lib');
var SCI = require('users/sanjithamhd/coranova:coranova_science');
var C = CW.CONFIG, G = CW.geo;

// Set this to the public URL of the citizen page (citizen/index.html) once deployed.
// Patches smaller than this without a chlorophyll signal are always Low
var C_SMALL_KM2 = 0.5;

var CITIZEN_URL = 'https://coranova.vercel.app/citizen/';

// ---------------------------------------------------------------------------
// Style
// ---------------------------------------------------------------------------
var COL = { bg: '#07131D', surface: '#0C1D29', text: '#EDF5F4', muted: '#8CA4AC', teal: '#36C6C0', warn: '#E9B45C', crit: '#ED6868', sea: '#9BD9C9' };
var S = {
  panel: { width: '400px', padding: '12px 14px', backgroundColor: COL.bg },
  h1: { fontSize: '22px', fontWeight: 'bold', color: COL.text, backgroundColor: COL.bg, margin: '0 0 0 0' },
  tag: { fontSize: '12px', color: COL.teal, backgroundColor: COL.bg, margin: '2px 0 12px 0' },
  h2: { fontSize: '13px', fontWeight: 'bold', color: COL.teal, backgroundColor: COL.bg, margin: '14px 0 4px 0' },
  p: { fontSize: '12px', color: COL.text, backgroundColor: COL.bg, margin: '2px 0', whiteSpace: 'pre-wrap' },
  m: { fontSize: '11px', color: COL.muted, backgroundColor: COL.bg, margin: '2px 0', whiteSpace: 'pre-wrap' },
  badge: function (c) { return { fontSize: '10px', color: c, backgroundColor: COL.bg, border: '1px solid ' + c, padding: '1px 5px', margin: '2px 4px 2px 0' }; }
};
function L(text, style) { return ui.Label(text, style || S.p); }
function badge(text, colour) { return ui.Label(text, S.badge(colour)); }
var KIND = { obs: ['OBSERVATION', COL.sea], hist: ['HISTORICAL', COL.muted], model: ['MODEL OUTPUT', COL.warn], calc: ['CALCULATED', COL.teal] };
function kindRow(kind, text) {
  return ui.Panel([badge(KIND[kind][0], KIND[kind][1]), L(text, { fontSize: '12px', color: COL.text, backgroundColor: COL.bg, margin: '2px 0', whiteSpace: 'pre-wrap', maxWidth: '300px' })],
    ui.Panel.Layout.flow('horizontal', true), { backgroundColor: COL.bg });
}

// ---------------------------------------------------------------------------
// Maps: Normal (left) vs Observed (right)
// ---------------------------------------------------------------------------
var leftMap = ui.Map(), rightMap = ui.Map();
[leftMap, rightMap].forEach(function (m) {
  m.setOptions('SATELLITE');
  m.setControlVisibility({ layerList: true, zoomControl: true, mapTypeControl: false, fullscreenControl: false });
});
leftMap.setControlVisibility({ layerList: false }); // only the Observed map's layer list is shown
var linker = ui.Map.Linker([leftMap, rightMap]);
leftMap.add(ui.Label('NORMAL · seasonal median ' + C.BASELINE_START_YEAR + '–' + C.BASELINE_END_YEAR, { position: 'top-left', fontWeight: 'bold', fontSize: '12px' }));
var obsTitle = ui.Label('OBSERVED · choose a date', { position: 'top-right', fontWeight: 'bold', fontSize: '12px' });
rightMap.add(obsTitle);
var split = ui.SplitPanel({ firstPanel: leftMap, secondPanel: rightMap, wipe: true, style: { stretch: 'both' } });

rightMap.centerObject(G.AOI, 9);

var rgbVis = { min: 0.0, max: 0.18, gamma: 1.3 };
var zVis = { min: 3, max: 8, palette: ['#E9B45C', '#ED6868', '#B3261E'] };
var levelVis = { min: 1, max: 2, palette: ['#E9B45C', '#ED6868'] };

function addContextLayers(m) {
  m.addLayer(ee.Image().paint(G.AOI, 0, 2), { palette: [COL.teal] }, 'Study area', true);
  m.addLayer(ee.Image().paint(G.MARAWAH, 0, 2), { palette: ['#9BD9C9'] }, 'Marawah Marine Biosphere Reserve (WDPA)', true);
  m.addLayer(ee.Image().paint(G.YASAT, 0, 2), { palette: ['#7FB3D5'] }, 'Al Yasat protected area (WDPA)', false);
  m.addLayer(G.SEAGRASS.clip(G.AOI), { palette: ['#3BA55C'] }, 'Seagrass (Allen Coral Atlas, where mapped)', false);
  m.addLayer(ee.FeatureCollection([G.MIRFA_COMPLEX]).style({ color: '#FFFFFF', pointSize: 6, pointShape: 'square', fillColor: '#36C6C0' }), {}, 'Mirfa power & water complex (site, GEM)', true);
}

// ---------------------------------------------------------------------------
// Side panel
// ---------------------------------------------------------------------------
var panel = ui.Panel({ style: S.panel });
var header = ui.Panel([L('CORA NOVA', S.h1), L('FROM SPACE TO SHORE', S.tag),
  L('Mirfa–Marawah coastal region · Al Dhafra', S.m)], null, { backgroundColor: COL.bg });

var dateSelect = ui.Select({ placeholder: 'Loading Sentinel-2 dates…', style: { stretch: 'horizontal' } });
var monthBox = ui.Textbox({ placeholder: 'YYYY-MM e.g. 2025-11', style: { width: '170px', margin: '2px 4px 2px 0' } });
var monthBtn = ui.Button({ label: 'Load month', style: { margin: '2px 0' } });
var monthRow = ui.Panel([monthBox, monthBtn], ui.Panel.Layout.flow('horizontal'), { backgroundColor: COL.bg });
var zSlider = ui.Slider({ min: 2, max: 6, value: C.Z_THRESHOLD, step: 0.5, style: { stretch: 'horizontal' } });
var hideArtefacts = ui.Checkbox({ label: 'Hide likely image artefacts (tile seams, straight strips)', value: true,
  style: { fontSize: '11px', color: COL.text, backgroundColor: COL.bg }, onChange: function () { if (state.alerts.length) renderAlerts(); } });
var runBtn = ui.Button({ label: 'Analyse this date', style: { stretch: 'horizontal' } });
var statusLabel = L('', S.m);
var summaryPanel = ui.Panel(null, null, { backgroundColor: COL.bg });
var alertsPanel = ui.Panel(null, null, { backgroundColor: COL.bg });
var detailPanel = ui.Panel(null, null, { backgroundColor: COL.bg });
var sourcesPanel = ui.Panel(null, null, { backgroundColor: COL.bg });

var secDetect = L('1 · DETECT', S.h2), secAlerts = L('2 · VERIFY → 4 · PRIORITISE · anomalies', S.h2),
    secSelected = L('SELECTED', S.h2), secSources = L('DATA SOURCES', S.h2);
var tourBtn = ui.Button({ label: '▶ Take the tour (1 min)', style: { stretch: 'horizontal', margin: '0 0 8px 0' } });

panel.add(header)
  .add(tourBtn)
  .add(secDetect)
  .add(L('Sentinel-2 observation date (cloud % per granule):', S.m)).add(dateSelect)
  .add(L('Older dates: type a month and press Load month (Sentinel-2 L2A from 2017):', S.m)).add(monthRow)
  .add(L('Anomaly threshold (robust z-score):', S.m)).add(zSlider)
  .add(hideArtefacts)
  .add(runBtn).add(statusLabel)
  .add(summaryPanel)
  .add(secAlerts).add(alertsPanel)
  .add(secSelected).add(detailPanel)
  .add(secSources).add(sourcesPanel)
  .add(L('Method: docs/METHODOLOGY.md · All model outputs are indicative.', S.m));


// ---------------------------------------------------------------------------
// Guided tour: a small card on the map walks through the console step by step and outlines
// the control it is talking about (gold border). Close it at any time; nothing is changed.
// ---------------------------------------------------------------------------
var TOUR = [
  [null, 'Welcome to the CoraNova console',
    'This console looks at the whole Mirfa–Marawah coast in Sentinel-2 images and flags water whose colour is unusual for that place and season. This tour takes about a minute.'],
  [dateSelect, '1 · Choose a date',
    'Pick a Sentinel-2 observation date. The cloud percentage is shown for each date: clearer days give better results.'],
  [monthRow, 'Older dates',
    'Type a month (for example 2025-11) and press Load month to list dates back to 2017.'],
  [zSlider, 'How unusual counts as unusual',
    'The anomaly threshold is a robust z-score: how far the water is from its own 2021–2025 normal. 3 is the default; higher means fewer, stronger patches.'],
  [hideArtefacts, 'Hide image artefacts',
    'Tile seams and straight strips from the satellite are hidden by default, so they are not mistaken for blooms.'],
  [runBtn, 'Analyse this date',
    'Runs the comparison: clouds are removed first, then every water pixel is compared with the same spot and season in 2021–2025. The first run of a date can take a minute.'],
  [split, 'Normal and observed, side by side',
    'Left: the seasonal normal (median 2021–2025). Right: the chosen date. Drag the divider to compare; flagged patches are outlined on the map.'],
  [alertsPanel, '2–4 · Patches by priority',
    'Each patch is checked against the previous and next satellite pass and ranked with written reasons. Click a patch ID to see it.'],
  [detailPanel, 'Selected patch',
    'Evidence for the selected patch: the reasons, the likely type, nearby habitat and wind, scientist tools, and a “Satellite asks you” link to send to people on the shore.'],
  [sourcesPanel, 'Data sources',
    'Every dataset with how recent it is: Sentinel-2, ERA5 and GFS wind, sea temperature and the reserve boundary.'],
  [null, 'Early warning, not a diagnosis',
    'A flagged patch is a place worth checking. Only a laboratory test of a water sample can confirm a harmful algal bloom. Alerts can be exported to the CoraNova staff page.']
];
var tourStep = 0, tourMarked = null;
var tourTitle = ui.Label('', { fontSize: '14px', fontWeight: 'bold', color: '#0A4A75', margin: '2px 0 4px 0' });
var tourText = ui.Label('', { fontSize: '12px', color: '#10222E', whiteSpace: 'pre-wrap', margin: '0 0 6px 0' });
var tourCount = ui.Label('', { fontSize: '11px', color: '#A63F16', fontWeight: 'bold', margin: '0' });
var tourBack = ui.Button({ label: '‹ Back', style: { margin: '0 4px 0 0' } });
var tourNext = ui.Button({ label: 'Next ›', style: { margin: '0 4px 0 0' } });
var tourClose = ui.Button({ label: 'Close', style: { margin: '0' } });
var tourCard = ui.Panel([tourCount, tourTitle, tourText, ui.Panel([tourBack, tourNext, tourClose], ui.Panel.Layout.flow('horizontal'))],
  null, { position: 'bottom-right', width: '330px', padding: '10px 12px', backgroundColor: '#FFFFFF', border: '2px solid #E2A33B' });

function tourMark(w) {
  if (tourMarked) tourMarked.style().set('border', '0px solid #07131D');
  tourMarked = null;
  if (w && w !== split) { w.style().set('border', '2px solid #E2A33B'); tourMarked = w; }
}
function tourShow(n) {
  tourStep = Math.max(0, Math.min(TOUR.length - 1, n));
  var s = TOUR[tourStep], last = tourStep === TOUR.length - 1;
  tourCount.setValue((tourStep + 1) + ' of ' + TOUR.length);
  tourTitle.setValue(s[1]); tourText.setValue(s[2]);
  tourBack.style().set('shown', tourStep > 0);
  tourNext.setLabel(last ? 'Finish' : 'Next ›');
  tourMark(s[0]);
}
function tourEnd() { tourMark(null); rightMap.remove(tourCard); tourBtn.setDisabled(false); }
tourBack.onClick(function () { tourShow(tourStep - 1); });
tourNext.onClick(function () { if (tourStep === TOUR.length - 1) tourEnd(); else tourShow(tourStep + 1); });
tourClose.onClick(tourEnd);
tourBtn.onClick(function () { tourBtn.setDisabled(true); rightMap.add(tourCard); tourShow(0); });

ui.root.clear();
ui.root.add(panel);
ui.root.add(split);

// ---------------------------------------------------------------------------
// Observation dates (real availability, including cloudy ones)
// ---------------------------------------------------------------------------
var today = ee.Date(Date.now());
function loadDates(start, end, emptyMsg) {
  dateSelect.items().reset([]);
  dateSelect.setPlaceholder('Loading Sentinel-2 dates…');
  CW.observationDates(start, end).evaluate(function (fc, err) {
    if (err) { dateSelect.setPlaceholder('Error loading dates: ' + err); return; }
    var byDay = {};
    fc.features.forEach(function (f) {
      var d = f.properties.day, c = f.properties.cloud;
      if (!byDay[d]) byDay[d] = [];
      byDay[d].push(c);
    });
    var items = Object.keys(byDay).sort().reverse().map(function (d) {
      var cs = byDay[d], mean = cs.reduce(function (a, b) { return a + b; }, 0) / cs.length;
      return { label: d + '  ·  ' + cs.length + ' granule(s)  ·  cloud ' + mean.toFixed(0) + '%', value: d };
    });
    dateSelect.items().reset(items);
    dateSelect.setPlaceholder(items.length ? 'Choose a date' : emptyMsg);
    if (items.length) dateSelect.setValue(items[0].value, false);
  });
}
loadDates(today.advance(-120, 'day'), today.advance(1, 'day'), 'No Sentinel-2 data in the last 120 days');
monthBtn.onClick(function () {
  var v = (monthBox.getValue() || '').trim();
  if (!/^(20(1[7-9]|2\d))-(0[1-9]|1[0-2])$/.test(v)) { dateSelect.setPlaceholder('Type a month like 2025-11 (2017 or later)'); return; }
  var start = ee.Date(v + '-01');
  loadDates(start, start.advance(1, 'month'), 'No usable Sentinel-2 dates in ' + v);
});

// ---------------------------------------------------------------------------
// Data sources panel (live availability)
// ---------------------------------------------------------------------------
function sourceRow(name, detail, timeMs, err) {
  var when = err ? 'unavailable: ' + err : (timeMs ? 'latest ' + new Date(timeMs).toISOString().slice(0, 16).replace('T', ' ') + ' UTC' : 'no recent data');
  sourcesPanel.add(L('• ' + name, S.p));
  sourcesPanel.add(L('   ' + detail + '\n   ' + when, S.m));
}
CW.latestTime('COPERNICUS/S2_SR_HARMONIZED').evaluate(function (t, e) { sourceRow('Sentinel-2 L2A (ESA/Copernicus)', 'COPERNICUS/S2_SR_HARMONIZED · 10–20 m · ~5-day revisit', t, e); });
CW.latestTime('ECMWF/ERA5/HOURLY').evaluate(function (t, e) { sourceRow('ERA5 hourly 10 m wind (ECMWF/C3S)', 'ECMWF/ERA5/HOURLY · ~31 km · reanalysis, several days behind real time', t, e); });
CW.latestTime('NOAA/GFS0P25').evaluate(function (t, e) { sourceRow('GFS 10 m wind forecast (NOAA)', 'NOAA/GFS0P25 · 0.25° · runs every 6 h · MODEL OUTPUT', t, e); });
G.MARAWAH.size().evaluate(function (n, e) {
  sourceRow('Protected areas (UNEP-WCMC WDPA)', 'WCMC/WDPA/current/polygons · Marawah polygons found: ' + (e ? '?' : n) + (n === 0 ? ' → using FALLBACK window (not authoritative)' : ''), null, e);
});
G.SEAGRASS.clip(G.AOI).reduceRegion({ reducer: ee.Reducer.count(), geometry: G.AOI, scale: 100, maxPixels: 1e10, bestEffort: true })
  .evaluate(function (r, e) {
    var n = r && r.seagrass ? r.seagrass : 0;
    sourceRow('Seagrass (Allen Coral Atlas benthic v2.0)', 'ACA/reef_habitat/v2_0 class 14 · 5 m · ' + (n > 0 ? 'mapped in study area (' + n + ' samples at 100 m)' : 'NOT mapped in this study area → no habitat area is calculated'), null, e);
  });
sourcesPanel.add(L('• Ocean currents', S.p));
sourcesPanel.add(L(C.CURRENTS_ASSET ? '   Copernicus Marine (uploaded asset): ' + C.CURRENTS_ASSET
  : '   Not loaded. Earth Engine has no live surface-current data (HYCOM ended Sept 2024). Run ocean/fetch_currents_cmems.py and set CONFIG.CURRENTS_ASSET.', S.m));
sourcesPanel.add(L('• In-situ buoys / water samples', S.p));
sourcesPanel.add(L('   Not publicly available. Requested from EAD. Not shown.', S.m));

// ---------------------------------------------------------------------------
// Analysis
// ---------------------------------------------------------------------------
var state = { date: null, anom: null, cls: null, alerts: [], shift: 0 };

function clearMaps() {
  leftMap.layers().reset(); rightMap.layers().reset(); state.clusterLayer = null;
}

function run() {
  var dateStr = dateSelect.getValue();
  if (!dateStr) return;
  var k = zSlider.getValue();
  state.date = dateStr;
  statusLabel.setValue('Analysing ' + dateStr + ' against ' + C.BASELINE_START_YEAR + '–' + C.BASELINE_END_YEAR + ' (same season, same tile, same orbit)…');
  summaryPanel.clear(); alertsPanel.clear(); detailPanel.clear();
  clearMaps();
  obsTitle.setValue('OBSERVED · Sentinel-2 · ' + dateStr);

  var res = CW.analyseDate(dateStr);
  var anom = res.image;
  state.anom = anom;

  leftMap.addLayer(CW.normalColour(dateStr), rgbVis, 'Normal true colour (seasonal median)');
  rightMap.addLayer(res.observed, rgbVis, 'Observed true colour ' + dateStr);
  addContextLayers(leftMap); addContextLayers(rightMap);

  var per = res.perGranule;
  var cov = CW.coverage(anom);
  ee.Dictionary({
    cov: cov.get('valid_km2'), granules: res.granules.size(),
    tiles: per.aggregate_array('MGRS_TILE'), raw: per.aggregate_array('shift_ndci_raw'),
    used: per.aggregate_array('shift_ndci_used'), hist: per.aggregate_array('n_history_images')
  }).evaluate(function (r, err) {
    if (err) { statusLabel.setValue('Error: ' + err); return; }
    state.shift = 0;   // shifts are removed per granule inside the library
    var cls = CW.classify(anom, k, 0);
    state.cls = cls;
    rightMap.addLayer(anom.select('z_ndci').updateMask(cls.any), zVis, 'Anomaly magnitude (z, NDCI)', true);
    rightMap.addLayer(cls.level, levelVis, 'Classification (1 colour anomaly · 2 possible chlorophyll)', false);
    rightMap.addLayer(anom.select('n_base'), { min: C.MIN_BASELINE_OBS, max: 60, palette: ['#3a4a55', '#36C6C0'] }, 'Baseline observation count', false);

    summaryPanel.clear();
    summaryPanel.add(kindRow('obs', r.granules + ' Sentinel-2 granule(s) on ' + state.date));
    summaryPanel.add(kindRow('calc', 'Reliable water area analysed: ' + (r.cov ? r.cov.toFixed(0) : 0) + ' km²'));
    (r.tiles || []).forEach(function (tile, i) {
      var raw = r.raw[i], used = r.used[i];
      summaryPanel.add(kindRow('calc', 'Tile ' + tile + ': ' + (r.hist[i] || 0) + ' history images · median z ' +
        (raw === null || raw === undefined || raw === -999 ? 'n/a (no reliable water)' : raw.toFixed(2)) +
        (used ? ' → shift of ' + used.toFixed(2) + ' removed for this tile' : ' → no shift (within ±' + C.SCENE_SHIFT_LIMIT + ')')));
    });
    if (!r.cov) {
      summaryPanel.add(L('No reliable water pixels on this date (cloud, haze or too little history). Choose another date.', S.m));
      statusLabel.setValue('Done.');
      return;
    }
    loadClusters(anom, cls, k);
  });
}
runBtn.onClick(run);

function loadClusters(anom, cls, k) {
  statusLabel.setValue('Step 1/2 · Outlining anomalies…');
  // Step 1: outline anomalies and show them straight away
  CW.clusters(anom, cls, state.date).evaluate(function (out, err) {
    if (err) { statusLabel.setValue('Cluster error: ' + err); return; }
    var feats = out.features || [];
    state.alerts = feats.map(function (f) { return assess(f, null, null, k, true); });
    renderAlerts();
    if (!feats.length) { statusLabel.setValue('Done. No anomaly clusters on this date.'); return; }
    statusLabel.setValue('Step 2/2 · Checking the previous and next Sentinel-2 passes inside ' + feats.length + ' outline(s)…');
    checkPersistence(feats, k);
  });
}

// Step 2: persistence, computed only inside the outlines.
// Previous and next passes are separate requests; if Earth Engine runs out of memory,
// the clusters are retried in small batches.
function persistenceFor(feats, dateStr, k, done) {
  if (!dateStr) { done({}, null); return; }
  function fcOf(list) {
    return ee.FeatureCollection(list.map(function (f) { return ee.Feature(ee.Geometry(f.geometry), { id: f.properties.id }); }));
  }
  function toMap(out) {
    var m = {};
    (out.features || []).forEach(function (g) { m[g.properties.id] = { hit: g.properties.hit, seen: g.properties.seen }; });
    return m;
  }
  CW.persistence(fcOf(feats), dateStr, k).evaluate(function (out, err) {
    if (!err) { done(toMap(out), null); return; }
    // Fallback: batches of 8 clusters, one after another
    var size = 8, i = 0, all = {}, failed = 0;
    (function next() {
      if (i >= feats.length) { done(all, failed ? failed + ' batch(es) failed' : null); return; }
      var chunk = feats.slice(i, i + size); i += size;
      statusLabel.setValue('Step 2/2 · ' + dateStr + ': checking clusters ' + (i - size + 1) + '–' + Math.min(i, feats.length) + ' of ' + feats.length + '…');
      CW.persistence(fcOf(chunk), dateStr, k).evaluate(function (o, e) {
        if (e) failed++; else { var m = toMap(o); for (var key in m) all[key] = m[key]; }
        next();
      });
    })();
  });
}

function checkPersistence(feats, k) {
  var d = ee.Date(state.date), w = C.PERSISTENCE_WINDOW_DAYS;
  CW.observationDates(d.advance(-w, 'day'), d.advance(w + 1, 'day'))
    .filter(ee.Filter.neq('day', state.date)).aggregate_array('day').distinct().sort()
    .evaluate(function (days) {
      days = days || [];
      var before = days.filter(function (x) { return x < state.date; }).pop();
      var after = days.filter(function (x) { return x > state.date; })[0];
      statusLabel.setValue('Step 2/2 · Checking the previous pass (' + (before || 'none') + ')…');
      persistenceFor(feats, before, k, function (prev, e1) {
        statusLabel.setValue('Step 2/2 · Checking the next pass (' + (after || 'none') + ')…');
        persistenceFor(feats, after, k, function (nxt, e2) {
          state.alerts = feats.map(function (f) {
            var id = f.properties.id, a = prev[id], b = nxt[id];
            if (a) { f.properties.prev_hit = a.hit; f.properties.prev_seen = a.seen; }
            if (b) { f.properties.next_hit = b.hit; f.properties.next_seen = b.seen; }
            return assess(f, before, after, k, false);
          });
          renderAlerts();
          var note = (e1 || e2) ? ' Some persistence checks failed (' + [e1, e2].filter(Boolean).join('; ') + '); those clusters stay Unverified.' : '';
          statusLabel.setValue('Done. ' + state.alerts.length + ' anomaly cluster(s). Compared with ' + (before || 'no earlier pass') + ' and ' + (after || 'no later pass yet') + '.' + note);
        });
      });
    });
}

// ---------------------------------------------------------------------------
// Verification status and priority (transparent rules, no probabilities)
// ---------------------------------------------------------------------------
function assess(f, before, after, k, pending) {
  var p = f.properties, reasons = [], status;
  var zmax = (p.z_ndci_max || 0) - state.shift;
  var chlFrac = p.chl_frac_mean || 0, shallow = p.shallow_mean || 0;
  var sedLike = (p.z_red_mean || 0) >= k;
  // Red-brown blooms (e.g. red tides) raise the red band too, so turbidity alone must not rule them out:
  // when the chlorophyll index is also clearly up, the patch is kept for checking (same rule as staff/app.js).
  var redBrown = sedLike && zmax >= k && ((p.z_ndci_mean || 0) - state.shift) >= k / 2;
  var prevHit = p.prev_hit === 1, nextHit = p.next_hit === 1;
  var prevSeen = p.prev_seen === 1, nextSeen = p.next_seen === 1;

  // Classification (never "bloom" without evidence)
  var shape = SCI.shapeCheck(f.geometry, p.area_km2 || 0);
  var cls = 'Observed water-colour anomaly';
  var seam = p.near_seam === true && (p.area_km2 || 0) < 2;
  if (shape.artefact) cls = 'Likely image artefact (straight strip along the image grid)';
  else if (seam) cls = 'Likely image artefact (tile seam)';
  else if (shallow >= 0.5) cls = 'Shallow-water colour change (likely tide or sea floor)';
  else if (redBrown) cls = 'Possible red-brown bloom or sediment (check on site)';
  else if (sedLike && chlFrac < 0.5) cls = 'Turbid water / sediment (no chlorophyll signal)';
  else if (chlFrac >= 0.5 && !sedLike) cls = 'Possible elevated chlorophyll signal';
  if (cls === 'Possible elevated chlorophyll signal' && (prevHit || nextHit)) cls = 'Potential algal bloom (repeated chlorophyll signal)';

  // Status
  if ((p.n_base_min || 0) < C.MIN_BASELINE_OBS) {
    status = 'Rejected'; reasons.push('Insufficient history: some pixels have fewer than ' + C.MIN_BASELINE_OBS + ' past observations.');
  } else if (prevHit || nextHit) {
    status = 'Repeated observation';
    if (prevHit) reasons.push('Anomaly also present on ' + before + '.');
    if (nextHit) reasons.push('Anomaly also present on ' + after + '.');
  } else if (pending) {
    status = 'Unverified'; reasons.push('Persistence check on the previous/next pass is running…');
  } else {
    status = 'Unverified';
    if (before && prevSeen) reasons.push('Area was clearly observed on ' + before + ' with no anomaly (new or short-lived).');
    else if (before) reasons.push('Area not clearly observed on ' + before + ' (cloud/no data).');
    if (after && nextSeen) reasons.push('No anomaly on the following pass ' + after + ' → may have disappeared.');
    else if (!after) reasons.push('Awaiting the next Sentinel-2 pass.');
  }
  reasons.push('Cloud/haze pixels and a ' + C.CLOUD_BUFFER_M + ' m border were removed (Cloud Score+ ≥ ' + C.CS_PLUS_THRESHOLD + ', SCL).');
  reasons.push('Compared with the same Sentinel-2 tile and orbit history (same viewing angle), and pixels within ' + C.EDGE_BUFFER_M / 1000 + ' km of the swath edge removed.');
  reasons.push('Haze/glint shifts measured and removed separately for each satellite tile.');
  if (redBrown) reasons.push('Red-band (turbidity) and chlorophyll index both up → could be sediment or a red-brown bloom such as a red tide; not ruled out.');
  else if (sedLike) reasons.push('Red-band (turbidity) anomaly present → sediment may explain the colour change.');
  if (shallow >= 0.5) reasons.push('Mostly optically shallow water → the sea floor may affect the colour.');
  if (seam) reasons.push('Lies within ' + C.SEAM_HALF_WIDTH_M / 1000 + ' km of where two Sentinel-2 tiles meet. Each tile is compared with its own history, so small steps appear along the join.');
  if (shape.artefact) reasons.push('Shape: ' + shape.longSide.toFixed(1) + ' km long, ' + shape.aspect.toFixed(0) + '× longer than wide, aligned with the image grid → typical of a tile/swath seam, not of water.');
  reasons.push('Independent sensor check (Sentinel-3/Landsat) not implemented in v1. Citizen/field evidence is reviewed in the staff page.');

  // Priority (ordinal, explained). Location alone is never enough for High.
  var why = [], priority = 'Low';
  var nearMirfa = p.dist_mirfa_km !== undefined && p.dist_mirfa_km <= 10;
  var asset = p.in_marawah || nearMirfa;
  var chlSignal = cls.indexOf('Possible elevated chlorophyll') === 0 || cls.indexOf('Potential algal bloom') === 0 || cls.indexOf('Possible red-brown') === 0;
  var shallowCase = cls.indexOf('Shallow-water') === 0;
  var sedimentCase = cls.indexOf('Turbid water') === 0;
  var artefactCase = cls.indexOf('Likely image artefact') === 0;
  var wellSupported = (p.n_base_mean || 0) >= 15;
  if (status === 'Rejected') { priority = '—'; why.push('Rejected observations are not prioritised.'); }
  else {
    if (p.in_marawah) why.push('Inside Marawah Marine Biosphere Reserve (WDPA).');
    if (nearMirfa) why.push(p.dist_mirfa_km.toFixed(1) + ' km from the Mirfa power & water complex site.');
    if (status === 'Repeated observation') why.push('Seen on more than one date.');
    why.push(redBrown && cls.indexOf('red-brown') !== -1 ? 'Chlorophyll index and turbidity both up: possible red-brown bloom (or sediment). Check on site.'
             : chlSignal ? 'Chlorophyll-type signal (NDCI up, no matching turbidity, not optically shallow).'
                         : 'Colour change only: no clear chlorophyll signal (could be sediment or sea floor).');
    if (!wellSupported) why.push('Thin history: only ' + (p.n_base_mean || 0).toFixed(0) + ' past observations on average, so "normal" is uncertain.');
    why.push('Peak anomaly z = ' + zmax.toFixed(1) + ', mean z = ' + ((p.z_ndci_mean || 0) - state.shift).toFixed(1) + ', area ' + p.area_km2.toFixed(2) + ' km².');
    if (shallowCase) why.push('Mostly over optically shallow ground: tide level and sea floor change the colour between passes.');
    if (sedimentCase) why.push('Turbidity only: worth noting (dredging, runoff, wind-stirred sand) but not a bloom → Low.');
    if (artefactCase) why.push('Likely image artefact → Low. Check the next pass before acting.');
    var smallWeak = !chlSignal && (p.area_km2 || 0) < C_SMALL_KM2;
    if (smallWeak && !shallowCase && !sedimentCase && !artefactCase) why.push('Small (' + p.area_km2.toFixed(2) + ' km² < ' + C_SMALL_KM2 + ') and no chlorophyll signal → Low.');
    if (shallowCase || sedimentCase || artefactCase || smallWeak) priority = 'Low';
    else if (status === 'Repeated observation' && asset && chlSignal && wellSupported) priority = 'High';
    else if ((status === 'Repeated observation' && (chlSignal || asset)) || (chlSignal && asset)) priority = 'Medium';
    else priority = 'Low';
  }
  return { f: f, id: p.id, cls: cls, status: status, reasons: reasons, priority: priority, why: why, zmax: zmax };
}

var STATUS_COL = { 'Unverified': COL.warn, 'Repeated observation': COL.crit, 'Rejected': COL.muted };

function renderAlerts() {
  alertsPanel.clear();
  if (!state.alerts.length) { alertsPanel.add(L('No anomaly clusters on this date at z ≥ ' + zSlider.getValue() + '.', S.m)); return; }
  var nArte = state.alerts.filter(function (a) { return a.cls.indexOf('Likely image artefact') === 0; }).length;
  if (nArte) alertsPanel.add(L(nArte + ' likely image artefact(s) ' + (hideArtefacts.getValue() ? 'hidden (untick the box above to show them).' : 'shown.'), S.m));
  var order = { 'High': 0, 'Medium': 1, 'Low': 2, '—': 3 };
  state.alerts.sort(function (a, b) { return order[a.priority] - order[b.priority] || b.zmax - a.zmax; });
  var hide = hideArtefacts.getValue();
  function isArte(a) { return a.cls.indexOf('Likely image artefact') === 0; }
  state.alerts.forEach(function (a, i) {
    if (hide && isArte(a)) return;
    var row = ui.Panel([
      badge(a.priority, a.priority === 'High' ? COL.crit : a.priority === 'Medium' ? COL.warn : COL.muted),
      badge(a.status, STATUS_COL[a.status] || COL.muted),
      ui.Button({ label: a.id, onClick: function () { select(i); }, style: { fontSize: '11px', margin: '0' } })
    ], ui.Panel.Layout.flow('horizontal'), { backgroundColor: COL.bg });
    alertsPanel.add(row);
  });
  var fc = ee.FeatureCollection(state.alerts.filter(function (a) { return !(hide && isArte(a)); }).map(function (a) {
    return ee.Feature(ee.Geometry(a.f.geometry), { status: a.status });
  }));
  var styled = fc.map(function (f) {
    var c = ee.Dictionary({ 'Unverified': '#E9B45C', 'Repeated observation': '#ED6868', 'Rejected': '#8CA4AC' }).get(f.get('status'));
    return f.set('style', { color: c, width: 2, fillColor: '00000000' });
  });
  if (state.clusterLayer) rightMap.layers().remove(state.clusterLayer);
  state.clusterLayer = rightMap.addLayer(styled.style({ styleProperty: 'style' }), {}, 'Anomaly clusters (by verification status)');
}

// ---------------------------------------------------------------------------
// Detail panel: evidence, environment, request local verification
// ---------------------------------------------------------------------------
function select(i) {
  var a = state.alerts[i], p = a.f.properties;
  rightMap.centerObject(ee.Geometry(a.f.geometry), 12);
  detailPanel.clear();
  detailPanel.add(L(a.id, { fontSize: '14px', fontWeight: 'bold', color: COL.text, backgroundColor: COL.bg }));
  detailPanel.add(L(a.cls, { fontSize: '12px', color: COL.sea, backgroundColor: COL.bg }));
  detailPanel.add(L('Confirmed harmful algal bloom requires field sampling and lab analysis; this system never sets it automatically.', S.m));
  detailPanel.add(kindRow('obs', 'Observed NDCI ' + (p.ndci_mean || 0).toFixed(3) + ' vs seasonal median ' + (p.base_ndci_mean || 0).toFixed(3)));
  detailPanel.add(kindRow('calc', 'Peak z ' + a.zmax.toFixed(1) + ' · mean z ' + ((p.z_ndci_mean || 0) - state.shift).toFixed(1) + ' · area ' + p.area_km2.toFixed(2) + ' km²'));
  detailPanel.add(kindRow('hist', 'Baseline obs per pixel: min ' + (p.n_base_min || 0) + ', mean ' + (p.n_base_mean || 0).toFixed(0)));
  detailPanel.add(L('Verification: ' + a.status, S.h2));
  a.reasons.forEach(function (r) { detailPanel.add(L('• ' + r, S.m)); });
  detailPanel.add(L('Priority: ' + a.priority, S.h2));
  a.why.forEach(function (r) { detailPanel.add(L('• ' + r, S.m)); });

  // Environment (real model data)
  detailPanel.add(L('3 · OCEAN CONDITIONS', S.h2));
  var pt = ee.Geometry.Point([p.lon, p.lat]);
  var envBox = ui.Panel(null, null, { backgroundColor: COL.bg });
  detailPanel.add(envBox);
  envBox.add(L('Loading wind…', S.m));
  var obsTime = ee.Date(state.date).advance(7, 'hour').millis(); // Sentinel-2 overpass over the UAE is ~07:00 UTC
  ee.Dictionary({ era5: CW.era5Wind(pt, obsTime), gfs: CW.gfsForecast(pt) }).evaluate(function (r, err) {
    envBox.clear();
    if (err) { envBox.add(L('Wind data unavailable: ' + err, S.m)); return; }
    if (r.era5) {
      var u = r.era5.u_component_of_wind_10m, v = r.era5.v_component_of_wind_10m;
      envBox.add(kindRow('model', 'ERA5 wind at overpass: ' + speed(u, v) + ' m/s from ' + fromDir(u, v) + '° (reanalysis)'));
    } else {
      envBox.add(L('ERA5 not yet available for this date (reanalysis lags real time).', S.m));
    }
    if (r.gfs && r.gfs.features && r.gfs.features.length) {
      var run = new Date(r.gfs.features[0].properties.creation_time).toISOString().slice(0, 13).replace('T', ' ') + 'Z';
      envBox.add(L('GFS forecast (run ' + run + '):', S.m));
      r.gfs.features.sort(function (x, y) { return x.properties.forecast_hours - y.properties.forecast_hours; }).forEach(function (g) {
        var u2 = g.properties.u_component_of_wind_10m_above_ground, v2 = g.properties.v_component_of_wind_10m_above_ground;
        var h = g.properties.forecast_hours;
        var km = (speed(u2, v2) * C.WIND_DRIFT_FACTOR * 3.6 * 24).toFixed(1);
        envBox.add(kindRow('model', '+' + h + ' h: ' + speed(u2, v2) + ' m/s from ' + fromDir(u2, v2) + '° · indicative wind drift ≈ ' + km + ' km/day towards ' + ((fromDir(u2, v2) + 180) % 360) + '°'));
      });
      envBox.add(L('Indicative only: ' + (C.WIND_DRIFT_FACTOR * 100) + '% wind-drift rule, currents not included. Not a validated hydrodynamic forecast.', S.m));
    } else {
      envBox.add(L('GFS forecast unavailable.', S.m));
    }
    envBox.add(L(C.CURRENTS_ASSET ? 'Currents: see layer "Currents (Copernicus Marine)".' : 'Currents: not loaded (see ocean/README.md).', S.m));
  });

  // Scientist tools (on demand)
  addScienceTools(a, p);

  // Satellite asks you
  detailPanel.add(L('5 · ACT · SATELLITE ASKS YOU', S.h2));
  var link = CITIZEN_URL + '?req=' + encodeURIComponent(a.id) + '&lat=' + p.lat.toFixed(5) + '&lon=' + p.lon.toFixed(5) + '&date=' + state.date;
  detailPanel.add(L('Share this verification request (QR code is generated in the staff page):', S.m));
  detailPanel.add(ui.Label(link, { fontSize: '11px', color: COL.teal, backgroundColor: COL.bg }, link));
  detailPanel.add(L('Then record the investigation and review citizen photos in the staff page using ID ' + a.id + '.', S.m));
}

// ---------------------------------------------------------------------------
// 4 · Scientist tools: each runs only when its button is pressed
// ---------------------------------------------------------------------------
function toolButton(label, box, fn) {
  return ui.Button({ label: label, style: { margin: '2px 4px 2px 0', fontSize: '11px' }, onClick: function () { box.clear(); box.add(L('Working…', S.m)); fn(); } });
}
function addScienceTools(a, p) {
  detailPanel.add(L('4 · SCIENTIST TOOLS', S.h2));
  detailPanel.add(L('Each tool runs on demand for this cluster only.', S.m));
  var geom = ee.Geometry(a.f.geometry);
  var fpBox = ui.Panel(null, null, { backgroundColor: COL.bg });
  var habBox = ui.Panel(null, null, { backgroundColor: COL.bg });
  var sstBox = ui.Panel(null, null, { backgroundColor: COL.bg });
  var planBox = ui.Panel(null, null, { backgroundColor: COL.bg });
  var dateStr = state.date;

  var b1 = toolButton('Spectral fingerprint', fpBox, function () {
    SCI.spectralFingerprint(geom, dateStr).evaluate(function (fp, err) {
      fpBox.clear();
      if (err) { fpBox.add(L('Fingerprint unavailable: ' + err, S.m)); return; }
      var res = SCI.interpretFingerprint(fp, p.shallow_mean);
      fpBox.add(kindRow('calc', res.label));
      res.reasons.forEach(function (r) { fpBox.add(L('• ' + r, S.m)); });
      if (fp.cluster && fp.cluster.B4_mean !== null && fp.reference && fp.reference.B4_mean !== null) fpBox.add(SCI.fingerprintChart(fp));
      fpBox.add(L('Reading the chart: algae make a bump at 705 nm; sediment lifts the whole curve; floating material lifts 865 nm.', S.m));
    });
  });
  var b2 = toolButton('Habitat at risk', habBox, function () {
    SCI.habitatExposure(geom).evaluate(function (h, err) {
      habBox.clear();
      if (err) { habBox.add(L('Habitat check unavailable: ' + err, S.m)); return; }
      function v(o, k) { return o && o[k] ? o[k] : 0; }
      habBox.add(kindRow('hist', 'Allen Coral Atlas benthic map v2.0 (mapped habitat, not live condition)'));
      [['Seagrass', 'seagrass'], ['Coral/Algae', 'coral'], ['Microalgal mats', 'mats']].forEach(function (x) {
        habBox.add(kindRow('calc', x[0] + ': ' + v(h.inside, x[1]).toFixed(2) + ' km² inside · ' + v(h.km2, x[1]).toFixed(2) + ' km² within 2 km · ' + v(h.km5, x[1]).toFixed(2) + ' km² within 5 km'));
      });
      if (v(h.km5, 'seagrass') > 0) habBox.add(L('Seagrass is the food of dugongs; Marawah holds one of the largest dugong populations in the Gulf. Turbidity or a bloom over seagrass reduces light reaching it.', S.m));
      habBox.add(L('Habitat area does not change priority automatically. Use it to judge impact.', S.m));
    });
  });
  var b3 = toolButton('Sea temperature & heatwave', sstBox, function () {
    var pt = ee.Geometry.Point([p.lon, p.lat]);
    SCI.seaTemperature(pt, dateStr, 30).evaluate(function (rows, err) {
      sstBox.clear();
      if (err) { sstBox.add(L('Sea temperature unavailable: ' + err, S.m)); return; }
      var r = SCI.interpretSst(rows || []);
      if (!r.last) { sstBox.add(L('No OISST value: either the days are too recent (OISST lags ~2 weeks) or there is no open-water cell within 40 km.', S.m)); return; }
      sstBox.add(kindRow('obs', 'SST on ' + r.last.date + ': ' + r.last.sst.toFixed(1) + ' °C · normal ' + (r.last.mean !== null ? r.last.mean.toFixed(1) : 'n/a') + ' °C · anomaly ' + (r.last.mean !== null ? (r.last.sst - r.last.mean >= 0 ? '+' : '') + (r.last.sst - r.last.mean).toFixed(1) : 'n/a') + ' °C'));
      sstBox.add(kindRow('calc', r.ongoing ? 'MARINE HEATWAVE ONGOING: ' + r.current + ' days above the 90th percentile'
        : r.heatwave ? 'Marine heatwave in the last 30 days (longest run ' + r.longest + ' days)'
        : 'No marine heatwave in the last 30 days (longest run above 90th pct: ' + r.longest + ' days)'));
      sstBox.add(SCI.sstChart(r.rows));
      sstBox.add(L('Heatwave = at least 5 days above the 1991–2020 90th percentile for that day of year (Hobday et al. 2016). Warm, calm water favours blooms and stresses coral and seagrass. 0.25° grid: average of open-water cells within 40 km, not the lagoon itself.', S.m));
    });
  });
  var b4 = toolButton('Field sampling plan', planBox, function () {
    if (!state.anom || !state.cls) { planBox.clear(); planBox.add(L('Run the analysis first.', S.m)); return; }
    var plan = SCI.samplingPlan(geom, state.anom, state.cls.any, a.id, dateStr);
    plan.evaluate(function (fc, err) {
      planBox.clear();
      if (err) { planBox.add(L('Plan unavailable: ' + err, S.m)); return; }
      planBox.add(kindRow('calc', (fc.features || []).length + ' stations: inside the anomaly + a clean control'));
      (fc.features || []).forEach(function (g) {
        planBox.add(L(g.properties.role + ': ' + g.properties.lat + ' N, ' + g.properties.lon + ' E  ·  ' + g.properties.why, S.p));
      });
      planBox.add(L('At every station: ' + ((fc.features[0] || {}).properties || {}).protocol + '.', S.m));
      planBox.add(L('Sample near a Sentinel-2 overpass (~11:00 UAE time) so the satellite and the water sample match.', S.m));
      var named = plan.map(function (f) { return f.set('name', ee.String(f.get('role'))); });
      named.getDownloadURL('csv', ['cluster_id', 'satellite_date', 'role', 'lat', 'lon', 'why', 'protocol'], a.id + '_sampling_plan', function (url, e) {
        if (url) planBox.add(ui.Label('⬇ Download CSV (for the field sheet)', { fontSize: '12px', color: COL.teal, backgroundColor: COL.bg }, url));
      });
      named.getDownloadURL('kml', null, a.id + '_sampling_plan', function (url, e) {
        if (url) planBox.add(ui.Label('⬇ Download KML (opens in Google Earth / phone GPS apps)', { fontSize: '12px', color: COL.teal, backgroundColor: COL.bg }, url));
      });
      rightMap.addLayer(plan, { color: 'FFFFFF' }, 'Sampling stations ' + a.id);
    });
  });
  detailPanel.add(b1); detailPanel.add(fpBox);
  detailPanel.add(b2); detailPanel.add(habBox);
  detailPanel.add(b3); detailPanel.add(sstBox);
  detailPanel.add(b4); detailPanel.add(planBox);
}

function speed(u, v) { return Math.round(Math.sqrt(u * u + v * v) * 10) / 10; }
function fromDir(u, v) { return Math.round((Math.atan2(-u, -v) * 180 / Math.PI + 360) % 360); }

// ---------------------------------------------------------------------------
// Click inspector: why was this pixel flagged? + time series
// ---------------------------------------------------------------------------
rightMap.onClick(function (coords) {
  if (!state.anom) return;
  var pt = ee.Geometry.Point([coords.lon, coords.lat]);
  detailPanel.clear();
  detailPanel.add(L('Point ' + coords.lat.toFixed(4) + ' N, ' + coords.lon.toFixed(4) + ' E', { fontSize: '13px', fontWeight: 'bold', color: COL.text, backgroundColor: COL.bg }));
  var info = L('Reading pixel…', S.m);
  detailPanel.add(info);
  state.anom.reduceRegion(ee.Reducer.first(), pt, 20).evaluate(function (v) {
    if (!v || v.z_ndci === null || v.z_ndci === undefined) { info.setValue('No reliable value here (land, cloud, shallow-water mask or insufficient history).'); return; }
    info.setValue(
      'OBSERVED  NDCI ' + v.ndci.toFixed(3) + '   red ' + v.red.toFixed(4) + '   FAI ' + v.fai.toFixed(4) + '\n' +
      'NORMAL    NDCI ' + v.base_ndci.toFixed(3) + '   red ' + v.base_red.toFixed(4) + '   FAI ' + v.base_fai.toFixed(4) + '\n' +
      'z-scores  NDCI ' + (v.z_ndci - state.shift).toFixed(1) + '   red ' + v.z_red.toFixed(1) + '   FAI ' + v.z_fai.toFixed(1) + '\n' +
      'History: ' + v.n_base + ' past observations · water ' + (v.water_freq * 100).toFixed(0) + '% · ' + (v.shallow ? 'optically shallow' : 'not shallow'));
  });
  var series = CW.s2(pt).filterDate(ee.Date(state.date).advance(-2, 'year'), ee.Date(state.date).advance(1, 'day')).map(CW.prep).select('ndci');
  var chart = ui.Chart.image.series({ imageCollection: series, region: pt, reducer: ee.Reducer.first(), scale: 20 })
    .setChartType('ScatterChart')
    .setOptions({ title: 'NDCI at this point, last 2 years (cloud-masked)', legend: { position: 'none' }, pointSize: 3,
      hAxis: { title: 'Date' }, vAxis: { title: 'NDCI' }, colors: ['#36C6C0'] });
  detailPanel.add(chart);
  detailPanel.add(L('Gaps = cloud/haze-masked or no pass. Values mix overlapping tiles.', S.m));
});