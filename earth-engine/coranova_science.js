/**
 * CoastWatch – scientist tools (v2)
 *
 * On-demand analyses for one anomaly cluster. Each runs only when a scientist
 * presses its button, so the main analysis stays fast.
 *
 *  1. spectralFingerprint  – cluster vs nearby clean water, same image: algae, sediment,
 *                            floating material or unclear (MCI red-edge peak, NDCI, FAI).
 *  2. habitatExposure      – seagrass and coral/algae area within 2 km and 5 km
 *                            (Allen Coral Atlas benthic v2.0).
 *  3. seaTemperature       – NOAA OISST v2.1 daily SST for the 30 days to the date vs the
 *                            1991–2020 climatology; marine heatwave test (Hobday et al. 2016).
 *  4. samplingPlan         – peak, centre, random inside and one clean reference point,
 *                            with a field protocol; downloadable as CSV / KML.
 *
 * All thresholds are documented heuristics. Spectral shape cannot identify species;
 * only microscopy of a water sample can.
 */
var CW = require('users/sanjithamhd/coranova:coranova_lib');

var SCI = {
  CS_PLUS_THRESHOLD: 0.65,
  REF_INNER_M: 1000,         // clean-water reference ring around the cluster
  REF_OUTER_M: 3000,
  // Fingerprint thresholds (reflectance units, cluster minus reference)
  MCI_ALGAE: 0.0005,         // red-edge (705 nm) peak height rise
  NDCI_ALGAE: 0.02,
  RED_SEDIMENT: 0.003,       // broad brightening in visible bands
  NIR_FLOATING: 0.01,        // B8A rise → floating material / surface scum
  OISST_ID: 'NOAA/CDR/OISST/V2_1',
  CLIM_START: '1991-01-01', CLIM_END: '2021-01-01', CLIM_HALF_WINDOW: 5,
  MHW_MIN_DAYS: 5
};
exports.SCI = SCI;

var BANDS = ['B1', 'B2', 'B3', 'B4', 'B5', 'B6', 'B7', 'B8A'];
var WAVELENGTHS = [443, 490, 560, 665, 705, 740, 783, 865];
exports.BANDS = BANDS;
exports.WAVELENGTHS = WAVELENGTHS;

// Reflectance of clear water pixels on one date (all tiles mosaicked)
function waterReflectance(dateStr, region) {
  var d = ee.Date(dateStr);
  var col = CW.s2(region).filterDate(d, d.advance(1, 'day')).map(function (img) {
    var ok = img.select('cs_cdf').gte(SCI.CS_PLUS_THRESHOLD).and(img.select('SCL').eq(6));
    var r = img.select(BANDS).multiply(0.0001).updateMask(ok);
    var mci = r.expression('B5 - B4 - (B6 - B4) * (705 - 665) / (740 - 665)',
      { B4: r.select('B4'), B5: r.select('B5'), B6: r.select('B6') }).rename('mci');
    var ndci = r.normalizedDifference(['B5', 'B4']).rename('ndci');
    return r.addBands(mci).addBands(ndci);
  });
  return col.mosaic();
}

/** 1. Spectral fingerprint. Returns {cluster:{…}, reference:{…}} band means. */
function spectralFingerprint(geom, dateStr) {
  geom = ee.Geometry(geom);
  var ring = geom.buffer(SCI.REF_OUTER_M, 50).difference(geom.buffer(SCI.REF_INNER_M, 50), 50);
  var img = waterReflectance(dateStr, geom.buffer(SCI.REF_OUTER_M, 50));
  var red = ee.Reducer.mean().combine({ reducer2: ee.Reducer.count(), sharedInputs: true });
  var c = img.reduceRegion({ reducer: red, geometry: geom, scale: 20, maxPixels: 1e9, bestEffort: true, tileScale: 4 });
  var r = img.reduceRegion({ reducer: red, geometry: ring, scale: 20, maxPixels: 1e9, bestEffort: true, tileScale: 4 });
  return ee.Dictionary({ cluster: c, reference: r });
}
exports.spectralFingerprint = spectralFingerprint;

