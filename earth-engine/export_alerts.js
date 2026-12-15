/**
 * CoastWatch – export anomaly clusters for one date (for the record and the React dashboard).
 * Run in the Code Editor, then start the tasks in the Tasks tab.
 * Output: GeoJSON in Google Drive folder "coastwatch_exports".
 */
var CW = require('users/sanjithamhd/coranova:coranova_lib');
var C = CW.CONFIG;

// 1. Pick a real Sentinel-2 date over the study area (see the App's date list).
var DATE = '2026-12-06';   // ← change me
var K = C.Z_THRESHOLD;

var res = CW.analyseDate(DATE);
var anom = res.image;
var shift = CW.sceneShift(anom);
shift = ee.Number(ee.Algorithms.If(shift, shift, 0));
shift = ee.Number(ee.Algorithms.If(shift.abs().gt(C.SCENE_SHIFT_LIMIT), shift, 0));
var cls = CW.classify(anom, K, shift);
var fc = CW.clusters(anom, cls, DATE).map(function (f) {
  return f.set({ scene_shift: shift, z_threshold: K, baseline_years: C.BASELINE_START_YEAR + '-' + C.BASELINE_END_YEAR,
                 source: 'COPERNICUS/S2_SR_HARMONIZED', data_type: 'CALCULATED METRIC' });
});

print('Granules on ' + DATE, res.granules.size());
print('Scene shift used (z)', shift);
print('Coverage (km² reliable water)', CW.coverage(anom));
print('Clusters', fc);

Map.centerObject(CW.geo.AOI, 9);
Map.addLayer(res.observed, { min: 0, max: 0.18, gamma: 1.3 }, 'Observed ' + DATE);
Map.addLayer(anom.select('z_ndci').updateMask(cls.any), { min: 3, max: 8, palette: ['#E9B45C', '#ED6868', '#B3261E'] }, 'Anomaly z (NDCI)');
Map.addLayer(fc.style({ color: 'ED6868', fillColor: '00000000' }), {}, 'Clusters');

Export.table.toDrive({
  collection: fc, description: 'coastwatch_clusters_' + DATE.replace(/-/g, ''),
  folder: 'coastwatch_exports', fileFormat: 'GeoJSON'
});
Export.table.toDrive({
  collection: ee.FeatureCollection([ee.Feature(null, { date: DATE, scene_shift: shift, z_threshold: K })
    .set(CW.coverage(anom))]),
  description: 'coastwatch_summary_' + DATE.replace(/-/g, ''), folder: 'coastwatch_exports', fileFormat: 'CSV'
});

// 3. CSV for the staff page (Satellite alerts → Import CSV). Columns = Supabase table "alerts".
var COLUMNS = ['id', 'obs_date', 'lat', 'lon', 'area_km2', 'dist_mirfa_km', 'in_marawah', 'near_seam',
  'z_ndci_mean', 'z_ndci_max', 'z_red_mean', 'z_red_max', 'z_fai_max', 'ndci_mean', 'base_ndci_mean',
  'n_base_min', 'n_base_mean', 'chl_frac_mean', 'shallow_mean', 'scene_shift', 'z_threshold', 'baseline_years', 'source'];
var STATS = ['area_km2', 'dist_mirfa_km', 'z_ndci_mean', 'z_ndci_max', 'z_red_mean', 'z_red_max', 'z_fai_max',
  'ndci_mean', 'base_ndci_mean', 'n_base_min', 'n_base_mean', 'chl_frac_mean', 'shallow_mean'];
var rows = fc.map(function (f) {
  return ee.Feature(null, {
    id: f.get('id'), obs_date: DATE, lat: f.get('lat'), lon: f.get('lon'),
    in_marawah: ee.Algorithms.If(f.get('in_marawah'), 'true', 'false'),
    near_seam: ee.Algorithms.If(f.get('near_seam'), 'true', 'false'),
    scene_shift: shift, z_threshold: K,
    baseline_years: C.BASELINE_START_YEAR + '-' + C.BASELINE_END_YEAR,
    source: 'COPERNICUS/S2_SR_HARMONIZED'
  }).copyProperties(f, STATS);
});
print('Rows for the staff page (first 5)', rows.limit(5));
Export.table.toDrive({
  collection: rows, description: 'coranova_alerts_' + DATE.replace(/-/g, ''),
  folder: 'coastwatch_exports', fileFormat: 'CSV', selectors: COLUMNS
});