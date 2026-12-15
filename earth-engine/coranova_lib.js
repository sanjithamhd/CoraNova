/**
 * CoastWatch – shared Earth Engine library
 * Mirfa–Marawah coastal region, Al Dhafra, Abu Dhabi
 *
 * Save this file in your Earth Engine repository as:
 *   users/nizalia0206/coastwatch:coastwatch_lib
 * and load it from other scripts with:
 *   var CW = require('users/nizalia0206/coastwatch:coastwatch_lib');
 *
 * Everything here runs on real public datasets. Nothing is simulated.
 * See docs/METHODOLOGY.md for the maths and assumptions.
 */

// ---------------------------------------------------------------------------
// 1. Configuration (change values here, not inside the functions)
// ---------------------------------------------------------------------------
var CONFIG = {
  // Baseline: same season in previous years
  BASELINE_START_YEAR: 2021,       // 5 seasons of history keeps live analysis within Earth Engine's time limit
  BASELINE_END_YEAR: 2025,
  SEASON_HALF_WINDOW_DAYS: 21,     // ±21 days of day-of-year
  EXCLUDE_NEAR_TARGET_DAYS: 20,    // never use images this close to the target date in its own baseline
  MIN_BASELINE_OBS: 8,             // fewer valid past observations → no reliable baseline → pixel ignored
  MIN_WATER_FREQUENCY: 0.95,       // pixel must be water in ≥95% of past observations → excludes intertidal edges (tide artefacts)

  // Cloud / quality
  CS_PLUS_THRESHOLD: 0.65,         // Cloud Score+ cs_cdf below this = cloud/haze-affected
  CLOUD_BUFFER_M: 300,             // pixels within 300 m of cloud are rejected (cloud-edge artefacts)
  MAX_SCENE_CLOUD_PCT: 60,         // skip granules that are mostly cloud
  EDGE_BUFFER_M: 1000, COAST_BUFFER_M: 60,
  BRIGHT_GREEN: 0.12, BRIGHT_NIR: 0.06,  // green AND NIR above these = not water (sandbar, jetty, vessel, foam)
  SEAM_HALF_WIDTH_M: 2500,         // clusters within this distance of a granule's data edge are flagged as possible tile seams
              // pixels within 1 km of the swath/granule edge are rejected

  // Anomaly
  Z_THRESHOLD: 3.0,                // robust z-score threshold
  Z_FLOOR: { ndci: 0.01, red: 0.002, fai: 0.002 },   // minimum spread, avoids divide-by-zero in very stable pixels
  SCENE_SHIFT_LIMIT: 1.0,          // |median z over all water| above this → whole-scene shift (haze/atmosphere) suspected
  SHALLOW_GREEN_REFLECTANCE: 0.06, // seasonal median green reflectance above this → optically shallow (bottom may show)

  // Clusters
  MIN_CLUSTER_PIXELS: 6,           // at VECTOR_SCALE 120 m ≈ 8.6 ha
  VECTOR_SCALE: 120,               // m, scale used to outline anomalies (coarser = fits Earth Engine's live time limit)
  STATS_SCALE: 30,                 // m
  SUMMARY_SCALE: 300,              // m, scale for whole-area statistics (scene shift, coverage)
  MAX_CLUSTERS: 50,

  // Persistence
  PERSISTENCE_WINDOW_DAYS: 12,     // look for the previous/next Sentinel-2 date within this many days

  // Indicative wind drift (Predict stage)
  WIND_DRIFT_FACTOR: 0.03,         // 3% of 10 m wind: a common first approximation for surface drift. NOT a validated model.

  // Optional: Earth Engine table asset with currents exported by ocean/fetch_currents_cmems.py
  // Leave '' if not uploaded. Expected properties: u, v (m/s), time (ms).
  CURRENTS_ASSET: ''
};
exports.CONFIG = CONFIG;

