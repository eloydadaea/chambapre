-- =====================================================================
-- ChambaPre (@chambapre.pe) — Fix de Aprobación de Pagos Yape/Plin -> Pro
-- Ejecutar en Supabase SQL Editor (requiere haber ejecutado admin_rls.sql)
-- =====================================================================

-- 1. Permitir al admin consultar perfiles (para resolver user_id por correo si hace falta)
drop policy if exists "Admin read profiles" on public.profiles;
create policy "Admin read profiles"
  on public.profiles
  for select
  using (public.is_chambapre_admin());

-- 2. Reafirmar políticas RLS del admin sobre user_plans y payment_requests
drop policy if exists "Admin read user plans" on public.user_plans;
create policy "Admin read user plans"
  on public.user_plans for select
  using (public.is_chambapre_admin());

drop policy if exists "Admin insert user plans" on public.user_plans;
create policy "Admin insert user plans"
  on public.user_plans for insert
  with check (public.is_chambapre_admin());

drop policy if exists "Admin update user plans" on public.user_plans;
create policy "Admin update user plans"
  on public.user_plans for update
  using (public.is_chambapre_admin())
  with check (public.is_chambapre_admin());

-- 3. RPC atómica y segura para aprobar un pago y activar Pase Postulante (Pro)
create or replace function public.approve_payment_request(p_request_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_req record;
  v_user_id uuid;
  v_days integer;
  v_expires timestamptz;
begin
  if not public.is_chambapre_admin() then
    raise exception 'No autorizado: solo el administrador puede aprobar pagos.';
  end if;

  select * into v_req
  from public.payment_requests
  where id = p_request_id;

  if not found then
    raise exception 'Solicitud de pago no encontrada.';
  end if;

  -- Resolver user_id: usar el guardado en la solicitud o buscar por correo en auth.users
  v_user_id := v_req.user_id;
  if v_user_id is null then
    select id into v_user_id
    from auth.users
    where lower(email) = lower(trim(v_req.email))
    order by created_at desc
    limit 1;
  end if;

  if v_user_id is null then
    raise exception 'No existe una cuenta registrada con el correo %. Pide al usuario registrarse primero.', v_req.email;
  end if;

  v_days := case when v_req.plan_selected = 'quarterly_29' then 90 else 30 end;
  v_expires := now() + make_interval(days => v_days);

  -- Marcar solicitud como aprobada y vincular user_id si faltaba
  update public.payment_requests
  set status = 'approved',
      user_id = v_user_id
  where id = p_request_id;

  -- Activar o extender Pase Postulante en user_plans
  insert into public.user_plans (user_id, plan, pro_expires_at, last_reset_month, updated_at)
  values (v_user_id, 'pro', v_expires, to_char(now(), 'YYYY-MM'), now())
  on conflict (user_id) do update
    set plan = 'pro',
        pro_expires_at = greatest(coalesce(public.user_plans.pro_expires_at, now()), now()) + make_interval(days => v_days),
        last_reset_month = to_char(now(), 'YYYY-MM'),
        updated_at = now();

  return jsonb_build_object(
    'ok', true,
    'user_id', v_user_id,
    'plan', 'pro',
    'pro_expires_at', v_expires
  );
end;
$$;

grant execute on function public.approve_payment_request(uuid) to authenticated;

-- 4. Reparación inmediata: activar Pro a todas las solicitudes YA aprobadas
--    (usa DISTINCT ON para evitar error 21000 si un mismo usuario tiene 2+ pagos aprobados)
insert into public.user_plans (user_id, plan, pro_expires_at, last_reset_month, updated_at)
select distinct on (coalesce(pr.user_id, u.id))
  coalesce(pr.user_id, u.id) as resolved_user_id,
  'pro',
  now() + make_interval(days => case when pr.plan_selected = 'quarterly_29' then 90 else 30 end),
  to_char(now(), 'YYYY-MM'),
  now()
from public.payment_requests pr
left join auth.users u on lower(u.email) = lower(trim(pr.email))
where pr.status = 'approved'
  and coalesce(pr.user_id, u.id) is not null
order by
  coalesce(pr.user_id, u.id),
  case when pr.plan_selected = 'quarterly_29' then 90 else 30 end desc,
  pr.created_at desc
on conflict (user_id) do update
  set plan = 'pro',
      pro_expires_at = greatest(coalesce(public.user_plans.pro_expires_at, now()), excluded.pro_expires_at),
      updated_at = now();
