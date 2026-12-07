-- Fix create_user_wish: ambiguous column references (PL/pgSQL variables vs table columns)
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
  returning id, wish_text, category_id, ornament_color, ornament_pattern,
    moderation_status, contest_status, is_seed, created_at
  into v_wish_id, v_wish_text, v_category_id, v_ornament_color, v_ornament_pattern,
    v_moderation_status, v_contest_status, v_is_seed, v_created_at;

  insert into public.wish_idempotency (key, user_id, wish_id)
  values (p_idempotency_key, p_user_id, v_wish_id);

  return query
    select v_wish_id, v_wish_text, v_category_id, v_ornament_color, v_ornament_pattern,
           v_moderation_status, v_contest_status, v_is_seed, v_created_at;
end;
$function$;

-- Fix update_user_wish: ambiguous column references
CREATE OR REPLACE FUNCTION public.update_user_wish(
  p_wish_id uuid, p_user_id uuid, p_wish_text text,
  p_ornament_color text, p_ornament_pattern text
) RETURNS TABLE(id uuid, moderation_status text, updated_at timestamp with time zone)
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
declare
  v_wish_id uuid;
  v_mod_status text;
  v_updated_at timestamptz;
  v_existing_status text;
  v_text text := trim(p_wish_text);
begin
  select w.id, w.moderation_status into v_wish_id, v_existing_status
  from public.wishes w
  where w.id = p_wish_id and w.user_id = p_user_id and w.is_active = true and w.is_seed = false;

  if v_wish_id is null then
    raise exception 'wish_not_found';
  end if;

  if v_existing_status = 'approved' then
    raise exception 'approved_cannot_edit';
  end if;

  if v_text is not null and char_length(v_text) between 5 and 120 then
    update public.wishes
      set wish_text = v_text,
          ornament_color = coalesce(p_ornament_color, wishes.ornament_color),
          ornament_pattern = coalesce(p_ornament_pattern, wishes.ornament_pattern),
          moderation_status = 'pending',
          moderation_reason = null,
          moderator_comment = null,
          updated_at = now()
    where wishes.id = p_wish_id
    returning wishes.id, wishes.moderation_status, wishes.updated_at
    into v_wish_id, v_mod_status, v_updated_at;
  elsif p_ornament_color is not null or p_ornament_pattern is not null then
    update public.wishes
      set ornament_color = coalesce(p_ornament_color, wishes.ornament_color),
          ornament_pattern = coalesce(p_ornament_pattern, wishes.ornament_pattern),
          updated_at = now()
    where wishes.id = p_wish_id
    returning wishes.id, wishes.moderation_status, wishes.updated_at
    into v_wish_id, v_mod_status, v_updated_at;
  end if;

  return query select v_wish_id, v_mod_status, v_updated_at;
end;
$function$;

-- Fix moderate_wish: ambiguous column references
CREATE OR REPLACE FUNCTION public.moderate_wish(
  p_wish_id uuid, p_moderator_uid uuid, p_new_status text, p_reason text
) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
declare
  v_prev text;
  v_wish_id uuid;
  v_mod_status text;
begin
  if not public.is_admin() then raise exception 'not_admin'; end if;
  if p_new_status not in ('approved','rejected','needs_edit') then raise exception 'invalid_status'; end if;
  if p_new_status in ('rejected','needs_edit') and (p_reason is null or char_length(trim(p_reason)) < 3) then
    raise exception 'reason_required';
  end if;

  select w.id, w.moderation_status into v_wish_id, v_mod_status
  from public.wishes w
  where w.id = p_wish_id;

  if v_wish_id is null then raise exception 'wish_not_found'; end if;

  v_prev := v_mod_status;

  update public.wishes
    set moderation_status = p_new_status,
        moderation_reason = p_reason,
        moderator_comment = p_reason,
        contest_status = case when p_new_status = 'approved' then 'waiting_draw' else wishes.contest_status end,
        published_at = case when p_new_status = 'approved' and wishes.published_at is null then now() else wishes.published_at end,
        updated_at = now()
  where wishes.id = p_wish_id;

  insert into public.moderation_events (wish_id, moderator_id, previous_status, new_status, reason)
  values (p_wish_id, p_moderator_uid, v_prev, p_new_status, p_reason);
end;
$function$;
