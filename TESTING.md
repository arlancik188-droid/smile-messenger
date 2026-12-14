# Приёмка Smile 1.2 — staging-кандидат

Дата протокола: **14 декабря 2026**. База репозитория: **`1c6970c`**; код Smile 1.2 — **`0109009`**, финальный CI/Docker gate — **`7b5fa21`**.

> **Граница проверки:** локальный сервер, production-CSP preview, точный Android Socket.IO-клиент, реальный Docker container в CI и подписанный APK 1.2 проверены. Production `smile-messenger.onrender.com`, оба публичных config-зеркала, `/home/user/Smile.apk` и GitHub Release `v1.0.0` не изменялись. Живой Render + Google Drive ещё требует OAuth и отдельного staging-деплоя по [STAGING.md](STAGING.md).

## 1. Сервер, хранилище и безопасность

| Проверка | Результат | Метод / показатель |
|---|---|---|
| Syntax и формат патча | ✅ | `npm run check --prefix server`, `git diff --check`, YAML/actionlint |
| Backend / security / mocked Drive | ✅ **20 / 20** | `npm test --prefix server`; REST, Socket.IO, миграция v1, restore/backfill/retry, приватность admin API |
| Задержка Socket.IO | ✅ | **4.3 ms** в финальном интеграционном прогоне; **114 ms** личное сообщение между двумя Chromium-клиентами; **4 ms** полный JVM smoke |
| Production-режим и security headers | ✅ | `NODE_ENV=production`, строгий CSP `script-src 'self'` без `unsafe-eval`, `Cache-Control: no-cache`, Permissions-Policy, `/api/health` |
| Атомарный профиль | ✅ | Последняя ревизия выигрывает при параллельных изменениях; отправленная `badges` остаётся единственным источником главного badge |
| Модерация без чтения переписки | ✅ | Блок/разблок, отзыв сессий, временный пароль, приватный аудит; REST/Socket закрыты до смены пароля; тела DM, токены и хеши не возвращаются |
| Владелец | ✅ | Только точный латинский `ApJIaH`; одноразовый bootstrap; повтор — **409** |

## 2. Браузерная приёмка на production CSP

Обе Playwright-серии используют CSP-безопасный polling через `page.evaluate()`, без ослабления CSP и без `wait_for_function()` string predicates.

### Основная серия — `scripts/browser_e2e.py`

✅ Два независимых клиента, регистрация и вход; личный чат <1 с; ссылки, «печатает…», ✓✓; фото/файлы; голосовое и плеер со скоростями; кружок 640×640 и смена камеры во время непрерывного REC; Discord-профиль, полка значков и Bloody John; группа; видеозвонок и split-media аудиозвонок; camera/mic controls; восстановление сессии; темы.

✅ Адаптивные проверки **320 / 390 / 720 / 740 / 1280 px**, отсутствие горизонтального overflow и браузерных ошибок.

### Owner-серия — `scripts/owner_browser_e2e.py`

✅ Одноразовый bootstrap `ApJIaH`, live-объявление, мгновенный отзыв сессии, принудительная замена временного пароля, блокировка/разблокировка, аудит и 390 px Smile Control.

### Визуальный контроль

Проверены свежие `artifacts/09-round-recording.png`, `10-voice-recording.png`, `12-audio-call-no-placeholder.png`, `15-forced-password-mobile.png`, `17-owner-control-mobile.png`: REC и таймеры видимы, toast не перекрывает controls, forced-password modal читается целиком, аудиозвонок показывает аватар/таймер/волну вместо чёрного video placeholder.

## 3. Контракт Android

- Точная библиотека **`io.socket:socket.io-client:2.1.1`** проверена JVM smoke-скриптом `scripts/JavaSocketSmoke.java`: auth, распознавание `EVENT_CONNECT_ERROR` с `unauthorized`, `chat:new`, `msg:new`, `call:invite`, `call:media`. Финальный результат: **OK, 4 ms** (предыдущий холодный прогон — 43 ms).
- **JDK 17** с полным `jlink`: `assembleDebug`, `lintDebug`, `lintVitalRelease`, `assembleRelease` — **BUILD SUCCESSFUL**.
- Android Lint: **0 ошибок, 11 предупреждений** (зависимости с более новыми версиями, осознанный cleartext для ручного LAN/dev URL, локализация/совместимость ресурсов и неиспользуемые ресурсы).
- Локальные SharedPreferences с сессией исключены из Android cloud backup и device-to-device transfer; `allowBackup=false`.
- Маршрут звука: аудиозвонок стартует на динамике уха, видеозвонок — на громкой связи; доступно ручное переключение, Bluetooth/headset fallback и `setCommunicationDevice()` на API 31+; audio mode/focus восстанавливаются после звонка. Реальное акустическое поведение требует проверки на телефоне.

