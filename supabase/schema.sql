-- ==========================================================
-- ChambaPre (@chambapre.pe) — Supabase PostgreSQL Schema
-- ==========================================================

-- 1. Tabla de convocatorias (internships)
create table if not exists public.internships (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  company text not null,
  short_name text,
  company_initials text not null default 'CP',
  company_accent text not null default '#047857',
  logo_url text,
  type text not null check (type in ('pre', 'pro')),
  sector text not null check (sector in ('privado', 'publico')),
  modality text not null check (modality in ('presencial', 'hibrido', 'remoto')),
  area text not null,
  city_region text not null check (city_region in ('Lima', 'Remoto', 'Provincias')),
  location_detail text not null,
  deadline date not null,
  stipend text,
  summary text not null,
  responsibilities jsonb not null default '[]'::jsonb,
  requirements jsonb not null default '[]'::jsonb,
  benefits jsonb not null default '[]'::jsonb,
  apply_url text,
  apply_email text,
  apply_subject text,
  featured boolean not null default false,
  published_at date not null default current_date,
  created_at timestamptz not null default now()
);

create index if not exists idx_internships_deadline on public.internships (deadline asc);
create index if not exists idx_internships_filters on public.internships (type, sector, modality, city_region);

-- 2. Tabla de suscriptores de alertas (subscribers)
create table if not exists public.subscribers (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  contact_channel text not null check (contact_channel in ('email', 'whatsapp')),
  contact_value text not null,
  career text not null,
  cycle text not null,
  internship_type text not null check (internship_type in ('pre', 'pro', 'ambas')),
  created_at timestamptz not null default now()
);

create index if not exists idx_subscribers_created_at on public.subscribers (created_at desc);

-- 3. Row Level Security (RLS)
alter table public.internships enable row level security;
alter table public.subscribers enable row level security;

-- Lectura pública de convocatorias activas
create policy "Public read internships"
  on public.internships
  for select
  using (true);

-- Inserción pública de alertas desde /alertas
create policy "Public insert subscribers"
  on public.subscribers
  for insert
  with check (true);

-- Nota: Para /admin en producción, protege las políticas de INSERT/UPDATE/DELETE
-- de internships con Supabase Auth (ej. auth.role() = 'authenticated').
