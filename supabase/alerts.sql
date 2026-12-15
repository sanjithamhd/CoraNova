-- =====================================================================
-- CoraNova: satellite alerts (staff only)
-- Run once in Supabase → SQL Editor, after schema.sql. Safe to run again.
-- Columns match the CSV written by earth-engine/export_alerts_csv.js.
-- =====================================================================

create table if not exists alerts (
  id              text primary key,             -- patch ID from Earth Engine, e.g. CW-20251126-24.529N53.387E
  obs_date        date not null,                -- Sentinel-2 image date
  lat             double precision not null check (lat between -90 and 90),
  lon             double precision not null check (lon between -180 and 180),
  area_km2        double precision,
  dist_mirfa_km   double precision,             -- distance to the Mirfa power & water complex (plant site)
  in_marawah      boolean,                      -- touches the Marawah reserve (WDPA)
  near_seam       boolean,                      -- within 2.5 km of a Sentinel-2 tile join
  z_ndci_mean     double precision,             -- how unusual the chlorophyll index is (robust z-score)
  z_ndci_max      double precision,
  z_red_mean      double precision,             -- turbidity (red band) z-score
  z_red_max       double precision,
  z_fai_max       double precision,             -- floating algae index z-score
  ndci_mean       double precision,             -- observed chlorophyll index
  base_ndci_mean  double precision,             -- normal value for that spot and season
  n_base_min      double precision,             -- fewest past images behind the comparison
  n_base_mean     double precision,
  chl_frac_mean   double precision,             -- share of the patch with a chlorophyll-type signal
  shallow_mean    double precision,             -- share of the patch over optically shallow water
  scene_shift     double precision,
  z_threshold     double precision,
  baseline_years  text,
  source          text default 'COPERNICUS/S2_SR_HARMONIZED',
  -- staff follow-up
  status          text not null default 'new'
                  check (status in ('new','under_review','request_sent','investigating','dismissed')),
  staff_notes     text,
  imported_at     timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index if not exists alerts_obs_date_idx on alerts (obs_date desc);

alter table alerts enable row level security;
drop policy if exists "staff all alerts" on alerts;
create policy "staff all alerts" on alerts for all to authenticated using (is_staff()) with check (is_staff());

-- Data API access (projects created after Oct 2026 need this); RLS above still limits it to staff
grant select, insert, update, delete on public.alerts to authenticated;

-- Let the status history also record alert status changes (keeps the three existing kinds)
alter table status_history drop constraint if exists status_history_entity_check;
alter table status_history add constraint status_history_entity_check
  check (entity in ('report','investigation','request','alert'));
