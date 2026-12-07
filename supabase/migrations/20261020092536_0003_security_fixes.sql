/*
# Исправления безопасности

1. View public_wishes — переключение на SECURITY INVOKER, чтобы RLS таблицы wishes применялась корректно.
2. Функции — установка search_path = public для всех SECURITY DEFINER функций.
3. Функции модерации — ограничение EXECUTE только для authenticated (moderate_wish, select_winners).
4. Пользовательские функции (upsert_telegram_user, create_user_wish, update_user_wish, get_my_wish) —
   остаются callable для anon/authenticated, но вызываются только через Edge Functions с service role key.
*/

-- View: security invoker
create or replace view public.public_wishes
with (security_invoker = true) as
select w.id, w.wish_text, w.category_id, w.ornament_color, w.ornament_pattern, w.is_seed, w.published_at
from public.wishes w
where w.moderation_status = 'approved' and w.is_active = true;

-- Функции: фикс search_path
create or replace function public.is_admin()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (select 1 from public.admin_users a where a.auth_uid = auth.uid());
$$;

create or replace function public.upsert_telegram_user(
  p_telegram_id bigint, p_first_name text, p_username text, p_start_param text,
  p_external_user_id text, p_source text, p_referred_by text
)
returns table (id uuid, telegram_id bigint, first_name text, referral_code text, has_active_wish boolean)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user public.users%rowtype;
  v_referral text;
begin
  select * into v_user from public.users where telegram_id = p_telegram_id;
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
    exists(select 1 from public.wishes where user_id = v_user.id and is_active = true and is_seed = false) as has_active_wish;
end;
$$;

create or replace function public.create_user_wish(
  p_user_id uuid, p_wish_text text, p_category_id text, p_ornament_color text,
  p_ornament_pattern text, p_idempotency_key text
)
returns table (id uuid, wish_text text, category_id text, ornament_color text, ornament_pattern text,
  moderation_status text, contest_status text, is_seed boolean, created_at timestamptz)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_existing uuid; v_wish public.wishes%rowtype; v_text text := trim(p_wish_text);
begin
  if v_text is null or char_length(v_text) < 5 or char_length(v_text) > 120 then raise exception 'invalid_wish_length'; end if;
  if p_idempotency_key is null or char_length(p_idempotency_key) < 4 then raise exception 'invalid_idempotency_key'; end if;
  select wish_id into v_existing from public.wish_idempotency where key = p_idempotency_key and user_id = p_user_id;
  if found then
    return query select w.id, w.wish_text, w.category_id, w.ornament_color, w.ornament_pattern, w.moderation_status, w.contest_status, w.is_seed, w.created_at from public.wishes w where w.id = v_existing;
    return;
  end if;
  if exists(select 1 from public.wishes where user_id = p_user_id and is_active = true and is_seed = false) then
    raise exception 'active_wish_exists';
  end if;
  insert into public.wishes (user_id, wish_text, category_id, ornament_color, ornament_pattern, moderation_status, contest_status, is_seed, is_active)
  values (p_user_id, v_text, p_category_id, p_ornament_color, p_ornament_pattern, 'pending', 'not_participating', false, true)
  returning * into v_wish;
  insert into public.wish_idempotency (key, user_id, wish_id) values (p_idempotency_key, p_user_id, v_wish.id);
  return query select v_wish.id, v_wish.wish_text, v_wish.category_id, v_wish.ornament_color, v_wish.ornament_pattern, v_wish.moderation_status, v_wish.contest_status, v_wish.is_seed, v_wish.created_at;
end;
$$;

create or replace function public.update_user_wish(
  p_wish_id uuid, p_user_id uuid, p_wish_text text, p_ornament_color text, p_ornament_pattern text
)
returns table (id uuid, moderation_status text, updated_at timestamptz)
language plpgsql
security definer
set search_path = public
as $$
declare v_wish public.wishes%rowtype; v_text text := trim(p_wish_text);
begin
  select * into v_wish from public.wishes where id = p_wish_id and user_id = p_user_id and is_active = true and is_seed = false;
  if not found then raise exception 'wish_not_found'; end if;
  if v_wish.moderation_status = 'approved' then raise exception 'approved_cannot_edit'; end if;
  if v_text is not null and char_length(v_text) between 5 and 120 then
    update public.wishes set wish_text = v_text, ornament_color = coalesce(p_ornament_color, ornament_color),
      ornament_pattern = coalesce(p_ornament_pattern, ornament_pattern), moderation_status = 'pending',
      moderation_reason = null, moderator_comment = null, updated_at = now()
    where id = p_wish_id returning * into v_wish;
  elsif p_ornament_color is not null or p_ornament_pattern is not null then
    update public.wishes set ornament_color = coalesce(p_ornament_color, ornament_color),
      ornament_pattern = coalesce(p_ornament_pattern, ornament_pattern), updated_at = now()
    where id = p_wish_id returning * into v_wish;
  end if;
  return query select v_wish.id, v_wish.moderation_status, v_wish.updated_at;
end;
$$;

create or replace function public.get_my_wish(p_user_id uuid)
returns table (id uuid, wish_text text, category_id text, ornament_color text, ornament_pattern text,
  moderation_status text, contest_status text, moderation_reason text, moderator_comment text,
  is_seed boolean, created_at timestamptz, updated_at timestamptz, published_at timestamptz)
language sql
security definer
set search_path = public
as $$
  select id, wish_text, category_id, ornament_color, ornament_pattern, moderation_status, contest_status,
    moderation_reason, moderator_comment, is_seed, created_at, updated_at, published_at
  from public.wishes where user_id = p_user_id and is_active = true and is_seed = false
  order by created_at desc limit 1;
$$;

create or replace function public.moderate_wish(p_wish_id uuid, p_moderator_uid uuid, p_new_status text, p_reason text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare v_prev text; v_wish public.wishes%rowtype;
begin
  if not public.is_admin() then raise exception 'not_admin'; end if;
  if p_new_status not in ('approved','rejected','needs_edit') then raise exception 'invalid_status'; end if;
  if p_new_status in ('rejected','needs_edit') and (p_reason is null or char_length(trim(p_reason)) < 3) then raise exception 'reason_required'; end if;
  select * into v_wish from public.wishes where id = p_wish_id;
  if not found then raise exception 'wish_not_found'; end if;
  v_prev := v_wish.moderation_status;
  update public.wishes set moderation_status = p_new_status, moderation_reason = p_reason, moderator_comment = p_reason,
    contest_status = case when p_new_status = 'approved' then 'waiting_draw' else contest_status end,
    published_at = case when p_new_status = 'approved' and published_at is null then now() else published_at end,
    updated_at = now()
  where id = p_wish_id;
  insert into public.moderation_events (wish_id, moderator_id, previous_status, new_status, reason)
  values (p_wish_id, p_moderator_uid, v_prev, p_new_status, p_reason);
end;
$$;

create or replace function public.select_winners(p_wish_ids uuid[])
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then raise exception 'not_admin'; end if;
  update public.wishes set contest_status = 'selected', selected_at = now(), updated_at = now() where id = any(p_wish_ids);
  update public.wishes set contest_status = 'not_selected', updated_at = now() where id <> all(p_wish_ids) and contest_status = 'waiting_draw';
end;
$$;

-- Ограничение EXECUTE для админских функций
revoke execute on function public.moderate_wish(uuid, uuid, text, text) from anon, authenticated;
grant execute on function public.moderate_wish(uuid, uuid, text, text) to authenticated;

revoke execute on function public.select_winners(uuid[]) from anon, authenticated;
grant execute on function public.select_winners(uuid[]) to authenticated;
