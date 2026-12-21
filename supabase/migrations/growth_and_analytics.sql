-- =====================================================================
-- ChambaPre (@chambapre.pe) — Migración: Crecimiento, Borradores y Analítica B2B
-- Ejecutar en Supabase SQL Editor después de schema.sql y freemium.sql
-- =====================================================================

-- 1. Referidos en user_plans
alter table public.user_plans
  add column if not exists referral_code text unique,
  add column if not exists referred_by text,
  add column if not exists referrals_count integer not null default 0;

-- 2. Estado de publicación (borradores /publicar y scrapers) y zona de Lima en internships
alter table public.internships
  add column if not exists status text not null default 'published'
    check (status in ('published', 'draft', 'archived')),
  add column if not exists zone text,
  add column if not exists wants_featured boolean not null default false;

create index if not exists idx_internships_status_zone
  on public.internships (status, city_region, zone, deadline asc);

-- 3. Tabla de analítica B2B y búsquedas sin resultados (analytics_events)
create table if not exists public.analytics_events (
  id uuid primary key default gen_random_uuid(),
  event_type text not null check (event_type in ('apply_click', 'zero_result_search', 'view_detail')),
  internship_id text,
  company text,
  search_query text,
  utm_source text,
  utm_medium text,
  utm_campaign text,
  created_at timestamptz not null default now()
);

create index if not exists idx_analytics_events_type_date
  on public.analytics_events (event_type, created_at desc);

-- 4. Row Level Security (RLS)
alter table public.analytics_events enable row level security;

-- Inserción pública de eventos de analítica desde la web
create policy "Public insert analytics events"
  on public.analytics_events
  for insert
  with check (true);

-- Inserción pública de borradores enviados por empresas desde /publicar
create policy "Public submit draft internships"
  on public.internships
  for insert
  with check (status = 'draft');

-- Nota para /admin:
-- La lectura de analytics_events y la aprobación/publicación de borradores
-- deben restringirse a usuarios administradores autenticados en Supabase Auth.