// ---------------------------------------------------------------------------
// 2. Geography (authoritative sources only)
// ---------------------------------------------------------------------------
// Marawah Marine Biosphere Reserve and Al Yasat: World Database on Protected Areas (UNEP-WCMC), monthly.
var WDPA = ee.FeatureCollection('WCMC/WDPA/current/polygons').filter(ee.Filter.eq('ISO3', 'ARE'));
// Marawah Marine Biosphere Reserve from WDPA. In the Earth Engine copy, NAME is in Arabic:
// "محمية مروح البحرية للمحيط الحيوي" (two entries: Protected Area + UNESCO-MAB Biosphere Reserve;
// see protectedplanet.net/555637321). The ID field is not populated there, so we match on the name.
var MARAWAH = ee.FeatureCollection('WCMC/WDPA/current/polygons').filter(ee.Filter.or(
  ee.Filter.stringContains('NAME', 'مروح'),
  ee.Filter.stringContains('NAME', 'Marawah'),
  ee.Filter.stringContains('ORIG_NAME', 'مروح')));
var YASAT = WDPA.filter(ee.Filter.or(ee.Filter.stringContains('NAME', 'Yasat'), ee.Filter.stringContains('NAME', 'ياسات')));

// Mirfa power & water complex – plant site from Global Energy Monitor (gem.wiki, "exact" WGS84 24.121, 53.447).
// The seawater INTAKE location is not public, so we do not draw one.
var MIRFA_COMPLEX = ee.Feature(ee.Geometry.Point([53.447, 24.121]), {
  name: 'Mirfa power & water complex (plant site)',
  source: 'Global Energy Monitor – gem.wiki/Mirfa_Independent_Water_and_Power_Project',
  note: 'Seawater intake location not publicly available; not shown.'
});

// Fallback window used only if WDPA returns nothing. Flagged as non-authoritative in the App.
var FALLBACK_AOI = ee.Geometry.Rectangle([52.65, 23.95, 53.75, 24.80]);

// Study area = bounding box of the Marawah reserve (WDPA) + 20 km around the Mirfa complex.
// Simplified reserve outline (≈500 m) for calculations; the full WDPA polygon is only drawn on the map.
var MARAWAH_SIMPLE = MARAWAH.geometry().simplify(500);
var AOI = ee.Geometry(ee.Algorithms.If(
  MARAWAH.size().gt(0),
  MARAWAH_SIMPLE.bounds(500).union(MIRFA_COMPLEX.geometry().buffer(20000).bounds(500), 500).bounds(500),
  FALLBACK_AOI
));

// Allen Coral Atlas benthic map (class 14 = seagrass dominant). Coverage of this area is checked at runtime.
var ACA = ee.Image('ACA/reef_habitat/v2_0');
var SEAGRASS = ACA.select('benthic').eq(14).selfMask().rename('seagrass');

exports.geo = {
  WDPA: WDPA, MARAWAH: MARAWAH, MARAWAH_SIMPLE: MARAWAH_SIMPLE, YASAT: YASAT, MIRFA_COMPLEX: MIRFA_COMPLEX,
  AOI: AOI, FALLBACK_AOI: FALLBACK_AOI, ACA: ACA, SEAGRASS: SEAGRASS
};

// ---------------------------------------------------------------------------
// 3. Sentinel-2 loading and per-image preparation
// ---------------------------------------------------------------------------
var S2_ID = 'COPERNICUS/S2_SR_HARMONIZED';
var CSP_ID = 'GOOGLE/CLOUD_SCORE_PLUS/V1/S2_HARMONIZED';

/** Raw Sentinel-2 SR collection with Cloud Score+ linked in. */
function s2(region) {
  return ee.ImageCollection(S2_ID)
    .filterBounds(region || AOI)
    .filter(ee.Filter.lt('CLOUDY_PIXEL_PERCENTAGE', CONFIG.MAX_SCENE_CLOUD_PCT))
    .linkCollection(ee.ImageCollection(CSP_ID), ['cs_cdf']);
}
exports.s2 = s2;

