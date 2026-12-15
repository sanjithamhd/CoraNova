-- =====================================================================
-- CoastWatch – Supabase schema (run once in Supabase → SQL Editor)
-- Citizens (anonymous) can only INSERT reports and upload photos.
-- Staff (signed-in users you invite) can read and update everything.
-- =====================================================================

create extension if not exists postgis;
create extension if not exists pgcrypto;

-- ---------- Staff allow-list ----------
-- Add your team after they sign up:  insert into staff (user_id, name) values ('<auth user uuid>', 'Nizalia');
create table if not exists staff (
  user_id uuid primary key references auth.users(id) on delete cascade,
  name text,
  created_at timestamptz default now()
);
create or replace function is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from staff where user_id = auth.uid());
$$;

-- ---------- Verification requests ("Satellite asks you") ----------
create table if not exists verification_requests (
  id text primary key,                         -- the anomaly ID from the Earth Engine App, e.g. CW-20261206-24.188N53.378E
  created_at timestamptz default now(),
  lat double precision not null,
  lon double precision not null,
  obs_date date,
  context text,                                -- what the scientist wants checked
  status text not null default 'open' check (status in ('open','closed')),
  created_by uuid references auth.users(id)
);

-- ---------- Citizen reports ----------
create table if not exists reports (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  category text not null check (category in ('water_colour','dead_fish','marine_animal','oil_tar','litter','other')),
  description text check (char_length(description) <= 1000),
  lat double precision check (lat between -90 and 90),
  lon double precision check (lon between -180 and 180),
  accuracy_m double precision,
  geom geography(Point, 4326),
  photo_path text,
  request_id text,                             -- set when the citizen came from a verification request link
  lang text default 'ar',
  status text not null default 'new' check (status in ('new','under_review','supports_alert','not_relevant')),
  staff_notes text,
  reviewed_by uuid references auth.users(id),
  reviewed_at timestamptz
);

create or replace function reports_set_geom() returns trigger language plpgsql as $$
begin
  if new.lat is not null and new.lon is not null then
    new.geom := ST_SetSRID(ST_MakePoint(new.lon, new.lat), 4326)::geography;
  end if;
  return new;
end $$;
drop trigger if exists trg_reports_geom on reports;
create trigger trg_reports_geom before insert or update of lat, lon on reports
  for each row execute function reports_set_geom();

-- ---------- Investigations (Act / Learn) ----------
create table if not exists investigations (
  id uuid primary key default gen_random_uuid(),
  alert_id text not null,                      -- anomaly ID from the Earth Engine App
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  status text not null default 'open'
    check (status in ('open','under_investigation','resolved_no_issue','resolved_bloom_confirmed','escalated','rejected')),
  assignee text,
  checklist jsonb default '{}'::jsonb,
  findings text,
  lab_result text,                             -- only a lab result can confirm a harmful algal bloom
  created_by uuid references auth.users(id)
);

create table if not exists status_history (
  id bigserial primary key,
  at timestamptz default now(),
  entity text not null check (entity in ('report','investigation','request')),
  entity_id text not null,
  old_status text,
  new_status text,
  note text,
  by_user uuid references auth.users(id)
);

-- ---------- Row Level Security ----------
alter table staff enable row level security;
alter table verification_requests enable row level security;
alter table reports enable row level security;
alter table investigations enable row level security;
alter table status_history enable row level security;

-- Citizens: insert reports only, always as 'new', no staff fields
drop policy if exists "anon insert reports" on reports;
create policy "anon insert reports" on reports for insert to anon, authenticated
  with check (status = 'new' and staff_notes is null and reviewed_by is null);

-- Staff: full access
drop policy if exists "staff all reports" on reports;
create policy "staff all reports" on reports for all to authenticated using (is_staff()) with check (is_staff());
drop policy if exists "staff all requests" on verification_requests;
create policy "staff all requests" on verification_requests for all to authenticated using (is_staff()) with check (is_staff());
drop policy if exists "staff all investigations" on investigations;
create policy "staff all investigations" on investigations for all to authenticated using (is_staff()) with check (is_staff());
drop policy if exists "staff all history" on status_history;
create policy "staff all history" on status_history for all to authenticated using (is_staff()) with check (is_staff());
drop policy if exists "staff read staff" on staff;
create policy "staff read staff" on staff for select to authenticated using (is_staff());

-- ---------- Storage: private photo bucket ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('report-photos', 'report-photos', false, 8388608, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

drop policy if exists "anon upload photos" on storage.objects;
create policy "anon upload photos" on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'report-photos');
drop policy if exists "staff read photos" on storage.objects;
create policy "staff read photos" on storage.objects for select to authenticated
  using (bucket_id = 'report-photos' and is_staff());

-- Helpful view for the staff page: reports with distance to their request point (km)
create or replace view reports_with_request as
select r.*, q.lat as req_lat, q.lon as req_lon, q.obs_date as req_obs_date,
       case when r.geom is not null and q.id is not null
            then ST_Distance(r.geom, ST_SetSRID(ST_MakePoint(q.lon, q.lat), 4326)::geography) / 1000.0 end as dist_km
from reports r left join verification_requests q on q.id = r.request_id;
alter view reports_with_request set (security_invoker = on);

-- ---------- Data API access ----------
-- Projects created after Oct 2026 do not expose new tables to the Data API automatically.
-- These grants only let the API see the tables; the Row Level Security policies above still decide who can do what.
grant usage on schema public to anon, authenticated;

-- Citizens (not signed in): can only add reports
grant insert on public.reports to anon, authenticated;

-- Signed-in users: RLS limits everything below to people in the staff table
grant select, insert, update, delete
  on public.reports, public.verification_requests, public.investigations, public.status_history
  to authenticated;
grant select on public.staff, public.reports_with_request to authenticated;
grant usage, select on sequence public.status_history_id_seq to authenticated;
grant execute on function public.is_staff() to anon, authenticated;