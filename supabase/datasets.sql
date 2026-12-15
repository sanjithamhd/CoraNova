-- =====================================================================
-- CoraNova: the datasets the Earth Engine model uses (staff only)
-- Run once in Supabase → SQL Editor, after schema.sql. Safe to run again.
-- Matches earth-engine/coranova_lib.js and coranova_science.js (checked 10 Dec 2026).
--   detection = used to build every alert
--   on_demand = run for one patch when a scientist asks
-- =====================================================================

create table if not exists datasets (
  id          text primary key,
  name        text not null,
  provider    text not null,
  source_id   text,                 -- Earth Engine / Copernicus ID
  resolution  text,
  cadence     text,
  role        text,                 -- what CoraNova uses it for
  status      text not null default 'used',
  licence     text,
  checked_on  date,                 -- date the ID was last checked in the catalogue
  notes       text
);
alter table datasets add column if not exists stage text;
alter table datasets drop constraint if exists datasets_stage_check;

-- Keep only datasets the model uses (delete BEFORE adding the rule)
delete from datasets where id not in
  ('s2_sr','cloud_score_plus','wdpa','mirfa_site','aca_benthic','era5_wind','gfs_wind','oisst');

alter table datasets add constraint datasets_stage_check check (stage in ('detection','on_demand'));

insert into datasets (id, name, provider, source_id, resolution, cadence, stage, role, status, licence, checked_on, notes) values
('s2_sr', 'Sentinel-2 L2A surface reflectance', 'ESA / Copernicus', 'COPERNICUS/S2_SR_HARMONIZED',
 '10–20 m', '~5 days', 'detection',
 'Observed water colour (NDCI, red, FAI) and the 2021–2025 seasonal baseline each image is compared with',
 'used', 'Copernicus Sentinel data (ESA)', '2026-12-08', 'coranova_lib.js'),
('cloud_score_plus', 'Cloud Score+', 'Google', 'GOOGLE/CLOUD_SCORE_PLUS/V1/S2_HARMONIZED',
 '10 m', 'per Sentinel-2 image', 'detection',
 'Removes cloud and haze pixels (cs_cdf below 0.65)',
 'used', 'See Earth Engine catalogue page', '2026-12-08', 'coranova_lib.js'),
('wdpa', 'World Database on Protected Areas', 'UNEP-WCMC & IUCN', 'WCMC/WDPA/current/polygons',
 'vector', 'monthly', 'detection',
 'Marawah reserve outline: defines the study area and whether a patch is inside the reserve',
 'used', 'Non-commercial use (UNEP-WCMC & IUCN)', '2026-12-08', 'coranova_lib.js'),
('mirfa_site', 'Mirfa power & water complex site', 'Global Energy Monitor', 'gem.wiki (24.121 N, 53.447 E)',
 'point', 'static', 'detection',
 'Study area (20 km around the plant) and distance from each patch to the plant. Intake location is not public',
 'used', 'CC BY 4.0', '2026-12-08', 'coranova_lib.js'),
('aca_benthic', 'Allen Coral Atlas benthic habitat v2.0', 'Allen Coral Atlas', 'ACA/reef_habitat/v2_0',
 '5 m', 'static', 'on_demand',
 'Seagrass (class 14) and coral/algae area near a patch',
 'used_if_available', 'CC BY 4.0', '2026-12-08', 'coranova_lib.js, coranova_science.js; coverage checked at runtime'),
('era5_wind', 'ERA5 hourly 10 m wind', 'ECMWF / Copernicus C3S', 'ECMWF/ERA5/HOURLY',
 '~31 km', 'hourly, a few days delayed', 'on_demand',
 'Wind at the satellite overpass, to judge drift and mixing',
 'used', 'Copernicus Climate Change Service (ERA5)', '2026-12-08', 'coranova_lib.js'),
('gfs_wind', 'GFS 10 m wind forecast', 'NOAA', 'NOAA/GFS0P25',
 '0.25°', '6-hourly runs', 'on_demand',
 'Wind forecast for +0, +24 and +48 hours, to estimate where a patch may drift',
 'used', 'NOAA GFS', '2026-12-08', 'coranova_lib.js'),
('oisst', 'NOAA OISST v2.1 daily sea surface temperature', 'NOAA', 'NOAA/CDR/OISST/V2_1',
 '0.25°', 'daily', 'on_demand',
 'Sea temperature for the 30 days before a patch vs the 1991–2020 normal; marine heatwave check',
 'used', 'See Earth Engine catalogue page', null, 'coranova_science.js')
on conflict (id) do update set
  name = excluded.name, provider = excluded.provider, source_id = excluded.source_id,
  resolution = excluded.resolution, cadence = excluded.cadence, stage = excluded.stage,
  role = excluded.role, status = excluded.status, licence = excluded.licence,
  checked_on = excluded.checked_on, notes = excluded.notes;

-- Security: staff only
alter table datasets enable row level security;
drop policy if exists "staff all datasets" on datasets;
create policy "staff all datasets" on datasets for all to authenticated using (is_staff()) with check (is_staff());
grant select, insert, update, delete on public.datasets to authenticated;
