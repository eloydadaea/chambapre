-- =====================================================================
-- ChambaPre (@chambapre.pe) — Políticas RLS de Administrador (/admin)
-- Reemplaza 'tu-admin@chambapre.pe' EN UNA SOLA LÍNEA abajo antes de ejecutar.
-- =====================================================================

-- Helper centralizado: cambia únicamente este correo por tu cuenta admin de Supabase Auth
create or replace function public.is_chambapre_admin()
returns boolean
language sql
stable
as $$
  select lower(coalesce(auth.jwt() ->> 'email', '')) = lower('tu-admin@chambapre.pe');
$$;

-- 1. internships: lectura total (incluyendo draft y archived) + escritura completa
drop policy if exists "Admin full access internships" on public.internships;
create policy "Admin full access internships"
  on public.internships
  for all
  using (public.is_chambapre_admin())
  with check (public.is_chambapre_admin());

-- 2. payment_requests: ver solicitudes Yape/Plin y aprobar/rechazar
drop policy if exists "Admin read payment requests" on public.payment_requests;
create policy "Admin read payment requests"
  on public.payment_requests
  for select
  using (public.is_chambapre_admin());

drop policy if exists "Admin update payment requests" on public.payment_requests;
create policy "Admin update payment requests"
  on public.payment_requests
  for update
  using (public.is_chambapre_admin())
  with check (public.is_chambapre_admin());

-- 3. user_plans: conteo exacto Free vs Pro y activación de Pase Postulante
drop policy if exists "Admin read user plans" on public.user_plans;
create policy "Admin read user plans"
  on public.user_plans
  for select
  using (public.is_chambapre_admin());

drop policy if exists "Admin update user plans" on public.user_plans;
create policy "Admin update user plans"
  on public.user_plans
  for update
  using (public.is_chambapre_admin())
  with check (public.is_chambapre_admin());

drop policy if exists "Admin insert user plans" on public.user_plans;
create policy "Admin insert user plans"
  on public.user_plans
  for insert
  with check (public.is_chambapre_admin());

-- 4. analytics_events: lectura de Métricas B2B
drop policy if exists "Admin read analytics events" on public.analytics_events;
create policy "Admin read analytics events"
  on public.analytics_events
  for select
  using (public.is_chambapre_admin());

-- 5. subscribers: lectura de suscriptores de alertas
drop policy if exists "Admin read subscribers" on public.subscribers;
create policy "Admin read subscribers"
  on public.subscribers
  for select
  using (public.is_chambapre_admin());
