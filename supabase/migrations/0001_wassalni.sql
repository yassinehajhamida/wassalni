-- =====================================================================
-- Wassalni — database schema (Supabase / Postgres)
-- Run in the Supabase SQL editor, or `supabase db push`.
-- Passengers and drivers are separate account types:
--   * anyone can sign up as a PASSENGER from the app
--   * DRIVER accounts are created by the operator (see admin_create_driver at the bottom)
--   * only a driver with an active shift can move a bus on the map
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------- Accounts -------------------------------------------------
create table if not exists public.profiles (
  id            uuid primary key references auth.users on delete cascade,
  role          text not null default 'passenger' check (role in ('passenger', 'driver', 'admin')),
  full_name     text,
  driver_code   text unique,
  followed_lines text[] not null default '{}',
  push_token    text,
  created_at    timestamptz not null default now()
);

-- Every new auth user becomes a passenger. The role in sign-up metadata is ignored on purpose,
-- so nobody can make themselves a driver from the app.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

create or replace function public.my_role() returns text
language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid()
$$;

-- ---------- Network --------------------------------------------------
create table if not exists public.stations (
  id text primary key, name text not null, name_ar text, lat double precision not null,
  lng double precision not null, hub boolean not null default false
);
create table if not exists public.lines (
  id text primary key, code text not null, name text not null, color text not null default '#2F6FD8',
  headway_min int not null default 12
);
create table if not exists public.line_stops (
  line_id text references public.lines on delete cascade, seq int not null,
  station_id text references public.stations on delete cascade,
  primary key (line_id, seq)
);
create table if not exists public.buses (
  code text primary key,            -- fleet number painted on the bus, e.g. C2384
  plate text, active boolean not null default true
);

-- ---------- Live operations -----------------------------------------
create table if not exists public.shifts (
  id uuid primary key default gen_random_uuid(),
  driver_id uuid not null references public.profiles on delete cascade,
  bus_code text not null references public.buses,
  line_id text not null references public.lines,
  direction smallint not null check (direction in (0, 1)),
  started_at timestamptz not null default now(),
  ended_at timestamptz
);
create index if not exists shifts_active on public.shifts (driver_id) where ended_at is null;

-- One row per bus currently in service. Updated every few seconds by the driver's phone.
create table if not exists public.live_vehicles (
  vehicle_id text primary key,       -- = bus code
  bus_code   text not null,
  line_id    text not null references public.lines,
  direction  smallint not null,
  lat double precision not null, lng double precision not null,
  heading real, speed_kmh real,
  status text not null default 'in_service' check (status in ('in_service', 'breakdown', 'out_of_service')),
  driver_id uuid references public.profiles,
  shift_id uuid references public.shifts,
  updated_at timestamptz not null default now()
);

create table if not exists public.position_history (
  id bigserial primary key, shift_id uuid references public.shifts on delete cascade,
  lat double precision, lng double precision, speed_kmh real, recorded_at timestamptz default now()
);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('breakdown', 'accident', 'crowded', 'delay', 'comfort', 'other')),
  line_id text references public.lines, vehicle_id text, station_id text references public.stations,
  lat double precision, lng double precision, comment text check (char_length(comment) <= 280),
  author_id uuid references public.profiles on delete set null,
  by_driver boolean not null default false,
  confirmations int not null default 1,
  status text not null default 'active' check (status in ('active', 'resolved')),
  created_at timestamptz not null default now()
);
create index if not exists reports_recent on public.reports (created_at desc) where status = 'active';

create table if not exists public.report_confirmations (
  report_id uuid references public.reports on delete cascade,
  user_id uuid references public.profiles on delete cascade,
  created_at timestamptz default now(),
  primary key (report_id, user_id)
);

-- ---------- Row level security --------------------------------------
alter table public.profiles enable row level security;
alter table public.stations enable row level security;
alter table public.lines enable row level security;
alter table public.line_stops enable row level security;
alter table public.buses enable row level security;
alter table public.shifts enable row level security;
alter table public.live_vehicles enable row level security;
alter table public.position_history enable row level security;
alter table public.reports enable row level security;
alter table public.report_confirmations enable row level security;

create policy "own profile read" on public.profiles for select using (id = auth.uid());
create policy "own profile update" on public.profiles for update using (id = auth.uid());
-- Users may only change these columns — never their role or driver code.
revoke update on public.profiles from authenticated, anon;
grant update (full_name, followed_lines, push_token) on public.profiles to authenticated;

create policy "network public" on public.stations for select using (true);
create policy "network public" on public.lines for select using (true);
create policy "network public" on public.line_stops for select using (true);
create policy "buses public" on public.buses for select using (true);
create policy "live public" on public.live_vehicles for select using (true);
create policy "reports public" on public.reports for select using (true);
create policy "own confirmations" on public.report_confirmations for select using (user_id = auth.uid());
create policy "own shifts" on public.shifts for select using (driver_id = auth.uid());
-- No insert/update policies on live tables: all writes go through the functions below.

-- ---------- Driver functions ----------------------------------------
create or replace function public.driver_start_shift(p_bus_code text, p_line_id text, p_direction int)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_shift uuid; s record;
begin
  if public.my_role() <> 'driver' then raise exception 'Driver account required'; end if;
  insert into public.buses (code) values (upper(p_bus_code)) on conflict do nothing;
  -- close any previous open shift of this driver
  update public.shifts set ended_at = now() where driver_id = auth.uid() and ended_at is null;
  insert into public.shifts (driver_id, bus_code, line_id, direction)
  values (auth.uid(), upper(p_bus_code), p_line_id, p_direction) returning id into v_shift;
  -- place the bus at its first stop until the first GPS fix arrives
  select st.lat, st.lng into s from public.line_stops ls join public.stations st on st.id = ls.station_id
  where ls.line_id = p_line_id order by case when p_direction = 0 then ls.seq else -ls.seq end limit 1;
  insert into public.live_vehicles (vehicle_id, bus_code, line_id, direction, lat, lng, status, driver_id, shift_id, updated_at)
  values (upper(p_bus_code), upper(p_bus_code), p_line_id, p_direction, s.lat, s.lng, 'in_service', auth.uid(), v_shift, now())
  on conflict (vehicle_id) do update set line_id = excluded.line_id, direction = excluded.direction,
    status = 'in_service', driver_id = excluded.driver_id, shift_id = excluded.shift_id, updated_at = now();
  return v_shift;
