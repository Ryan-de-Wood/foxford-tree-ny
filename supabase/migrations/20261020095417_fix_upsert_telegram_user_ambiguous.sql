CREATE OR REPLACE FUNCTION public.upsert_telegram_user(
  p_telegram_id bigint,
  p_first_name text,
  p_username text,
  p_start_param text,
  p_external_user_id text,
  p_source text,
  p_referred_by text
) RETURNS TABLE(id uuid, telegram_id bigint, first_name text, referral_code text, has_active_wish boolean)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
declare
  v_user public.users%rowtype;
  v_referral text;
begin
  select u.* into v_user from public.users u where u.telegram_id = p_telegram_id;
  if not found then
    v_referral := upper(substr(encode(gen_random_bytes(6), 'hex'), 1, 8));
    insert into public.users (telegram_id, first_name, username, start_param, external_user_id, source, referred_by, referral_code)
    values (p_telegram_id, p_first_name, p_username, p_start_param, p_external_user_id, p_source, p_referred_by, v_referral)
    returning * into v_user;
  else
    update public.users set first_name = coalesce(p_first_name, first_name), username = coalesce(p_username, username),
    start_param = coalesce(p_start_param, start_param), external_user_id = coalesce(p_external_user_id, external_user_id),
    source = coalesce(p_source, source), last_seen_at = now(), updated_at = now()
    where id = v_user.id returning * into v_user;
  end if;
  return query select v_user.id, v_user.telegram_id, v_user.first_name, v_user.referral_code,
  exists(select 1 from public.wishes w where w.user_id = v_user.id and w.is_active = true and w.is_seed = false) as has_active_wish;
end;
$function$;