/** Cloud / haze / shadow mask including a safety buffer. 1 = usable. */
function qualityMask(img) {
  var scl = img.select('SCL');
  var bad = img.select('cs_cdf').lt(CONFIG.CS_PLUS_THRESHOLD)
    .or(scl.eq(3))   // cloud shadow
    .or(scl.eq(8))   // cloud medium probability
    .or(scl.eq(9))   // cloud high probability
    .or(scl.eq(10))  // thin cirrus
    .or(scl.eq(11)); // snow/ice (should not occur; treated as invalid)
  var nearBad = bad.focalMax({ radius: CONFIG.CLOUD_BUFFER_M, units: 'meters' });
  return nearBad.not();
}

/**
 * Prepare one Sentinel-2 image for water-colour analysis.
 * Bands returned:
 *   ndci  – Normalized Difference Chlorophyll Index (B5−B4)/(B5+B4)  [Mishra & Mishra 2012]
 *   red   – B4 reflectance, proxy for suspended sediment / turbidity
 *   fai   – Floating Algae Index with B4, B8A, B11 [Hu 2009 adapted to S2]
 *   green – B3 reflectance (used for the optically-shallow flag)
 *   water – 1 if SCL = water (masked only by quality), for water-frequency statistics
 */
function prep(img, coast) {
  var ok = qualityMask(img);
  var r = img.select(['B2', 'B3', 'B4', 'B5', 'B8A', 'B11']).multiply(0.0001);
  var physical = r.select('B2').gt(0).and(r.select('B4').gt(0)).and(r.select('B5').gt(0))
    .and(r.select('B3').lt(0.3))                     // reject saturated / non-physical values
    .and(r.select('B3').gt(CONFIG.BRIGHT_GREEN).and(r.select('B8A').gt(CONFIG.BRIGHT_NIR)).not()); // bright non-water targets
  var waterNow = img.select('SCL').eq(6);
  var valid = ok.and(physical);
  // Ignore pixels within EDGE_BUFFER_M of the edge of the satellite's view (swath/granule edge artefacts).
  // Uses the image footprint polygon (fast) rather than a pixel filter.
  var inside = img.geometry().buffer(-CONFIG.EDGE_BUFFER_M, 200);

  var ndci = r.normalizedDifference(['B5', 'B4']).rename('ndci');
  var fai = r.select('B8A').subtract(
    r.select('B4').add(r.select('B11').subtract(r.select('B4')).multiply((865 - 665) / (1610 - 665)))
  ).rename('fai');

  // Target date only (coast === true): drop water pixels within COAST_BUFFER_M of land (beach/shoreline mixed pixels).
  // Forced to the native 20 m grid; otherwise Earth Engine would run it at the coarse working scale where it has no effect.
  var awayFromLand = coast === true
    ? waterNow.focalMin({ radius: CONFIG.COAST_BUFFER_M, units: 'meters' }).reproject({ crs: img.select('SCL').projection() })
    : ee.Image(1);
  var optics = ee.Image.cat([ndci, r.select('B4').rename('red'), fai, r.select('B3').rename('green')])
    .updateMask(valid.and(waterNow).and(awayFromLand)).clip(inside);
  var water = waterNow.rename('water').toFloat().updateMask(valid).clip(inside);

  // copyProperties returns ee.Element, so cast back to ee.Image
  return ee.Image(optics.addBands(water)
    .copyProperties(img, ['system:time_start', 'MGRS_TILE', 'SPACECRAFT_NAME', 'CLOUDY_PIXEL_PERCENTAGE']));
}
exports.prep = prep;

/** Cloud-masked true colour for display (land included). */
function trueColour(img) {
  return ee.Image(img.select(['B4', 'B3', 'B2']).multiply(0.0001).updateMask(qualityMask(img))
    .copyProperties(img, ['system:time_start']));
}
exports.trueColour = trueColour;

