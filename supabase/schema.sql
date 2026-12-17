-- Jalankan di Supabase → SQL Editor

create table public.vehicles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  plate text not null,
  name text not null,
  type text,
  tank_capacity numeric not null default 100 check (tank_capacity > 0),
  status text not null default 'aktif' check (status in ('aktif','nonaktif')),
  created_at timestamptz not null default now(),
  unique (user_id, plate)
);

create table public.fuel_logs (
  id bigint generated always as identity primary key,
  vehicle_id uuid not null references public.vehicles(id) on delete cascade,
  logged_at timestamptz not null default now(),
  fuel_liters numeric not null check (fuel_liters >= 0),
  engine_on boolean not null default false,
  op_hours numeric not null default 0 check (op_hours >= 0)  -- jam operasional pada rekaman ini
);
create index fuel_logs_vehicle_time_idx on public.fuel_logs (vehicle_id, logged_at desc);
create index fuel_logs_time_idx on public.fuel_logs (logged_at);

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text,
  updated_at timestamptz not null default now()
);

-- Profil otomatis dibuat saat user mendaftar
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, new.raw_user_meta_data ->> 'full_name')
  on conflict (id) do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Row Level Security: tiap user hanya melihat datanya sendiri
alter table public.vehicles  enable row level security;
alter table public.fuel_logs enable row level security;
alter table public.profiles  enable row level security;

create policy "vehicles_own" on public.vehicles
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "fuel_logs_own" on public.fuel_logs
  for all using (exists (select 1 from public.vehicles v where v.id = vehicle_id and v.user_id = auth.uid()))
  with check (exists (select 1 from public.vehicles v where v.id = vehicle_id and v.user_id = auth.uid()));

create policy "profiles_own" on public.profiles
  for all using (id = auth.uid()) with check (id = auth.uid());

-- Realtime untuk gauge & grafik
alter publication supabase_realtime add table public.fuel_logs;

-- (Opsional) Data contoh 30 hari untuk semua kendaraan milik user yang login.
-- Dipanggil dari tombol "Muat data contoh" di halaman Profil (supabase.rpc).
create or replace function public.seed_demo_logs() returns void
language sql security invoker as $$
  insert into public.fuel_logs (vehicle_id, logged_at, fuel_liters, engine_on, op_hours)
  select v.id,
         d + make_interval(hours => h),
         greatest(5, v.tank_capacity * (0.9 - 0.6 * random())),
         random() > 0.4,
         round((random() * 0.9)::numeric, 2)
  from public.vehicles v,
       generate_series((current_date - 30)::timestamp, current_date::timestamp, interval '1 day') d,
       generate_series(6, 18, 4) h
  where v.user_id = auth.uid();
$$;
