# Приёмка Smile 1.2 — staging-кандидат

Дата протокола: **14 декабря 2026**. База репозитория: **`1c6970c`**; результаты относятся к staging-коммиту Smile 1.2, содержащему этот протокол.

> **Граница проверки:** локальный сервер, production-CSP preview, точный Android Socket.IO-клиент и подписанный APK 1.2 проверены. Production `smile-messenger.onrender.com`, оба публичных config-зеркала, `/home/user/Smile.apk` и GitHub Release `v1.0.0` не изменялись. Живой Render + Google Drive ещё требует OAuth и отдельного staging-деплоя по [STAGING.md](STAGING.md).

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
- Полный отчёт подписи/метаданных: `artifacts/Smile-1.2-APK-verification.txt`; CRC и размеры всех **398** payload-entries сохранены в `artifacts/Smile-1.2-payload-crc.json` для сравнения с CI APK.
- Package: `com.smile.messenger`; **versionName `1.2`, versionCode `3`**; minSdk **24**, target/compile SDK **34**.
- Подпись: **APK Signature Scheme v2**, один RSA-2048 signer; SHA-256 сертификата **`7d70e679e519157aa64e286f888ddffb90a81b4ac308e9a0f309b089615b7977`** — тот же, что у предыдущих версий.
- ZIP integrity: ошибок нет; встроены production URL, `SmileAndroid/1.2`, native audio bridge, обработка `password_change_required` и уведомление «Голосовое сообщение».
- APK намеренно указывает на production URL, как будущий обновляемый клиент. **До cutover он загрузит старый серверный UI**, поэтому `/home/user/Smile.apk` (SHA-256 `53ee997654d7ac98a8038ee40a36510046a6615160c329f3d4262bcf69d45d65`) не заменён.

## 5. Контейнер и CI

- `Dockerfile` копирует и `server.js`, и `driveStore.js`, запускает Node 20 от непривилегированного `node`, объявляет volumes и `/api/health` healthcheck. Compose передаёт все Drive/owner переменные из `.env`.
- В sandbox **нет Docker/Podman daemon**, поэтому фактические `docker build` и старт контейнера не выдаются за проверенные; их нужно выполнить на машине с Docker по [README.md](README.md).
- `.github/workflows/build-apk.yml` включает backend-тесты → две Chromium-приёмки на production CSP → Android Debug/Lint → signed Release при наличии Secrets. Playwright закреплён в `scripts/requirements.txt`; actionlint чист.

## 6. Что остаётся для внешней приёмки

1. **Реальный Google Drive + Render staging:** выполнить OAuth и пункты 1–3 [STAGING.md](STAGING.md); подтвердить ручной snapshot, `pending: 0`, восстановление БД и вложений после нового ephemeral-диска. Mocked Drive не заменяет живой OAuth/сеть/квоты.
2. **GitHub Actions:** прогнать полный workflow после staging-коммита и сравнить сертификат, метаданные и CRC payload CI APK с локальным кандидатом.
3. **Два физических Android-телефона:** установка поверх старой версии; сообщения и full-screen звонок при смахнутом процессе/после перезагрузки; маршруты ухо ↔ громкая связь ↔ Bluetooth; голосовые/кружки в актуальном WebView; аудио/видео между разными сетями (для строгого NAT может потребоваться TURN).
4. **Docker-хост:** `docker compose up -d --build` и проверка healthcheck/volumes.
5. **Production cutover — только после отдельного подтверждения:** предварительно выгрузить текущие `db.json` и `uploads/`, проверить хеши и старый вход/вложение в новом контуре. Только затем менять config-зеркала, production URL, `/home/user/Smile.apk` и публичный Release.

## Ранее подтверждённый baseline

- v1.0.0: commit `14adde4`, docs `28980c0`; Actions **48999790431**, **49003759828**, **49003762352** — success.
- v1.1: commit `9affded`, docs `1c6970c`; Actions **49014537905** — success; Debug/Lint/signed Release и 397 payload CRC проверены.
- Read-only проверка production после подготовки 1.2: старый `theme-color #0b0b18` сохранён; тестовые staging-аккаунты в production не создавались.
