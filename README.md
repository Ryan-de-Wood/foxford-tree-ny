# Ёлка желаний — Telegram Mini App

Новогодний проект для школьников: пользователь пишет, чему хочет научиться в новом году, оформляет желание как новогодний шар и вешает его на общую виртуальную ёлку. Желания проходят модерацию перед публикацией.

## Технологии

- React + TypeScript + Vite
- React Router
- Supabase (PostgreSQL, Edge Functions, RLS)
- Telegram Mini Apps SDK
- Lucide React (иконки)
- CSS с design tokens (без Tailwind)

## Настройка

### 1. Telegram Bot

1. Создайте бота через [@BotFather](https://t.me/BotFather).
2. Получите **Bot Token**.
3. Через BotFather настройте Mini App:
   - `/newapp` — укажите название и URL вашего развёрнутого приложения.
   - Или используйте Menu Button: `/setmenubutton`.

### 2. Environment Variables

В файле `.env` уже настроены переменные Supabase:

```
VITE_SUPABASE_URL=https://<project>.supabase.co
VITE_SUPABASE_ANON_KEY=<anon-key>
```

Для Edge Functions (серверные переменные, НЕ попадают в frontend):

- `TELEGRAM_BOT_TOKEN` — токен бота от BotFather.
- `ADMIN_TELEGRAM_IDS` — список Telegram ID администраторов через запятую (например: `123456,789012`).

Эти переменные настраиваются в Supabase Dashboard → Edge Functions → Secrets.

### 3. Конфигурация

Все ключевые параметры редактируются в файлах:

- `src/config/campaignConfig.ts` — даты кампании, лимиты, ссылки, deep link.
- `src/config/contentConfig.ts` — тексты интерфейса, подсказки, описание проекта.
- `src/config/wishCategories.ts` — категории желаний.
- `src/config/ornamentConfig.ts` — цвета и узоры шаров.
- `src/config/faqConfig.ts` — правила и FAQ.

Дополнительно в базе данных (таблица `app_settings`) хранятся:
- даты кампании;
- тексты;
- FAQ;
- ссылки на юридические документы;
- флаг включения/выключения приёма заявок.

### 4. Административная панель

Доступна по маршруту `/admin` (ссылка не показывается обычным пользователям).

Доступ настраивается через переменную `ADMIN_TELEGRAM_IDS` — список Telegram ID модераторов.

В панели доступны:
- очередь модерации (одобрить / отклонить / needs_edit);
- список всех желаний с фильтрами;
- статистика (пользователи, желания, pending/approved);
- управление партнёрами;
- настройки проекта;
- экспорт в CSV.

### 5. База данных

Миграции применяются автоматически через Supabase MCP. Схема включает:

- `users` — Telegram-пользователи (проверенный telegram_id, referral, source).
- `categories` — категории желаний.
- `wishes` — желания (текст, оформление, статусы модерации и конкурса, is_seed).
- `moderation_events` — журнал модерации.
- `partners` — партнёры проекта.
- `app_settings` — настройки в JSONB.
- `wish_idempotency` — ключи идемпотентности.
- `admin_users` — связь с Supabase Auth для администраторов.
- `public_wishes` — view с только одобренными желаниями (без приватных полей).

### Безопасность

- RLS включён на всех таблицах.
- Публичный доступ — только к одобренным желаниям (без user_id, telegram_id, имени и т.п.).
- Пользовательские операции (создание, редактирование) выполняются через SECURITY DEFINER функции с проверками.
- Модерация доступна только администраторам (проверка через `ADMIN_TELEGRAM_IDS` и `is_admin()`).
- Telegram initData проверяется на сервере (HMAC-SHA256).
- Session token — подписанный JWT с user_id и telegram_id.
- Идемпотентность при создании желания.
- Автоматический фильтр подозрительного контента (телефоны, ссылки, нецензурная лексика).

### Авторизация

Приложение работает только внутри Telegram Mini App. При открытии оно получает подписанные данные Telegram, отправляет их на серверную функцию `telegram-auth`, проверяет подпись и создаёт или обновляет пользователя. Открытие вне Telegram показывает сообщение о необходимости запустить приложение через Telegram.

Подробная инструкция для подключения Telegram и Active Users находится в [`README_DEVELOPERS.md`](README_DEVELOPERS.md).

### Запуск

```bash
npm install
npm run dev      # разработка
npm run build    # production-сборка
```

### Структура проекта

```
src/
  app/          — App, router
  pages/        — страницы (Tree, Create, MyWish, Project, Rules, Admin)
  components/   — переиспользуемые компоненты
  features/     — auth, campaign
  config/       — конфигурационные файлы
  services/     — telegram, supabase, api
  types/        — TypeScript типы
  styles/       — CSS tokens, base, components

supabase/
  functions/    — Edge Functions
  config.toml   — конфигурация функций
```
