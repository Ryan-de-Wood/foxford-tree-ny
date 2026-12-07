# Инструкция для разработчиков: подключение к Telegram и Active Users

Пошаговое руководство по подключению Mini App «Ёлка желаний» к Telegram-боту и к сервису аналитики Active Users.

## Содержание

1. [Архитектура авторизации](#1-архитектура-авторизации)
2. [Подключение бота через BotFather](#2-подключение-бота-через-botfather)
3. [Настройка секретов](#3-настройка-секретов)
4. [Замена имени бота в конфигурации](#4-замена-имени-бота-в-конфигурации)
5. [Проверка авторизации](#5-проверка-авторизации)
6. [Подключение Active Users](#6-подключение-active-users)
7. [Реферальные ссылки](#7-реферальные-ссылки)
8. [Диагностика проблем](#8-диагностика-проблем)

---

## 1. Архитектура авторизации

Приложение работает **только внутри Telegram**. Демо-режима нет.

Поток входа:

```
Telegram Mini App
   │  window.Telegram.WebApp.initData  (подписанные данные пользователя)
   ▼
Фронтенд (src/services/api.ts → authenticate())
   │  POST /functions/v1/telegram-auth  { initData, startParam }
   ▼
Edge Function supabase/functions/telegram-auth
   │  1. Проверка подписи HMAC-SHA256 с TELEGRAM_BOT_TOKEN (окно 24 часа)
   │  2. Разбор start_param (см. раздел 6 и 7)
   │  3. Создание/обновление пользователя через RPC upsert_telegram_user
   ▼
Ответ: { user, sessionToken }
   │  sessionToken — подписанный JWT (срок 7 дней)
   ▼
Фронтенд хранит токен и передаёт его в заголовке x-session-token
   во всех последующих запросах (my-wish, create-wish, update-wish и др.)
```

Ключевые файлы:

| Файл | Назначение |
|---|---|
| `src/services/telegram.ts` | Работа с Telegram SDK: `initData`, `start_param`, haptic, deep link |
| `src/services/api.ts` | HTTP-запросы; `authenticate()` — обмен initData на session token |
| `src/features/auth/AuthContext.tsx` | Логика входа при старте приложения |
| `supabase/functions/telegram-auth/index.ts` | Проверка подписи, разбор start_param, выдача токена |
| `supabase/functions/_shared/utils.ts` | `verifyTelegramInitData`, `signSessionToken`, cors-заголовки |

Деплой edge functions выполняется автоматически при изменении файлов в `supabase/functions/` (единым вызовом через MCP-инструмент `deploy_edge_functions`). Supabase CLI не используется.

---

## 2. Подключение бота через BotFather

1. Откройте [@BotFather](https://t.me/BotFather) в Telegram.
2. `/newbot` — создайте бота, задайте имя и username. Username понадобится на шаге 4.
3. Получите **Bot Token** (вида `123456789:AA...`) — он пойдёт в секреты (раздел 3).
4. Настройте Mini App:
   - `/newapp` → выберите бота → загрузите описание и иконку → укажите **URL развёрнутого приложения** (адрес production-сборки, например `https://<project>.supabase.co` или ваш домен).
   - Альтернатива: `/setmenubutton` → URL приложения — кнопка меню будет открывать Mini App.
5. В `/newapp` BotFather также предложит задать **short name** приложения (одно слово, латиницей) — оно входит в ссылку запуска `https://t.me/<bot>/<short_name>`. Запишите его: оно используется в конфиге (раздел 4, поле `appShortName`).

## 3. Настройка секретов

Секреты задаются в **Supabase Dashboard → Edge Functions → Secrets** (или через управление секретами проекта). Это серверные переменные, они никогда не попадают во фронтенд.

| Секрет | Обязателен | Описание |
|---|---|---|
| `TELEGRAM_BOT_TOKEN` | Да | Токен бота из BotFather. Нужен для проверки подписи initData в `telegram-auth`. Без него функция отвечает `Server not configured`. |
| `ADMIN_TELEGRAM_IDS` | Для админки | Telegram ID модераторов через запятую (например `123456,789012`). Узнаётся у бота [@userinfobot](https://t.me/userinfobot). |

Переменные фронтенда (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`) уже настроены в `.env` и в окружении — менять их не нужно.

После добавления/изменения секретов пере-deploy edge functions не требуется: секреты читаются при каждом вызове.

## 4. Замена имени бота в конфигурации

В файле `src/config/campaignConfig.ts` замените плейсхолдер на реальный username бота (без `@`):

```ts
botUsername: 'YOLKA_BOT_USERNAME',  // ← заменить на 'my_real_bot'
```

Там же проверьте:

- `appShortName` — short name Mini App из BotFather (по умолчанию `'yolka'`).
- `appStartAppPayload` — значение `startapp` в deep link, если пользователь открыл приложение не по ссылке (по умолчанию `'start'`).

Эти поля используются функцией `getAppDeepLink()` (`src/services/telegram.ts`), которая строит ссылки вида:

```
https://t.me/<botUsername>/<appShortName>?startapp=<payload>
```

Если username не заменить, кнопки «Поделиться» и реферальные ссылки будут вести на несуществующего бота.

## 5. Проверка авторизации

1. Соберите и задеплойте приложение (`npm run build`).
2. Откройте бота в Telegram и запустите Mini App.
3. Ожидаемое поведение:
   - открывается главный экран с ёлкой, шапка «Ёлка желаний / 2027», счётчик шаров работает;
   - при первом входе в таблице `users` появляется строка с вашим `telegram_id`.
4. Быстрые проверки:
   - Открытие ссылки на приложение **вне Telegram** (обычный браузер) показывает экран «Приложение должно открываться внутри Telegram.» — это норма.
   - Если внутри Telegram видна та же ошибка — проверьте секрет `TELEGRAM_BOT_TOKEN` и, что деплой `telegram-auth` выполнен после последнего изменения кода.
   - Таблица `users` заполняется автоматически (`users.telegram_id`), отдельной регистрации нет.

## 6. Подключение Active Users

Active Users — сервис аналитики/атрибуции. Он передаёт идентификатор пользователя через параметр запуска Mini App, а приложение сохраняет его в колонку `users.external_user_id`.

### Как это работает

```
Ссылка из Active Users
https://t.me/<botUsername>/<appShortName>?startapp=ext_<ID>
                                                     │
                                    Telegram кладёт всё после startapp
                                    в initDataUnsafe.start_param
                                                     ▼
                        Edge Function telegram-auth разбирает start_param:
                          ext_<ID>  → users.external_user_id = <ID>
                          ref_<code> → users.referred_by = <code>
                          иное      → users.source = значение
```

Место разбора: `supabase/functions/telegram-auth/index.ts` (блок «Разбор start_param»). Запись в базу: RPC `upsert_telegram_user`, колонки `external_user_id`, `referred_by`, `source` (таблица `users`).

### Пошаговое подключение

1. **Сформируйте ссылку кампании в Active Users.** Целевая ссылка — deep link приложения с суффиксом `ext_`:
   ```
   https://t.me/<botUsername>/<appShortName>?startapp=ext_<external_id>
   ```
   где `<external_id>` — идентификатор источника/кампании, который выдаёт Active Users (цифры или строка без пробелов).
2. **Разошлите/разместите ссылку** в материалах кампании Active Users.
3. **Проверьте запись.** Откройте ссылку в Telegram под тестовым аккаунтом, затем выполните в SQL-редакторе Supabase:
   ```sql
   SELECT telegram_id, external_user_id, source, referred_by, created_at
   FROM users
   ORDER BY created_at DESC
   LIMIT 10;
   ```
   У тестового пользователя должна быть заполнена колонка `external_user_id`.
4. **Отчётность.** Все пользователи, пришедшие через Active Users, имеют непустой `users.external_user_id` — используйте это условие для отчётов/выгрузок.

### Важные детали

- `external_user_id` записывается **только при первом входе** пользователя (при апсерте нового пользователя). Если пользователь уже существует, повторный вход по другой ссылке не перезапишет атрибуцию — это защищает от перезатирания источника.
- Один Telegram-пользователь = одна строка в `users`. Повторные входы обновляют только имя/username.

## 7. Реферальные ссылки

Встроенная механика «поделись с другом» работает по той же схеме, но с префиксом `ref_`:

```
https://t.me/<botUsername>/<appShortName>?startapp=ref_<referral_code>
```

- `<referral_code>` — персональный код пользователя из `users.referral_code`.
- Ссылку строит `getAppDeepLink()` в `src/services/telegram.ts`.
- При входе нового пользователя по такой ссылке его `users.referred_by` получает код пригласившего.

Ссылки вида `ext_...` и `ref_...` взаимоисключающи: в `start_param` может быть только одно значение.

## 8. Диагностика проблем

| Симптом | Причина | Решение |
|---|---|---|
| «Приложение должно открываться внутри Telegram.» внутри Telegram | `initData` пустой — Mini App открыт не через Telegram-клиент или устаревший клиент | Запустить через официальное приложение Telegram (не веб-версию), проверить, что ссылка ведёт именно на Mini App |
| «Не удалось авторизоваться» / лог `Invalid Telegram signature` | Неверный `TELEGRAM_BOT_TOKEN` или initData старше 24 часов | Проверить секрет, перезапустить приложение |
| «Server not configured» | Не задан секрет `TELEGRAM_BOT_TOKEN` | Добавить секрет в Supabase Dashboard → Edge Functions → Secrets |
| Ссылка «Поделиться» ведёт на несуществующего бота | Не заменён `botUsername` в `campaignConfig.ts` | Заменить плейсхолдер (раздел 4) |
| `external_user_id` не записывается | Пользователь уже существовал до перехода по ссылке; либо суффикс не `ext_` | Проверить формат ссылки; атрибуция фиксируется только при первом входе |

Логи edge functions: Supabase Dashboard → Edge Functions → выбрать функцию → Logs.
