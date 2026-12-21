-- =====================================================================
-- ChambaPre (@chambapre.pe) — Migración Freemium ("Pase Postulante")
-- Ejecutar en Supabase SQL Editor después de supabase/schema.sql
-- =====================================================================

-- 1. Columnas B2B destacadas en internships
alter table public.internships
  add column if not exists is_featured boolean not null default false,
  add column if not exists featured_until date;

create index if not exists idx_internships_featured
  on public.internships (is_featured desc, deadline asc);

-- 2. Tabla de planes de usuario (user_plans)
create table if not exists public.user_plans (
  user_id uuid primary key references auth.users(id) on delete cascade,
  plan text not null default 'free' check (plan in ('free', 'pro')),
  pro_expires_at timestamptz,
  cv_analyses_used_month integer not null default 0,
  last_reset_month text not null default to_char(now(), 'YYYY-MM'),
  updated_at timestamptz not null default now()
);

-- 3. Tabla de postulaciones ("Mi Chamba")
create table if not exists public.applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  internship_id uuid references public.internships(id) on delete set null,
  title text not null,
  company text not null,
  url text,
  deadline date,
  status text not null default 'saved' check (status in ('saved', 'applied', 'interview', 'offer', 'rejected')),
  cv_version_note text default '',
  notes text default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_applications_user_status
  on public.applications (user_id, status, created_at desc);

-- 4. Tabla de solicitudes de pago manual Yape / Plin (payment_requests)
create table if not exists public.payment_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  email text not null,
  plan_selected text not null check (plan_selected in ('monthly_15', 'quarterly_29')),
  operation_code text not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now()
);

create index if not exists idx_payment_requests_status
  on public.payment_requests (status, created_at desc);

-- 5. Row Level Security (RLS)
alter table public.user_plans enable row level security;
alter table public.applications enable row level security;
alter table public.payment_requests enable row level security;

-- user_plans: cada usuario lee/actualiza su propio registro (el cambio a 'pro' debe gestionarse desde admin/service_role)
create policy "Users read own plan"
  on public.user_plans for select
  using (auth.uid() = user_id);

create policy "Users insert own free plan"
  on public.user_plans for insert
  with check (auth.uid() = user_id and plan = 'free');

create policy "Users update own monthly usage"
  on public.user_plans for update
  using (auth.uid() = user_id);

-- applications: cada usuario gestiona únicamente sus propias postulaciones
create policy "Users manage own applications"
  on public.applications for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- payment_requests: cualquier usuario autenticado (o visitante con correo) puede registrar su solicitud de Yape/Plin
create policy "Public insert payment requests"
  on public.payment_requests for insert
  with check (true);

create policy "Users read own payment requests"
  on public.payment_requests for select
  using (auth.uid() = user_id);

-- Nota para /admin:
-- Para aprobar pagos y destacar vacantes desde /admin con Supabase Auth,
-- otorga permisos de administrador mediante Custom Claims o políticas para tu correo admin:
-- Example: (auth.jwt() ->> 'email') = 'tu-admin@chambapre.pe'