// ---------------------------------------------------------------------------
// 4. Seasonal baseline (per Sentinel-2 tile)
// ---------------------------------------------------------------------------
function seasonFilter(date) {
  var doy = ee.Date(date).getRelative('day', 'year').add(1);
  var h = CONFIG.SEASON_HALF_WINDOW_DAYS;
  var start = doy.subtract(h).subtract(1).add(365).mod(365).add(1);
  var end = doy.add(h).subtract(1).mod(365).add(1);
  return ee.Filter.calendarRange(start, end, 'day_of_year'); // wraps across new year when start > end
}

function historyFilter(date) {
  var d = ee.Date(date);
  var gap = CONFIG.EXCLUDE_NEAR_TARGET_DAYS;
  var years = ee.Filter.date(
    ee.Date.fromYMD(CONFIG.BASELINE_START_YEAR, 1, 1),
    ee.Date.fromYMD(CONFIG.BASELINE_END_YEAR + 1, 1, 1));
  var notNear = ee.Filter.or(
    ee.Filter.date('2015-01-01', d.advance(-gap, 'day')),
    ee.Filter.date(d.advance(gap, 'day'), '2100-01-01'));
  return ee.Filter.and(years, notNear, seasonFilter(date));
}

/** Baseline statistics for one tile, one relative orbit and one date.
 *  Same orbit = same viewing geometry, so sun-glint and view-angle differences are not mistaken for change. */
function baseline(tile, orbit, date) {
  // Select by tile ID and orbit directly (no geometry test per image → much less memory)
  var hist = ee.ImageCollection(S2_ID)
    .filter(ee.Filter.eq('MGRS_TILE', tile))
    .filter(ee.Filter.eq('SENSING_ORBIT_NUMBER', orbit))
    .filter(ee.Filter.lt('CLOUDY_PIXEL_PERCENTAGE', CONFIG.MAX_SCENE_CLOUD_PCT))
    .filter(historyFilter(date))
    .linkCollection(ee.ImageCollection(CSP_ID), ['cs_cdf'])
    .map(prep);
  var med = hist.select(['ndci', 'red', 'fai', 'green']).median();
  var bands = ['ndci', 'red', 'fai'];
  var mad = hist.select(bands).map(function (h) {
    return h.subtract(med.select(bands)).abs();
  }).median();
  var spread = mad.multiply(1.4826).max(ee.Image.constant([CONFIG.Z_FLOOR.ndci, CONFIG.Z_FLOOR.red, CONFIG.Z_FLOOR.fai]).rename(bands));
  return {
    median: med,
    spread: spread,
    count: hist.select('ndci').count().rename('n_base'),
    waterFreq: hist.select('water').mean().rename('water_freq'),
    size: hist.size()
  };
}
exports.baseline = baseline;

// ---------------------------------------------------------------------------
// 5. Detect: anomaly image for one date
// ---------------------------------------------------------------------------
/** Anomaly for one Sentinel-2 granule, compared with the same tile's own history from the same orbit.
 *  Whole-granule shifts (haze, glint, processing) are measured and removed PER GRANULE, because one tile
 *  can be hazy while its neighbour is clear. */
