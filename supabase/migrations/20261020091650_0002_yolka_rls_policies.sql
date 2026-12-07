/*
# Ёлка желаний — политики RLS

1. Политики доступа
- categories: публичное чтение активных.
- partners: публичное чтение активных.
- app_settings: публичное чтение.
- wishes: публичное чтение только одобренных; админ — полный доступ.
- users: админ — чтение.
- moderation_events: админ — полный доступ.
- admin_users: админ — чтение.
- wish_idempotency: админ — чтение.
2. Безопасность
- Публичный frontend видит только одобренные желания (через view public_wishes или напрямую).
- Пользовательские операции выполняются через SECURITY DEFINER функции (service role bypasses RLS).
- Админские операции — через Supabase Auth с проверкой is_admin().
*/

drop policy if exists "anon_read_categories" on public.categories;
create policy "anon_read_categories" on public.categories for select to anon, authenticated using (is_active = true);

drop policy if exists "anon_read_partners" on public.partners;
create policy "anon_read_partners" on public.partners for select to anon, authenticated using (is_active = true);

drop policy if exists "anon_read_settings" on public.app_settings;
create policy "anon_read_settings" on public.app_settings for select to anon, authenticated using (true);

drop policy if exists "anon_read_approved_wishes" on public.wishes;
create policy "anon_read_approved_wishes" on public.wishes for select to anon, authenticated using (moderation_status = 'approved' and is_active = true);

drop policy if exists "admin_all_wishes" on public.wishes;
create policy "admin_all_wishes" on public.wishes for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin_read_users" on public.users;
create policy "admin_read_users" on public.users for select to authenticated using (public.is_admin());

drop policy if exists "admin_mod_events_all" on public.moderation_events;
create policy "admin_mod_events_all" on public.moderation_events for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin_partners_all" on public.partners;
create policy "admin_partners_all" on public.partners for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin_categories_all" on public.categories;
create policy "admin_categories_all" on public.categories for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin_settings_write" on public.app_settings;
create policy "admin_settings_write" on public.app_settings for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin_read_idempotency" on public.wish_idempotency;
create policy "admin_read_idempotency" on public.wish_idempotency for select to authenticated using (public.is_admin());

drop policy if exists "admin_read_admin_users" on public.admin_users;
create policy "admin_read_admin_users" on public.admin_users for select to authenticated using (public.is_admin());