## 4. Подписанный APK 1.2 — не публичный Release

- Файл: `artifacts/Smile-1.2-preview.apk`; размер **2 846 281 байт**; SHA-256 **`72159e37e8d974ccada611e771e7a8c747548f45e03f4d1c178a6ca6d532d4ad`**.
- APK финального CI run: `artifacts/Smile-1.2-ci-7b5fa21.apk`; размер также **2 846 281 байт**; SHA-256 **`80cc6a06e231401094938b63835724dfd2e2b6c79846b907c32e9f5233e57798`**. Подписной блок отличается временем подписания, а все **398 payload-entries** совпали с локальным APK по CRC32 и размеру.
- Полный отчёт подписи/метаданных: `artifacts/Smile-1.2-APK-verification.txt`; CRC и размеры всех **398** payload-entries сохранены в `artifacts/Smile-1.2-payload-crc.json`.
- Package: `com.smile.messenger`; **versionName `1.2`, versionCode `3`**; minSdk **24**, target/compile SDK **34**.
- Подпись: **APK Signature Scheme v2**, один RSA-2048 signer; SHA-256 сертификата **`7d70e679e519157aa64e286f888ddffb90a81b4ac308e9a0f309b089615b7977`** — тот же, что у предыдущих версий.
- ZIP integrity: ошибок нет; встроены production URL, `SmileAndroid/1.2`, native audio bridge, обработка `password_change_required` и уведомление «Голосовое сообщение».
- APK намеренно указывает на production URL, как будущий обновляемый клиент. **До cutover он загрузит старый серверный UI**, поэтому `/home/user/Smile.apk` (SHA-256 `53ee997654d7ac98a8038ee40a36510046a6615160c329f3d4262bcf69d45d65`) не заменён.

## 5. Контейнер и CI

- `Dockerfile` копирует и `server.js`, и `driveStore.js`, запускает Node 20 от непривилегированного `node`, объявляет volumes и `/api/health` healthcheck. Compose передаёт все Drive/owner переменные из `.env`.
- В sandbox нет Docker daemon, поэтому реальный container gate добавлен в GitHub Actions и пройден: `docker build` → старт от `node` → Docker health `healthy` → загрузка `driveStore.js` → production CSP → регистрация → `docker restart` → старый Bearer token и `/api/stats {users:1}` сохранились. Время job: **20 s**.
- Полный финальный run [**49340369774**](https://github.com/arlancik188-droid/smile-messenger/actions/runs/49340369774) на `7b5fa21` — **success**: server **8 s**, обе Chromium-приёмки **1 m 27 s**, Docker **20 s**, Android Debug/Lint/signed Release **1 m 40 s**. Предшествующий run **49338734963** на коде `0109009` также success; промежуточный run **49339855071** поймал опечатку `password` вместо `pass` только в новом Docker smoke payload и был исправлен.
- APK из run **49340369774** скачан и повторно проверен: тот же сертификат, versionCode 3 / 1.2, размер 2 846 281 байт и **398 / 398** совпадающих payload CRC32+size с локальным APK.
- Playwright закреплён в `scripts/requirements.txt`; actionlint и `git diff --check` чисты. Остаются только информационные GitHub runner annotations о переводе older action major versions с внутреннего Node 20 на Node 24; ошибок workflow нет.

## 6. Что остаётся для внешней приёмки

1. **Реальный Google Drive + Render staging:** выполнить OAuth и пункты 1–3 [STAGING.md](STAGING.md); подтвердить ручной snapshot, `pending: 0`, восстановление БД и вложений после нового ephemeral-диска. Mocked Drive и локальный Docker volume не заменяют живой OAuth/сеть/квоты Google Drive.
2. **Два физических Android-телефона:** установка поверх старой версии; сообщения и full-screen звонок при смахнутом процессе/после перезагрузки; маршруты ухо ↔ громкая связь ↔ Bluetooth; голосовые/кружки в актуальном WebView; аудио/видео между разными сетями (для строгого NAT может потребоваться TURN).
3. **Production cutover — только после отдельного подтверждения:** предварительно выгрузить текущие `db.json` и `uploads/`, проверить хеши и старый вход/вложение в новом контуре. Только затем менять config-зеркала, production URL, `/home/user/Smile.apk` и публичный Release.

## Ранее подтверждённый baseline

- v1.0.0: commit `14adde4`, docs `28980c0`; Actions **48999790431**, **49003759828**, **49003762352** — success.
- v1.1: commit `9affded`, docs `1c6970c`; Actions **49014537905** — success; Debug/Lint/signed Release и 397 payload CRC проверены.
- Read-only проверки production до и после push 1.2: старый `theme-color #0b0b18` и счётчики **5 users / 6 chats / 13 messages** сохранены; тестовые staging-аккаунты в production не создавались.
