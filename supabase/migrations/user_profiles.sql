-- =====================================================================
-- ChambaPre (@chambapre.pe) — Migración: Perfiles de Usuario y OAuth
-- Ejecutar en Supabase SQL Editor después de schema.sql, freemium.sql y growth_and_analytics.sql
-- =====================================================================

-- 1. Tabla profiles conectada a auth.users
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  username text unique,
  email text,
  phone text default '',
  avatar_url text,
  career text default 'Ingeniería / TI',
  cycle text default '7mo ciclo',
  university text default '',
  target_type text not null default 'ambas' check (target_type in ('pre', 'pro', 'ambas')),
  linkedin_url text default '',
  theme_preference text not null default 'light' check (theme_preference in ('light', 'dark', 'system')),
  alerts_enabled boolean not null default false,
  alerts_channel text not null default 'email' check (alerts_channel in ('email', 'whatsapp', 'both')),
  updated_at timestamptz not null default now()
);

create index if not exists idx_profiles_username on public.profiles (username);

-- 2. Row Level Security (RLS)
alter table public.profiles enable row level security;

create policy "Users view own profile"
  on public.profiles
  for select
  using (auth.uid() = id);

create policy "Users insert own profile"
  on public.profiles
  for insert
  with check (auth.uid() = id);

create policy "Users update own profile"
  on public.profiles
  for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

create policy "Users delete own profile"
  on public.profiles
  for delete
  using (auth.uid() = id);

-- 3. Trigger automático al registrarse (Email o Google OAuth)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  extracted_name text;
  extracted_avatar text;
  generated_ref text;
begin
  extracted_name := coalesce(
    new.raw_user_meta_data ->> 'full_name',
    new.raw_user_meta_data ->> 'name',
    split_part(coalesce(new.email, ''), '@', 1),
    'Estudiante'
  );

  extracted_avatar := coalesce(
    new.raw_user_meta_data ->> 'avatar_url',
    new.raw_user_meta_data ->> 'picture'
  );

  insert into public.profiles (id, full_name, email, avatar_url, updated_at)
  values (new.id, extracted_name, new.email, extracted_avatar, now())
  on conflict (id) do nothing;

  -- Crear fila inicial en user_plans si la tabla existe
  if to_regclass('public.user_plans') is not null then
    generated_ref := 'CP-' || upper(substr(replace(new.id::text, '-', ''), 1, 6));
    insert into public.user_plans (user_id, plan, referral_code)
    values (new.id, 'free', generated_ref)
    on conflict (user_id) do nothing;
  end if;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