function analyseImage(img) {
  img = ee.Image(img);
  var p = prep(img, true);
  var b = baseline(img.get('MGRS_TILE'), img.get('SENSING_ORBIT_NUMBER'), img.date());
  var bands = ['ndci', 'red', 'fai'];
  var zb = ['z_ndci', 'z_red', 'z_fai'];
  var reliable = b.count.gte(CONFIG.MIN_BASELINE_OBS).and(b.waterFreq.gte(CONFIG.MIN_WATER_FREQUENCY));
  var zRaw = p.select(bands).subtract(b.median.select(bands)).divide(b.spread).rename(zb).updateMask(reliable);

  // Per-granule shift: median z over this granule's reliable water; removed only if larger than the limit
  var med = zRaw.reduceRegion({ reducer: ee.Reducer.median(), geometry: img.geometry(), scale: CONFIG.SUMMARY_SCALE,
                                maxPixels: 1e9, bestEffort: true, tileScale: 8 });
  function used(name) {
    // null (no reliable water) → 0; then keep the shift only if |shift| > limit (plain arithmetic)
    var raw = med.get(name);
    var v = ee.Number(ee.Algorithms.If(ee.Algorithms.IsEqual(raw, null), 0, raw));
    return v.multiply(v.abs().gt(CONFIG.SCENE_SHIFT_LIMIT));
  }
  var shifts = [used('z_ndci'), used('z_red'), used('z_fai')];
  var z = zRaw.subtract(ee.Image.constant(shifts).rename(zb));

  var shallow = b.median.select('green').gt(CONFIG.SHALLOW_GREEN_REFLECTANCE).rename('shallow');
  return ee.Image.cat([
      z, b.count, b.waterFreq, shallow,
      p.select(bands),
      b.median.select(bands).rename(['base_ndci', 'base_red', 'base_fai'])
    ])
    .toFloat()               // same band types in every granule, so they can be mosaicked
    .updateMask(reliable)
    .set({
      MGRS_TILE: img.get('MGRS_TILE'), SENSING_ORBIT_NUMBER: img.get('SENSING_ORBIT_NUMBER'),
      'system:time_start': img.get('system:time_start'),
      // -999 = no reliable water (keeps arrays aligned)
      shift_ndci_raw: ee.Algorithms.If(med.get('z_ndci'), med.get('z_ndci'), -999),
      shift_ndci_used: shifts[0], shift_red_used: shifts[1], shift_fai_used: shifts[2],
      n_history_images: b.size
    });
}

/** All granules of one date in the study area, analysed and mosaicked. */
function analyseDate(dateStr, region) {
  var d = ee.Date(dateStr);
  var granules = s2(region).filterDate(d, d.advance(1, 'day'));
  var per = granules.map(analyseImage);
  return {
    image: ee.ImageCollection(per).mosaic().clip(region || AOI),
    perGranule: per,
    granules: granules,
    observed: granules.map(trueColour).mosaic().clip(AOI)
  };
}
exports.analyseDate = analyseDate;

/** Seasonal "normal" true colour for the same time of year (any tile). */
function normalColour(dateStr) {
  return s2().filter(historyFilter(dateStr)).map(trueColour).median().clip(AOI);
}
exports.normalColour = normalColour;

/**
 * Classification of anomalous pixels (never claims a bloom):
 *   1 = observed water-colour anomaly (any index ≥ threshold)
 *   2 = possible elevated chlorophyll signal (NDCI anomaly, no matching turbidity anomaly, not optically shallow)
 * Level 3 (potential algal bloom) is assigned at cluster level only when the signal repeats on another date.
 * Level 4 (confirmed harmful algal bloom) requires field/lab confirmation and is never set automatically.
 */
function classify(anom, k, sceneShift) {
  k = k || CONFIG.Z_THRESHOLD;
  sceneShift = ee.Number(sceneShift || 0);
  var zc = anom.select('z_ndci').subtract(sceneShift);
  var chl = zc.gte(k);
  var sed = anom.select('z_red').gte(k);
  var surf = anom.select('z_fai').gte(k);
  var any = chl.or(sed).or(surf);
  var level = ee.Image(0)
    .where(any, 1)
    .where(chl.and(sed.not()).and(anom.select('shallow').not()), 2)
    .updateMask(any)
    .rename('level');
  return { level: level, any: any.selfMask(), chl: chl, sed: sed, surf: surf };
}
exports.classify = classify;

