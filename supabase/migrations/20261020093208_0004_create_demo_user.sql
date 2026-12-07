/*
# Создание демо-пользователя для тестового режима

Создаёт запись в таблице users с telegram_id = 999999999 для использования
в тестовом режиме без привязки к Telegram.
*/

insert into public.users (telegram_id, first_name, username, start_param, referral_code, source)
values (999999999, 'Демо-пользователь', 'demo_user', 'demo', 'DEMO0001', 'demo')
on conflict (telegram_id) do update set first_name = excluded.first_name, last_seen_at = now();
