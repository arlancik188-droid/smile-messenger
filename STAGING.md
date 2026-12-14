# Smile 1.2 — безопасный staging и переход на Google Drive

Этот документ описывает **отдельный** staging-контур. Он не меняет `smile-messenger.onrender.com`, публичный Release `v1.0.0` и Drive namespace `smile-main`.

## Что уже подготовлено в коде

- `server/driveStore.js` — OAuth → приватная папка Drive → resumable upload БД и медиа → restore до приёма Socket.IO → lazy-download утерянных медиа → ежедневные и ручные снапшоты.
- `render.staging.yaml` — отдельный сервис `smile-messenger-staging`, `SMILE_BACKUP_NAMESPACE=smile-staging`, `SMILE_REQUIRE_DRIVE=true`, healthcheck `/api/health`, `autoDeploy: false`.
- `render.yaml` — production auto-deploy выключен до приёмки staging; Drive обязателен при следующем production-запуске.
- Владелец закрепляется один раз только за точным латинским ником **`ApJIaH`**. Повторный bootstrap возвращает HTTP `409`.
- В Google Drive создана отдельная приватная папка **`Smile 1.2 — staging artifacts`** для APK/отчётов. У неё один владелец и нет публичной permission. Серверная БД в неё не смешивается: с минимальным OAuth scope `drive.file` сервер создаёт собственную папку `Smile Messenger — smile-staging`.

## 1. Получить OAuth для сервера (один раз)

Секреты не отправляйте в чат и не сохраняйте в репозиторий.

1. В [Google Cloud Console](https://console.cloud.google.com/) создайте проект, например `Smile Staging`, и включите **Google Drive API**.
2. Откройте **APIs & Services → OAuth consent screen**:
   - User Type: **External**; укажите название и свой email;
   - добавьте scope **`https://www.googleapis.com/auth/drive.file`** — он даёт доступ только к файлам/папкам, созданным этим OAuth-клиентом;
   - пока приложение в режиме Testing, добавьте свой Gmail в **Test users**;
   - для постоянного сервера переведите **Publishing status → In production**. В режиме Testing refresh token у External-приложения может истечь через 7 дней. Для личного проекта предупреждение о непроверенном приложении можно принять самостоятельно; публичная верификация бренда не требуется, если её отдельно не запросит Google.
3. **APIs & Services → Credentials → Create Credentials → OAuth client ID**:
   - Application type: **Web application**;
   - Authorized redirect URI: **`https://developers.google.com/oauthplayground`**.
4. Откройте [Google OAuth 2.0 Playground](https://developers.google.com/oauthplayground):
   - ⚙️ → включите **Use your own OAuth credentials** → введите Client ID и Client Secret;
   - в Step 1 укажите/выберите **`https://www.googleapis.com/auth/drive.file`** → **Authorize APIs** → войдите в тот же Google-аккаунт;
   - в Step 2 нажмите **Exchange authorization code for tokens**;
   - сохраните **Refresh token** только для следующего шага. Не используйте Access token: он живёт около часа.

> Почему `GOOGLE_DRIVE_FOLDER_ID` оставлен пустым: с `drive.file` сервер сам создаёт и затем видит свою приватную папку. ID папки, созданной другим приложением, без широкого scope `https://www.googleapis.com/auth/drive` ему не нужен и может быть недоступен.

## 2. Запустить отдельный Render staging

### Через Blueprint

1. После push ветки `main` откройте **Render Dashboard → New → Blueprint** и выберите `arlancik188-droid/smile-messenger`.
2. Branch: `main`; **Blueprint Path:** `render.staging.yaml`; Blueprint Name: `smile-1-2-staging`.
3. Когда Render попросит `sync: false` значения, введите напрямую в dashboard:
   - `GOOGLE_CLIENT_ID`;
   - `GOOGLE_CLIENT_SECRET`;
   - `GOOGLE_REFRESH_TOKEN`.
4. Остальные поля уже заданы. В частности:
   - `GOOGLE_DRIVE_FOLDER_ID=` (пусто);
   - `SMILE_BACKUP_NAMESPACE=smile-staging`;
   - `SMILE_REQUIRE_DRIVE=true`;
   - `SMILE_OWNER_SETUP_KEY` генерируется Render автоматически.
5. Нажмите **Deploy Blueprint** и дождитесь **Live**.

Если ваша версия Render UI не предлагает Blueprint Path, создайте **New → Web Service** вручную: Root Directory `server`, Build `npm ci --omit=dev`, Start `node server.js`, Health Check Path `/api/health`, затем добавьте переменные из `render.staging.yaml`.

**Не нажимайте Manual Deploy на существующем `smile-messenger` (production).**

## 3. Приёмка живого Drive

1. Откройте `https://smile-messenger-staging.onrender.com/api/health` (фактический домен может иметь суффикс). Ожидается HTTP `200`:

   ```json
   {"status":"ok","persistence":"google-drive","required":true,"pending":false}
   ```

   HTTP `503` означает, что сервер честно сообщает о проблеме Drive, а не молча перешёл на временный диск.

2. В **Render → Environment** раскройте автоматически созданный `SMILE_OWNER_SETUP_KEY`.
3. На экране входа staging нажмите **«🛡️ Первичная настройка владельца»**, вставьте ключ и задайте сильный пароль. Ник должен остаться `ApJIaH`.
4. Создайте два тестовых аккаунта, личный чат, фото, голосовое и видеокружок. Проверьте аудио- и видеозвонок.
5. В **Smile Control → Drive и аудит** нажмите **«Создать копию сейчас»**. В списке должна появиться `smile-staging-backup-manual-…json`; статус медиа — `pending: 0, failed: 0`.
6. Проверьте восстановление после потери ephemeral-диска:
   - сделайте **Manual Deploy → Deploy latest commit** у **staging** (новый инстанс получает новый временный диск);
   - без повторной регистрации откройте старый чат и старое фото/голосовое;
   - `/api/health` снова должен вернуть `google-drive`, а `/api/stats` — прежние счётчики.
7. Убедитесь, что в **production** `https://smile-messenger.onrender.com/api/stats` счётчики не изменились от этих тестов.

## 4. Что нужно перед production

Production до сих пор содержит данные на старом временном диске. Сам переход на v1.2 не сможет восстановить файлы, которые уже исчезли при замене контейнера.

Перед cutover обязательно:

1. Через Render Shell старого работающего сервиса скопируйте `server/data/db.json` и весь `server/uploads/` в защищённое локальное хранилище. Проверьте количество файлов, JSON и хеши.
2. Импортируйте эту копию в новый контур **до** переключения пользователей; `migrateDatabase()` сохраняет ники, хеши паролей, чаты и сообщения, а `backfillLocalUploads()` копирует медиа в Drive.
3. Проверьте вход существующего пользователя без сброса пароля и открытие старого вложения.
4. Только после отдельного подтверждения обновите production config/APK и Release. До этого все production-адреса и `v1.0.0` остаются прежними.

## Локальный запуск с теми же переменными

Для Docker Compose скопируйте `.env.example` в локальный `.env` (он в `.gitignore`) и выполните:

```bash
docker compose up -d --build
curl -fsS http://127.0.0.1:3000/api/health
```

Для обычного `node server.js` переменные передаются через окружение процесса; `server/.env` автоматически не читается, чтобы не добавлять скрытую зависимость от dotenv.
