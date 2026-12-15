# Testing and known limitations

## What was tested (8 Dec 2026)

| Part | How | Result |
|---|---|---|
| Earth Engine scripts (lib, App, export) | JavaScript syntax check; dataset IDs and band names checked against the Earth Engine catalogue | ✅ Syntax OK · ⚠️ **Not yet run inside Earth Engine** (no Earth Engine access in the build environment). First run is on you. |
| Advection maths (`ocean/advect.py`) | Unit tests: uniform flow distance, windage, land stranding, interpolation, polygon seeding | ✅ 4/4 pass |
| Currents download (`fetch_currents_cmems.py`) | Python compile check | ⚠️ Not run (needs internet + Copernicus Marine account) |
| Citizen page | Headless Chrome, mobile viewport, **mocked Supabase**: Arabic RTL, request card, category, real photo file → resized JPEG, browser geolocation with permission, description, submit, success + safety screen, English switch; unconfigured mode shows a warning and refuses to fake success | ✅ All steps pass, no console errors |
| Staff page | Same harness: list report with photo, change status + notes (history written), create verification request + QR link, open investigation, lab-result guard on "bloom confirmed", checklist saved | ✅ All steps pass, no console errors |
| Supabase schema | Reviewed; not executed (no Supabase project in build environment) | ⚠️ Run `schema.sql` and report any error |

**Your test checklist after setup** (do this before the 14 Dec user tests):
1. App: pick a clear recent date → anomalies or "none" appear without errors. Click water → values + time-series chart.
2. App: pick a cloudy date → low coverage is reported, not hidden.
3. Citizen page on a phone (https): allow location, take a photo, send → row appears in Supabase `reports`, photo in `report-photos`.
4. Staff page: the report shows with its photo; change status; history row created.
5. Request link from the App → open on phone → the "Satellite asks you" card shows → submit → staff page filter by that ID shows it.

**Reproducible scientific test (to run in the App):** pick the Sentinel-2 dates around a documented event, e.g. the Al Muzoon canal fish kill reported on 2 Dec 2025 (Abu Dhabi island, outside the study area; change the AOI temporarily) or a date range EAD reports as a bloom. Record whether a cluster appears, its status and z-scores. Report hits **and** misses. Don't claim accuracy without ground truth.

## Known limitations (v1)

1. **Not yet validated against in-situ data.** Thresholds (z ≥ 3, cloud buffer 300 m, shallow flag 0.06) are reasonable defaults, not calibrated values.
2. **Optical ambiguity:** shallow bright bottoms, sediment plumes and dust can mimic chlorophyll signals. Flags reduce this; they do not eliminate it.
3. **Independent sensor corroboration** (Sentinel-3 OLCI, Landsat) is not automated yet.
4. **Currents** are not in Earth Engine. The Copernicus Marine script and the advection model run separately and are indicative only. The App shows wind (ERA5, GFS) and an indicative 3% wind-drift figure.
5. **Habitat:** seagrass area is only calculated where the Allen Coral Atlas maps it. Dugong distribution data is not public and is not shown.
6. **Desalination intake** location is not public. Only the plant site (Global Energy Monitor) is shown.
7. **Buoy data** from EAD is not public. None is shown.
8. **Performance:** the first analysis of a date can take minutes because baselines are computed on the fly. Exporting baselines as assets would make it faster (v2).
9. **Citizen-report delivery** is manual (link/QR). There is no WhatsApp or SMS integration.
10. **Learn stage:** outcomes and status history are stored for future model training. **No model is trained yet.**
