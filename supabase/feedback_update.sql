-- =====================================================================
-- CoraNova: changes from tester feedback (Dec 2026)
-- Run once in Supabase → SQL Editor, after schema.sql, alerts.sql and datasets.sql. Safe to run again.
--   1. Citizens can report a smell (reports.odour)
--   2. Investigations record the response decided (investigations.response)
--   3. Investigations record oxygen, ammonia and hydrogen sulphide readings
--   4. Read access to PostGIS's coordinate table, which the report distance calculation needs
-- =====================================================================

-- ---------- 1. Smell in citizen reports ----------
alter table reports add column if not exists odour text;
alter table reports drop constraint if exists reports_odour_check;
alter table reports add constraint reports_odour_check
  check (odour is null or odour in ('none','fishy','rotten_egg','musty','chemical'));

-- The staff view lists r.* , so it is rebuilt to include the new column (same definition as schema.sql)
drop view if exists reports_with_request;
create view reports_with_request as
select r.*, q.lat as req_lat, q.lon as req_lon, q.obs_date as req_obs_date,
       case when r.geom is not null and q.id is not null
            then ST_Distance(r.geom, ST_SetSRID(ST_MakePoint(q.lon, q.lat), 4326)::geography) / 1000.0 end as dist_km
from reports r left join verification_requests q on q.id = r.request_id;
alter view reports_with_request set (security_invoker = on);
grant select on public.reports_with_request to authenticated;

-- ---------- 2. Response decided after an investigation ----------
alter table investigations add column if not exists response text;
alter table investigations drop constraint if exists investigations_response_check;
alter table investigations add constraint investigations_response_check
  check (response is null or response in ('monitor','advisory','restrict','sonication','referred','no_action'));

-- ---------- 3. Gas and oxygen readings measured at the site (mg/L, empty if not measured) ----------
alter table investigations add column if not exists do_mgl  double precision check (do_mgl  is null or do_mgl  >= 0);  -- dissolved oxygen
alter table investigations add column if not exists nh3_mgl double precision check (nh3_mgl is null or nh3_mgl >= 0);  -- ammonia
alter table investigations add column if not exists h2s_mgl double precision check (h2s_mgl is null or h2s_mgl >= 0);  -- hydrogen sulphide

-- ---------- 4. PostGIS coordinate table ----------
-- spatial_ref_sys is public reference data from PostGIS (coordinate system definitions, no user data).
-- Location and distance functions read it, so it must stay readable. Security Advisor may list it with
-- RLS disabled; that is expected for this PostGIS table and safe.
grant select on public.spatial_ref_sys to anon, authenticated;