end $$;

create or replace function public.driver_push_position(p_lat double precision, p_lng double precision,
  p_heading real default null, p_speed_kmh real default null)
returns void language plpgsql security definer set search_path = public as $$
declare v_shift public.shifts;
begin
  select * into v_shift from public.shifts where driver_id = auth.uid() and ended_at is null
  order by started_at desc limit 1;
  if v_shift.id is null then raise exception 'No active shift'; end if;
  if p_lat not between 30 and 38 or p_lng not between 7 and 12 then raise exception 'Position outside Tunisia'; end if;
  update public.live_vehicles set lat = p_lat, lng = p_lng, heading = p_heading, speed_kmh = p_speed_kmh,
    updated_at = now() where vehicle_id = v_shift.bus_code and shift_id = v_shift.id;
  insert into public.position_history (shift_id, lat, lng, speed_kmh) values (v_shift.id, p_lat, p_lng, p_speed_kmh);
end $$;

create or replace function public.driver_set_status(p_status text)
returns void language plpgsql security definer set search_path = public as $$
begin
  update public.live_vehicles set status = p_status, updated_at = now()
  where driver_id = auth.uid() and shift_id in (select id from public.shifts where driver_id = auth.uid() and ended_at is null);
end $$;

create or replace function public.driver_end_shift()
returns void language plpgsql security definer set search_path = public as $$
begin
  delete from public.live_vehicles where driver_id = auth.uid();
  update public.shifts set ended_at = now() where driver_id = auth.uid() and ended_at is null;
end $$;

-- ---------- Report functions ----------------------------------------
create or replace function public.create_report(p_type text, p_line_id text default null, p_vehicle_id text default null,
  p_station_id text default null, p_lat double precision default null, p_lng double precision default null,
  p_comment text default null)
returns public.reports language plpgsql security definer set search_path = public as $$
declare r public.reports; v_role text := public.my_role(); recent int;
begin
  if auth.uid() is null or v_role is null then raise exception 'Sign in to report'; end if;
  select count(*) into recent from public.reports where author_id = auth.uid() and created_at > now() - interval '10 minutes';
  if recent >= 5 then raise exception 'Too many reports, try again in a few minutes'; end if;
  insert into public.reports (type, line_id, vehicle_id, station_id, lat, lng, comment, author_id, by_driver)
  values (p_type, p_line_id, p_vehicle_id, p_station_id, p_lat, p_lng, nullif(trim(p_comment), ''), auth.uid(), v_role = 'driver')
  returning * into r;
  insert into public.report_confirmations (report_id, user_id) values (r.id, auth.uid());
  if v_role = 'driver' and p_type = 'breakdown' then
    update public.live_vehicles set status = 'breakdown' where driver_id = auth.uid();
  end if;
  return r;
end $$;

create or replace function public.confirm_report(p_report_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Sign in to confirm'; end if;
  insert into public.report_confirmations (report_id, user_id) values (p_report_id, auth.uid()) on conflict do nothing;
  if found then update public.reports set confirmations = confirmations + 1 where id = p_report_id; end if;
end $$;

create or replace function public.resolve_report(p_report_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  update public.reports r set status = 'resolved'
  where r.id = p_report_id and (
    r.author_id = auth.uid() or public.my_role() = 'admin' or
    exists (select 1 from public.live_vehicles v where v.driver_id = auth.uid() and v.vehicle_id = r.vehicle_id));
  update public.live_vehicles set status = 'in_service'
  where driver_id = auth.uid() and vehicle_id = (select vehicle_id from public.reports where id = p_report_id);
end $$;

-- Reports expire after 90 minutes; buses that stopped sending for 10 minutes disappear.
-- Schedule with pg_cron (Database → Extensions → pg_cron):
--   select cron.schedule('wassalni-cleanup', '*/5 * * * *', $$ select public.cleanup_live() $$);
create or replace function public.cleanup_live() returns void language sql security definer set search_path = public as $$
  update public.reports set status = 'resolved' where status = 'active' and created_at < now() - interval '90 minutes';
  delete from public.live_vehicles where updated_at < now() - interval '10 minutes';
$$;

-- ---------- Realtime -------------------------------------------------
alter publication supabase_realtime add table public.live_vehicles;
alter publication supabase_realtime add table public.reports;

-- ---------- Operator: create a driver account -----------------------
-- 1) Authentication → Users → Add user:  email = d-1024@drivers.wassalni.tn, password = (temporary)
-- 2) Then run:  select public.admin_make_driver('d-1024@drivers.wassalni.tn', 'D-1024', 'Hichem Ben Salah');
create or replace function public.admin_make_driver(p_email text, p_code text, p_name text)
returns void language plpgsql security definer set search_path = public as $$
begin
  update public.profiles set role = 'driver', driver_code = upper(p_code), full_name = p_name
  where id = (select id from auth.users where email = lower(p_email));
  if not found then raise exception 'No auth user with email %', p_email; end if;
end $$;
revoke execute on function public.admin_make_driver(text, text, text) from public, anon, authenticated;
