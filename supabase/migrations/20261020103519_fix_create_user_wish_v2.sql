CREATE OR REPLACE FUNCTION public.create_user_wish(
  p_user_id uuid, p_wish_text text, p_category_id text,
  p_ornament_color text, p_ornament_pattern text, p_idempotency_key text
) RETURNS TABLE(id uuid, wish_text text, category_id text, ornament_color text, ornament_pattern text,
  moderation_status text, contest_status text, is_seed boolean, created_at timestamp with time zone)
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
declare
  v_existing uuid;
  v_wish_id uuid;
  v_wish_text text;
  v_category_id text;
  v_ornament_color text;
  v_ornament_pattern text;
  v_moderation_status text;
  v_contest_status text;
  v_is_seed boolean;
  v_created_at timestamptz;
  v_text text := trim(p_wish_text);
begin
  if v_text is null or char_length(v_text) < 5 or char_length(v_text) > 120 then
    raise exception 'invalid_wish_length';
  end if;
  if p_idempotency_key is null or char_length(p_idempotency_key) < 4 then
    raise exception 'invalid_idempotency_key';
  end if;

  select wi.wish_id into v_existing
  from public.wish_idempotency wi
  where wi.key = p_idempotency_key and wi.user_id = p_user_id;

  if found then
    return query
      select w.id, w.wish_text, w.category_id, w.ornament_color, w.ornament_pattern,
             w.moderation_status, w.contest_status, w.is_seed, w.created_at
      from public.wishes w
      where w.id = v_existing;
    return;
  end if;

  if exists(select 1 from public.wishes w where w.user_id = p_user_id and w.is_active = true and w.is_seed = false) then
    raise exception 'active_wish_exists';
  end if;

  insert into public.wishes (user_id, wish_text, category_id, ornament_color, ornament_pattern,
    moderation_status, contest_status, is_seed, is_active)
  values (p_user_id, v_text, p_category_id, p_ornament_color, p_ornament_pattern,
    'pending', 'not_participating', false, true)
  returning wishes.id, wishes.wish_text, wishes.category_id, wishes.ornament_color, wishes.ornament_pattern,
    wishes.moderation_status, wishes.contest_status, wishes.is_seed, wishes.created_at
  into v_wish_id, v_wish_text, v_category_id, v_ornament_color, v_ornament_pattern,
    v_moderation_status, v_contest_status, v_is_seed, v_created_at;

  insert into public.wish_idempotency (key, user_id, wish_id)
  values (p_idempotency_key, p_user_id, v_wish_id);

  return query
    select v_wish_id, v_wish_text, v_category_id, v_ornament_color, v_ornament_pattern,
           v_moderation_status, v_contest_status, v_is_seed, v_created_at;
end;
$function$;