/** Client-side interpretation of the fingerprint (transparent rules). */
function interpretFingerprint(fp, shallowFrac) {
  var c = fp.cluster, r = fp.reference;
  if (!c || c.B4_mean === null || c.B4_mean === undefined || !r || r.B4_mean === null || r.B4_mean === undefined) {
    return { label: 'Not enough clear water pixels for a fingerprint', reasons: ['Cloud, glint or land in the cluster or its reference ring on this date.'] };
  }
  function d(b) { return (c[b + '_mean'] || 0) - (r[b + '_mean'] || 0); }
  var dMci = d('mci'), dNdci = d('ndci'), dNir = d('B8A');
  var visUp = d('B2') > 0 && d('B3') > 0 && d('B4') > SCI.RED_SEDIMENT;
  var reasons = [
    'Red-edge peak height (MCI) change: ' + (dMci * 1000).toFixed(2) + ' ×10⁻³ (algae threshold +' + (SCI.MCI_ALGAE * 1000).toFixed(1) + ')',
    'NDCI change: ' + dNdci.toFixed(3) + ' (algae threshold +' + SCI.NDCI_ALGAE + ')',
    'Red (665 nm) change: ' + (d('B4') * 1000).toFixed(2) + ' ×10⁻³ (sediment threshold +' + (SCI.RED_SEDIMENT * 1000).toFixed(1) + ')',
    'NIR (865 nm) change: ' + (dNir * 1000).toFixed(2) + ' ×10⁻³ (floating-material threshold +' + (SCI.NIR_FLOATING * 1000).toFixed(0) + ')',
    'Pixels: cluster ' + (c.B4_count || 0) + ', reference ring ' + (r.B4_count || 0) + ' (' + SCI.REF_INNER_M / 1000 + '–' + SCI.REF_OUTER_M / 1000 + ' km away, same image).'
  ];
  var label, dRed = d('B4'), dGreen = d('B3');
  var veryBright = dGreen > 0.05 && dNir > 0.03 && dNir > 0.5 * dRed;
  if (veryBright) {
    label = 'Very bright target (whole spectrum lifted: exposed sand bank, structure or vessel, foam, or a dense turbid plume)';
    reasons.push('Green rose by ' + (dGreen * 1000).toFixed(0) + ' ×10⁻³ and NIR by ' + (dNir * 1000).toFixed(0) + ' ×10⁻³: far brighter than normal water, so this is not floating algae.');
  }
  else if (dNir > SCI.NIR_FLOATING && dNir > 2 * Math.max(dRed, 0)) label = 'Floating-material-like (NIR rise: surface scum, Sargassum, oil or debris possible)';
  else if (dMci > SCI.MCI_ALGAE && dNdci > SCI.NDCI_ALGAE) label = 'Algae-like (red-edge peak at 705 nm, typical of high phytoplankton biomass)';
  else if (visUp) label = 'Sediment-like (broad brightening across blue–green–red, no red-edge peak)';
  else if ((shallowFrac || 0) >= 0.5) label = 'Bottom-influenced (optically shallow; sea floor dominates the colour)';
  else label = 'Unclear (differences too small to separate algae from sediment)';
  reasons.push('Spectral shape cannot identify species. Only microscopy of a water sample can.');
  return { label: label, reasons: reasons, dMci: dMci, dNdci: dNdci };
}
exports.interpretFingerprint = interpretFingerprint;

/** Chart: cluster vs reference spectrum. */
function fingerprintChart(fp) {
  var rows = BANDS.map(function (b, i) {
    return { c: [{ v: WAVELENGTHS[i] }, { v: fp.cluster[b + '_mean'] }, { v: fp.reference[b + '_mean'] }] };
  });
  var dt = { cols: [{ id: 'w', label: 'Wavelength (nm)', type: 'number' },
                    { id: 'c', label: 'Anomaly cluster', type: 'number' },
                    { id: 'r', label: 'Clean water nearby', type: 'number' }], rows: rows };
  return ui.Chart(dt, 'LineChart', {
    title: 'Water-leaving reflectance, same image (Sentinel-2 L2A)',
    hAxis: { title: 'Wavelength (nm)' }, vAxis: { title: 'Reflectance' },
    colors: ['#ED6868', '#36C6C0'], pointSize: 4, lineWidth: 2, legend: { position: 'bottom' }
  });
}
exports.fingerprintChart = fingerprintChart;