/** Median z over all reliable water pixels – detects whole-scene shifts (haze, glint, processing). */
function sceneShift(anom) {
  return ee.Number(anom.select('z_ndci').reduceRegion({
    reducer: ee.Reducer.median(), geometry: AOI, scale: CONFIG.SUMMARY_SCALE, maxPixels: 1e9, bestEffort: true, tileScale: 8
  }).get('z_ndci'));
}
exports.sceneShift = sceneShift;

/** Coverage statistics for the date (calculated metric). */
function coverage(anom) {
  var area = ee.Image.pixelArea().divide(1e6);
  var valid = area.updateMask(anom.select('z_ndci').mask()).rename('valid_km2');
  return valid.reduceRegion({ reducer: ee.Reducer.sum(), geometry: AOI, scale: CONFIG.SUMMARY_SCALE, maxPixels: 1e10, bestEffort: true, tileScale: 8 });
}
exports.coverage = coverage;

// ---------------------------------------------------------------------------
// 6. Clusters (anomaly polygons with statistics)
// ---------------------------------------------------------------------------
function clusters(anom, cls, dateStr) {
  var big = cls.any.reproject({ crs: 'EPSG:4326', scale: CONFIG.VECTOR_SCALE }).connectedPixelCount(64, true).gte(CONFIG.MIN_CLUSTER_PIXELS);
  var label = cls.any.reproject({ crs: 'EPSG:4326', scale: CONFIG.VECTOR_SCALE }).updateMask(big).int().rename('label');
  var vecs = label.reduceToVectors({
    geometry: AOI, scale: CONFIG.VECTOR_SCALE, geometryType: 'polygon', eightConnected: true,
    labelProperty: 'label', maxPixels: 1e10, bestEffort: true, tileScale: 8
  });
  var statsImg = ee.Image.cat([
    anom.select(['z_ndci', 'z_red', 'z_fai', 'ndci', 'base_ndci', 'n_base']),
    anom.select('shallow').toFloat(),
    cls.level.eq(2).toFloat().rename('chl_frac')
  ]);
  var reducer = ee.Reducer.mean().combine({ reducer2: ee.Reducer.max(), sharedInputs: true })
    .combine({ reducer2: ee.Reducer.min(), sharedInputs: true });
  var stats = statsImg.reduceRegions({ collection: vecs, reducer: reducer, scale: CONFIG.STATS_SCALE, tileScale: 8 });
  var dateTag = ee.Date(dateStr).format('YYYYMMdd');
  // Seam zone: a band ±SEAM_HALF_WIDTH_M around each granule's data edge (footprint minus EDGE_BUFFER_M).
  // Where two tiles meet, the mosaic switches from one tile's comparison to the other's, which can leave a line of small patches.
  var day = ee.Date(dateStr);
  var seamZone = s2().filterDate(day, day.advance(1, 'day')).map(function (img) {
    var g = img.geometry();
    return ee.Feature(g.buffer(-CONFIG.EDGE_BUFFER_M + CONFIG.SEAM_HALF_WIDTH_M, 200)
      .difference(g.buffer(-CONFIG.EDGE_BUFFER_M - CONFIG.SEAM_HALF_WIDTH_M, 200), 200));
  }).geometry(200);
  return stats.map(function (f) {
    var c = f.geometry().centroid(10).coordinates();
    var lon = ee.Number(c.get(0)), lat = ee.Number(c.get(1));
    var id = ee.String('CW-').cat(dateTag).cat('-').cat(lat.format('%.3f')).cat('N').cat(lon.format('%.3f')).cat('E');
    return f.set({
      id: id, date: dateStr, lat: lat, lon: lon,
      area_km2: f.geometry().area(10).divide(1e6),
      dist_mirfa_km: f.geometry().distance(MIRFA_COMPLEX.geometry(), 10).divide(1000),
      in_marawah: MARAWAH_SIMPLE.intersects(f.geometry(), 100),
      near_seam: seamZone.intersects(f.geometry(), 100)
    });
  }).sort('area_km2', false).limit(CONFIG.MAX_CLUSTERS);
}
exports.clusters = clusters;

