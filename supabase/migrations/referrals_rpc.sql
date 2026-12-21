-- =====================================================================
-- ChambaPre (@chambapre.pe) — Acreditación automática de Referidos (RPC)
-- Cada 3 referidos acreditados extiende Pase Postulante Pro por 7 días.
-- =====================================================================

create or replace function public.claim_referral(ref_code text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  current_uid uuid := auth.uid();
  clean_code text := upper(trim(coalesce(ref_code, '')));
  existing_referred_by text;
  inviter_uid uuid;
  new_ref_count integer;
  reward_granted boolean := false;
  current_expiry timestamptz;
begin
  if current_uid is null then
    return jsonb_build_object('claimed', false, 'reason', 'NOT_AUTHENTICATED');
  end if;

  if length(clean_code) < 3 then
    return jsonb_build_object('claimed', false, 'reason', 'INVALID_CODE');
  end if;

  -- Asegurar que el usuario actual tenga fila en user_plans
  insert into public.user_plans (user_id, plan, referral_code)
  values (
    current_uid,
    'free',
    'CP-' || upper(substr(replace(current_uid::text, '-', ''), 1, 6))
  )
  on conflict (user_id) do nothing;

  -- Verificar si ya fue referido anteriormente
  select referred_by
    into existing_referred_by
    from public.user_plans
   where user_id = current_uid;

  if existing_referred_by is not null and length(trim(existing_referred_by)) > 0 then
    return jsonb_build_object('claimed', false, 'reason', 'ALREADY_CLAIMED');
  end if;

  -- Buscar al invitador por referral_code (evitando auto-referido)
  select user_id, pro_expires_at
    into inviter_uid, current_expiry
    from public.user_plans
   where upper(referral_code) = clean_code
     and user_id <> current_uid
   limit 1;

  if inviter_uid is null then
    return jsonb_build_object('claimed', false, 'reason', 'INVITER_NOT_FOUND_OR_SELF');
  end if;

  -- Marcar referred_by en el usuario actual
  update public.user_plans
     set referred_by = clean_code,
         updated_at = now()
   where user_id = current_uid;

  -- Incrementar contador de referidos del invitador
  update public.user_plans
     set referrals_count = coalesce(referrals_count, 0) + 1,
         updated_at = now()
   where user_id = inviter_uid
  returning referrals_count into new_ref_count;

  -- Recompensa automática cada múltiplo de 3 referidos (+7 días Pro)
  if new_ref_count > 0 and (new_ref_count % 3 = 0) then
    update public.user_plans
       set plan = 'pro',
           pro_expires_at = greatest(coalesce(current_expiry, now()), now()) + interval '7 days',
           updated_at = now()
     where user_id = inviter_uid;
    reward_granted := true;
  end if;

  return jsonb_build_object(
    'claimed', true,
    'inviter_referrals_count', new_ref_count,
    'reward_granted', reward_granted
  );
end;
$$;

grant execute on function public.claim_referral(text) to authenticated;