/** 2. Habitat exposure: km² of seagrass and coral/algae near the cluster. */
var BENTHIC = { 14: 'Seagrass', 15: 'Coral/Algae', 18: 'Microalgal mats' };
function habitatExposure(geom) {
  geom = ee.Geometry(geom);
  var benthic = CW.geo.ACA.select('benthic');
  var areaImg = ee.Image.cat([
    benthic.eq(14).rename('seagrass'), benthic.eq(15).rename('coral'), benthic.eq(18).rename('mats')
  ]).multiply(ee.Image.pixelArea()).divide(1e6);
  function within(m) {
    return areaImg.reduceRegion({ reducer: ee.Reducer.sum(), geometry: geom.buffer(m, 50), scale: 20,
                                  maxPixels: 1e10, bestEffort: true, tileScale: 4 });
  }
  return ee.Dictionary({ inside: within(1), km2: within(2000), km5: within(5000) });
}
exports.habitatExposure = habitatExposure;
exports.BENTHIC = BENTHIC;

/** 3. Sea surface temperature + marine heatwave test at a point. */
function seaTemperature(point, dateStr, days) {
  days = days || 30;
  var end = ee.Date(dateStr);
  var oisst = ee.ImageCollection(SCI.OISST_ID).select('sst');
  var clim = oisst.filterDate(SCI.CLIM_START, SCI.CLIM_END);
  var region = ee.Geometry(point).buffer(40000);   // 0.25° grid: coastal points need nearby open-water cells
  var list = ee.List.sequence(0, days - 1).map(function (i) {
    var d = end.advance(ee.Number(i).subtract(days - 1), 'day');
    var doy = d.getRelative('day', 'year').add(1);
    var win = clim.filter(ee.Filter.calendarRange(doy.subtract(SCI.CLIM_HALF_WINDOW).max(1),
                                                   doy.add(SCI.CLIM_HALF_WINDOW).min(366), 'day_of_year'));
    var stats = win.reduce(ee.Reducer.mean().combine({ reducer2: ee.Reducer.percentile([90]), sharedInputs: true }))
      .reduceRegion({ reducer: ee.Reducer.mean(), geometry: region, scale: 27830 });
    var obsImg = oisst.filterDate(d, d.advance(1, 'day')).first();
    var obs = ee.Algorithms.If(obsImg, ee.Image(obsImg).reduceRegion({ reducer: ee.Reducer.mean(), geometry: region, scale: 27830 }).get('sst'), null);
    return ee.Dictionary({ date: d.format('YYYY-MM-dd'), sst: obs, mean: stats.get('sst_mean'), p90: stats.get('sst_p90') });
  });
  return list;
}
exports.seaTemperature = seaTemperature;

/** Client side: OISST values are stored ×0.01 °C. Adds heatwave verdict. */
function interpretSst(rows) {
  var out = rows.map(function (r) {
    return { date: r.date, sst: r.sst === null || r.sst === undefined ? null : r.sst * 0.01,
             mean: r.mean === null || r.mean === undefined ? null : r.mean * 0.01,
             p90: r.p90 === null || r.p90 === undefined ? null : r.p90 * 0.01 };
  });
  var run = 0, longest = 0, current = 0;
  out.forEach(function (r) {
    if (r.sst !== null && r.p90 !== null && r.sst > r.p90) { run++; longest = Math.max(longest, run); }
    else run = 0;
  });
  current = run;
  var valid = out.filter(function (r) { return r.sst !== null; });
  var last = valid.length ? valid[valid.length - 1] : null;
  return { rows: out, longest: longest, current: current, last: last,
           heatwave: longest >= SCI.MHW_MIN_DAYS, ongoing: current >= SCI.MHW_MIN_DAYS };
}
exports.interpretSst = interpretSst;