// ---------------------------------------------------------------------------
// 7. Verify helpers
// ---------------------------------------------------------------------------
/** Distinct Sentinel-2 dates over the AOI between two dates, with mean granule cloud %. */
function observationDates(start, end) {
  var col = ee.ImageCollection(S2_ID).filterBounds(AOI).filterDate(start, end)
    .filter(ee.Filter.lt('CLOUDY_PIXEL_PERCENTAGE', CONFIG.MAX_SCENE_CLOUD_PCT));
  var days = col.map(function (i) { return ee.Feature(null, { day: i.date().format('YYYY-MM-dd'), cloud: i.get('CLOUDY_PIXEL_PERCENTAGE') }); });
  return days;
}
exports.observationDates = observationDates;

/** For each cluster, does an anomaly also appear on another date?
 *  Adds 'hit' (1 = anomaly there too) and 'seen' (1 = area had reliable water pixels that day). */
function persistence(clusterFc, otherDateStr, k) {
  // Only process the granules that touch these clusters, clipped to their (buffered) extent
  var region = clusterFc.geometry(100).bounds(100).buffer(500, 100);
  var res = analyseDate(otherDateStr, region);
  var none = clusterFc.map(function (f) { return f.set({ hit: 0, seen: 0 }); });
  var checked = ee.FeatureCollection(ee.Algorithms.If(res.granules.size().gt(0), (function () {
    var oc = classify(res.image, k, 0);  // shifts already removed per granule
    var hit = oc.any.unmask(0).rename('hit');
    var seen = res.image.select('z_ndci').mask().rename('seen');
    return ee.Image.cat([hit, seen]).reduceRegions({
      collection: clusterFc, reducer: ee.Reducer.max(), scale: CONFIG.VECTOR_SCALE, tileScale: 8
    });
  })(), none));
  return checked;
}
exports.persistence = persistence;

// ---------------------------------------------------------------------------
// 8. Environmental conditions (real model data)
// ---------------------------------------------------------------------------
/** ERA5 hourly 10 m wind nearest to a time, at a point. Returns null-valued dict if not yet available. */
function era5Wind(point, timeMs) {
  var t = ee.Date(timeMs);
  var img = ee.ImageCollection('ECMWF/ERA5/HOURLY')
    .filterDate(t.advance(-1, 'hour'), t.advance(1, 'hour'))
    .select(['u_component_of_wind_10m', 'v_component_of_wind_10m']).first();
  return ee.Algorithms.If(img, ee.Image(img).reduceRegion(ee.Reducer.first(), point, 27830), null);
}
exports.era5Wind = era5Wind;

/** Latest GFS run: 10 m wind at a point for forecast hours 0, 24, 48. */
function gfsForecast(point) {
  var gfs = ee.ImageCollection('NOAA/GFS0P25');
  var latestRun = ee.Number(gfs.filterDate(ee.Date(Date.now()).advance(-3, 'day'), ee.Date(Date.now())).aggregate_max('creation_time'));
  var run = gfs.filter(ee.Filter.eq('creation_time', latestRun))
    .filter(ee.Filter.inList('forecast_hours', [0, 24, 48]))
    .select(['u_component_of_wind_10m_above_ground', 'v_component_of_wind_10m_above_ground']);
  return run.map(function (img) {
    var v = img.reduceRegion(ee.Reducer.first(), point, 27830);
    return ee.Feature(null, v).set({ forecast_hours: img.get('forecast_hours'), forecast_time: img.get('forecast_time'), creation_time: img.get('creation_time') });
  });
}
exports.gfsForecast = gfsForecast;

/** Latest available time in a collection (ms), for the data-source panel. */
function latestTime(id) {
  return ee.ImageCollection(id).filterDate(ee.Date(Date.now()).advance(-60, 'day'), ee.Date(Date.now()).advance(1, 'day'))
    .aggregate_max('system:time_start');
}
exports.latestTime = latestTime;