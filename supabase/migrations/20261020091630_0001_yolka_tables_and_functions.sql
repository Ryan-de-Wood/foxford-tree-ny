/*
# Ёлка желаний — таблицы и функции

1. Новые таблицы
- users, categories, wishes, moderation_events, partners, app_settings, wish_idempotency, admin_users.
2. Функции (SECURITY DEFINER)
- is_admin() — проверка флага администратора.
- upsert_telegram_user — создание/обновление пользователя после проверки initData.
- create_user_wish — создание желания с проверками длины и идемпотентности.
- update_user_wish — редактирование желания со сбросом в pending.
- get_my_wish — получение своего желания.
- moderate_wish — модерирование (только админ).
- select_winners — выбор победителей (только админ).
3. View public_wishes — только одобренные, без приватных полей.
4. Seed: категории, партнёры, настройки, демонстрационные шары.
*/

create extension if not exists pgcrypto;

-- Таблицы
create table if not exists public.users (
  id uuid primary key default gen_random_uuid(),
  telegram_id bigint not null unique,
  external_user_id text,
  first_name text,
  username text,
  start_param text,
  referral_code text unique,
  referred_by text,
  source text,
  first_seen_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_users_telegram_id on public.users(telegram_id);
create index if not exists idx_users_referral_code on public.users(referral_code);

create table if not exists public.categories (
  id text primary key,
  title text not null,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.wishes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.users(id) on delete cascade,
  category_id text references public.categories(id),
  wish_text text not null,
  ornament_color text not null,
  ornament_pattern text not null,
  moderation_status text not null default 'pending',
  contest_status text not null default 'not_participating',
  moderation_reason text,
  moderator_comment text,
  is_seed boolean not null default false,
  is_active boolean not null default true,
  published_at timestamptz,
  selected_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint wish_length_check check (char_length(trim(wish_text)) between 5 and 120),
  constraint moderation_status_check check (moderation_status in ('pending','approved','rejected','needs_edit')),
  constraint contest_status_check check (contest_status in ('not_participating','waiting_draw','selected','not_selected'))
);
create unique index if not exists one_active_wish_per_user on public.wishes(user_id) where is_active = true and is_seed = false;
create index if not exists idx_wishes_moderation_status on public.wishes(moderation_status);
create index if not exists idx_wishes_created_at on public.wishes(created_at desc);
create index if not exists idx_wishes_user_id on public.wishes(user_id);
create index if not exists idx_wishes_approved on public.wishes(moderation_status, is_active) where moderation_status = 'approved' and is_active = true;

create table if not exists public.moderation_events (
  id uuid primary key default gen_random_uuid(),
  wish_id uuid not null references public.wishes(id) on delete cascade,
  moderator_id uuid,
  previous_status text,
  new_status text not null,
  reason text,
  created_at timestamptz not null default now()
);
create index if not exists idx_mod_events_wish_id on public.moderation_events(wish_id);
create index if not exists idx_mod_events_created_at on public.moderation_events(created_at desc);

create table if not exists public.partners (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  logo_url text,
  website_url text,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.app_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.wish_idempotency (
  key text primary key,
  user_id uuid not null references public.users(id) on delete cascade,
  wish_id uuid references public.wishes(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.admin_users (
  auth_uid uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  created_at timestamptz not null default now()
);

-- Функция is_admin (создаётся до политик, которые её используют)
create or replace function public.is_admin()
returns boolean
language sql
security definer
stable
as $$
  select exists (select 1 from public.admin_users a where a.auth_uid = auth.uid());
$$;

-- View public_wishes
create or replace view public.public_wishes as
select w.id, w.wish_text, w.category_id, w.ornament_color, w.ornament_pattern, w.is_seed, w.published_at
from public.wishes w
where w.moderation_status = 'approved' and w.is_active = true;

-- RLS на все таблицы
alter table public.users enable row level security;
alter table public.categories enable row level security;
alter table public.wishes enable row level security;
alter table public.moderation_events enable row level security;
alter table public.partners enable row level security;
alter table public.app_settings enable row level security;
alter table public.wish_idempotency enable row level security;
alter table public.admin_users enable row level security;

-- SECURITY DEFINER функции
create or replace function public.upsert_telegram_user(
  p_telegram_id bigint, p_first_name text, p_username text, p_start_param text,
  p_external_user_id text, p_source text, p_referred_by text
)
returns table (id uuid, telegram_id bigint, first_name text, referral_code text, has_active_wish boolean)
language plpgsql security definer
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
language plpgsql security definer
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
language plpgsql security definer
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
language sql security definer
as $$
  select id, wish_text, category_id, ornament_color, ornament_pattern, moderation_status, contest_status,
    moderation_reason, moderator_comment, is_seed, created_at, updated_at, published_at
  from public.wishes where user_id = p_user_id and is_active = true and is_seed = false
  order by created_at desc limit 1;
$$;

create or replace function public.moderate_wish(p_wish_id uuid, p_moderator_uid uuid, p_new_status text, p_reason text)
returns void
language plpgsql security definer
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
language plpgsql security definer
as $$
begin
  if not public.is_admin() then raise exception 'not_admin'; end if;
  update public.wishes set contest_status = 'selected', selected_at = now(), updated_at = now() where id = any(p_wish_ids);
  update public.wishes set contest_status = 'not_selected', updated_at = now() where id <> all(p_wish_ids) and contest_status = 'waiting_draw';
end;
$$;

-- Seed данные
insert into public.categories (id, title, sort_order, is_active) values
  ('study','Учёба',1,true),('languages','Языки',2,true),('it','IT и технологии',3,true),
  ('creativity','Творчество',4,true),('sport','Спорт',5,true),('science','Наука',6,true),
  ('communication','Общение',7,true),('other','Другое',8,true)
on conflict (id) do nothing;

insert into public.partners (title, logo_url, website_url, sort_order, is_active)
select * from (values ('Партнёр проекта', null, 'https://example.com', 1, true)) as t(title, logo_url, website_url, sort_order, is_active)
where not exists (select 1 from public.partners);

insert into public.app_settings (key, value) values
  ('campaign', jsonb_build_object('campaignTitle','Ёлка желаний','campaignYear',2026,'submissionDeadline','2026-12-20T23:59:59+03:00','winnersAnnouncementDate','2026-12-28T12:00:00+03:00','submissionsEnabled',true)),
  ('faq', jsonb_build_array(
    jsonb_build_object('question','Кто может участвовать?','answer','В проекте могут участвовать школьники через Telegram Mini App.'),
    jsonb_build_object('question','Сколько желаний можно добавить?','answer','Одно активное желание от пользователя.'),
    jsonb_build_object('question','Когда желание появится на ёлке?','answer','После прохождения модерации.'),
    jsonb_build_object('question','Можно ли изменить желание?','answer','До одобрения — да, после изменения статус снова станет «На проверке».'),
    jsonb_build_object('question','Почему желание не прошло проверку?','answer','Причина указывается в разделе «Мой шар».'),
    jsonb_build_object('question','Когда будут объявлены результаты?','answer','Результаты объявляются 28 декабря.'),
    jsonb_build_object('question','Как связаться с организаторами?','answer','Напишите боту проекта в Telegram.')
  )),
  ('rules', jsonb_build_array('Участвовать можно один раз.','От одного пользователя принимается одно желание.','Желание должно отвечать на вопрос «Чему ты хочешь научиться?».','Не указывай персональные данные.','Все желания проходят проверку.','Приём желаний заканчивается 20 декабря.','Результаты будут объявлены 28 декабря.','Полные юридические правила будут опубликованы отдельной ссылкой.')),
  ('links', jsonb_build_object('fullRulesUrl','https://example.com/rules','resultsUrl','https://example.com/results','shareText','Я повесил(а) желание на новогоднюю ёлку. Добавь своё!')),
  ('texts', jsonb_build_object('projectDescription','Ёлка желаний — новогодний проект о мечтах, знаниях и новых навыках. Напиши, чему хочешь научиться, оформи свой шар и добавь его на общую ёлку.'))
on conflict (key) do nothing;

insert into public.wishes (wish_text, category_id, ornament_color, ornament_pattern, moderation_status, contest_status, is_seed, is_active, published_at)
select * from (values
  ('Научиться программировать на Python','it','blue','stars','approved','not_participating',true,true,now()),
  ('Свободно говорить по-английски','languages','gold','dots','approved','not_participating',true,true,now()),
  ('Научиться кататься на скейтборде','sport','red','stripes','approved','not_participating',true,true,now()),
  ('Нарисовать свой первый комикс','creativity','pink','snowflakes','approved','not_participating',true,true,now()),
  ('Собрать собственного робота','science','green','stars','approved','not_participating',true,true,now()),
  ('Научиться играть на гитаре','creativity','purple','dots','approved','not_participating',true,true,now()),
  ('Пробежать первые 5 километров','sport','red','solid','approved','not_participating',true,true,now()),
  ('Снять короткометражный фильм','creativity','gold','snowflakes','approved','not_participating',true,true,now())
) as t(wish_text, category_id, ornament_color, ornament_pattern, moderation_status, contest_status, is_seed, is_active, published_at)
where not exists (select 1 from public.wishes where is_seed = true);