function sstChart(rows) {
  var dt = { cols: [{ id: 'd', label: 'Date', type: 'string' },
                    { id: 's', label: 'Observed SST', type: 'number' },
                    { id: 'm', label: 'Normal (1991–2020 mean)', type: 'number' },
                    { id: 'p', label: 'Heatwave threshold (90th pct)', type: 'number' }],
             rows: rows.map(function (r) { return { c: [{ v: r.date.slice(5) }, { v: r.sst }, { v: r.mean }, { v: r.p90 }] }; }) };
  return ui.Chart(dt, 'LineChart', {
    title: 'Sea surface temperature (NOAA OISST v2.1, 0.25°)', vAxis: { title: '°C' },
    colors: ['#ED6868', '#8CA4AC', '#E9B45C'], lineWidth: 2, pointSize: 2, legend: { position: 'bottom' },
    hAxis: { slantedText: true, showTextEvery: 5 }
  });
}
exports.sstChart = sstChart;

/** 4. Field sampling plan: peak, centre, random inside, clean reference outside. */
function samplingPlan(geom, anom, anyMask, clusterId, dateStr) {
  geom = ee.Geometry(geom);
  var z = anom.select('z_ndci').max(anom.select('z_red')).max(anom.select('z_fai')).rename('z');
  var peak = z.addBands(ee.Image.pixelLonLat()).reduceRegion({
    reducer: ee.Reducer.max(3).setOutputs(['z', 'lon', 'lat']), geometry: geom, scale: 20, maxPixels: 1e9, bestEffort: true });
  var centre = geom.centroid(10);
  var inside = z.sample({ region: geom, scale: 20, numPixels: 200, seed: 7, geometries: true }).limit(1);
  var ring = geom.buffer(SCI.REF_OUTER_M, 50).difference(geom.buffer(SCI.REF_INNER_M, 50), 50);
  var clean = anom.select('z_ndci').updateMask(anyMask.unmask(0).not());
  var ref = clean.sample({ region: ring, scale: 30, numPixels: 300, seed: 11, geometries: true }).limit(1);

  var proto = 'Secchi depth; 1 L surface water in Lugol (phytoplankton ID/count); 250 mL for chl-a (GF/F filter, keep dark & cold); temperature, salinity, DO; photo of water colour; note dead fish/turtles/dugong';
  function pt(g, role, why) {
    var c = ee.Geometry(g).coordinates();
    return ee.Feature(ee.Geometry(g), {
      cluster_id: clusterId, satellite_date: dateStr, role: role, why: why,
      lat: ee.Number(c.get(1)).format('%.5f'), lon: ee.Number(c.get(0)).format('%.5f'), protocol: proto });
  }
  var feats = ee.List([
    ee.Algorithms.If(peak.get('lon'), pt(ee.Geometry.Point([peak.get('lon'), peak.get('lat')]), 'S1 peak', 'Strongest anomaly pixel'), null),
    pt(centre, 'S2 centre', 'Centre of the cluster'),
    ee.Algorithms.If(inside.size().gt(0), pt(ee.Feature(inside.first()).geometry(), 'S3 random inside', 'Unbiased point inside the cluster'), null),
    ee.Algorithms.If(ref.size().gt(0), pt(ee.Feature(ref.first()).geometry(), 'R1 reference', 'Normal water 1–3 km away, same day (control)'), null)
  ]).removeAll([null]);
  return ee.FeatureCollection(feats);
}
exports.samplingPlan = samplingPlan;

/** Artefact test on a cluster's GeoJSON geometry (client side, no server call). */
function shapeCheck(geojson, areaKm2) {
  var xs = [], ys = [];
  (function walk(c) { if (typeof c[0] === 'number') { xs.push(c[0]); ys.push(c[1]); } else c.forEach(walk); })(geojson.coordinates);
  if (!xs.length) return { artefact: false };
  var lat = (Math.min.apply(null, ys) + Math.max.apply(null, ys)) / 2;
  var w = (Math.max.apply(null, xs) - Math.min.apply(null, xs)) * 111.32 * Math.cos(lat * Math.PI / 180);
  var h = (Math.max.apply(null, ys) - Math.min.apply(null, ys)) * 110.57;
  var longSide = Math.max(w, h), shortSide = Math.max(Math.min(w, h), 0.12);
  var aspect = longSide / shortSide;
  var fill = areaKm2 / Math.max(w * h, 1e-6);
  var artefact = longSide >= 2 && aspect >= 5 && fill >= 0.15;
  return { artefact: artefact, aspect: aspect, longSide: longSide, fill: fill };
}
exports.shapeCheck = shapeCheck;