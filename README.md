# 😊 Smile — свой уютный мессенджер

Smile — личные и групповые чаты, голосовые сообщения, видеокружки, фото и файлы, аудио-/видеозвонки, Discord‑подобные профили и фирменная пачка **«Менталист / Кровавый Джон»** 🩸.

**[⬇️ Стабильный Smile APK](https://github.com/arlancik188-droid/smile-messenger/releases/latest/download/Smile.apk)** · **[🌐 Production Smile](https://smile-messenger.onrender.com)** · **[📦 Release v1.0.0](https://github.com/arlancik188-droid/smile-messenger/releases/tag/v1.0.0)** · **[☁️ Запуск staging 1.2](STAGING.md)**

> **Статус на 14 декабря 2026:** код **Smile 1.2** проверен локально, в изолированном preview `:3100` и полном [GitHub Actions gate 49340369774](https://github.com/arlancik188-droid/smile-messenger/actions/runs/49340369774), включая реальный Docker startup/restart и signed APK. Публичный Render и Release намеренно остаются на **v1.0.0**. Следующий внешний шаг — отдельный Render staging с OAuth Google Drive по [STAGING.md](STAGING.md); production не переключается до проверки восстановления и резервного копирования старых данных.

## Что нового в 1.2

- **Discord‑профиль:** отдельные display name и неизменный `@ник`, pronouns, многострочное «О себе», статус, аватар, баннер, свой акцент, полка до 8 значков. Профиль открывается по аватару в списке, шапке и сообщениях.
- **Голосовые сообщения:** запись через `MediaRecorder`, живая волна, таймер до 10 минут, отмена и повтор после ошибки. В плеере — play/pause, waveform seek, прошедшее/полное время, скорости **1× / 1.5× / 2×** и остановка других плееров.
- **Видеокружки до 60 секунд:** явный `REC`, фиксированный захват **640×640**, непрерывный canvas со звуком, смена фронтальной/основной камеры **без остановки записи и таймера**, отмена и защита от повторной отправки.
- **Честные WebRTC‑звонки:** удалённый голос идёт только в `<audio>`; `<video>` появляется лишь после живых свежих кадров. При аудиозвонке или выключенной камере — аватар, таймер и голосовая волна, без чёрного video placeholder. Работают flip, mic, camera off/on, speaker и PiP.
- **Android sound routing:** `AudioManager.MODE_IN_COMMUNICATION`, voice audio focus, видеозвонок стартует на громкой связи, аудиозвонок — на динамике уха; ручное переключение, `setCommunicationDevice()` на Android 12+ и восстановление прежнего режима после звонка.
- **Владелец `ApJIaH`:** одноразовый bootstrap по серверному ключу, повторная выдача прав запрещена (`409`). Smile Control содержит обзор, пользователей, объявления, Drive/ручные копии и аудит.
- **Модерация без чтения переписок:** блокировка/разблокировка, отзыв сессий и одноразовый временный пароль. До его замены закрыты и REST, и Socket.IO. Admin API не возвращает сообщения, токены или хеши паролей.
- **Постоянное хранилище Google Drive:** restore БД до приёма подключений, resumable upload медиа, восстановление утерянных файлов по запросу, backfill локальных вложений, дневные и ручные снапшоты, healthcheck `/api/health`.
- **Сохранены возможности 1.1:** светлый концепт `smile-design.html`, desktop **76/330 px**, мобильный breakpoint **720 px**, раздел «Звонки», группы до 10, ✓✓, «печатает…», поиск, 4 темы и все пачки украшений. Внешние трекеры/challenge‑скрипты макета не переносились.

## Инструкция для друзей — 5 шагов

Пока опубликован стабильный Release v1.0.0:

1. **[Скачай `Smile.apk`](https://github.com/arlancik188-droid/smile-messenger/releases/latest/download/Smile.apk)** и открой файл на телефоне.
2. Если Android спросит — **«Настройки» → «Разрешить установку из этого источника» → «Установить»**.
3. Открой **Smile 😊**, разреши уведомления; камеру и микрофон разреши при первом кружке или звонке.
4. Во вкладке **«Регистрация»** выбери ник (3–20 букв, цифр или `_`) и пароль от 4 символов. Регистр ника не важен: `Vasya` = `vasya`.
5. Нажми **➕ → ник друга → «Начать общение»**. Общий чат появится у вас обоих сразу, без заявок.

Вход сохраняется после закрытия приложения. Для стабильных фоновых уведомлений на Xiaomi/Huawei/Oppo/Samsung включи **Батарея → Без ограничений** и автозапуск Smile.

## Архитектура

- **Сервер:** Node.js 20+, Express, Socket.IO, Multer, `scrypt`‑хеши паролей, Bearer‑сессии с версиями/отзывом. Внешних сервисов БД не требуется; `driveStore.js` использует стандартный `fetch`.
- **Клиент:** адаптивный HTML/CSS/JavaScript без фреймворков, CDN, внешних шрифтов и трекеров. Один клиент обслуживает браузер и Android WebView.
- **Android:** Java 17 / minSdk 24 / targetSdk 34, WebView, foreground Socket.IO service, полноэкранные входящие звонки и нативная маршрутизация звука.
- **Медиа:** до 200 МБ на файл. Активные HTML/SVG/XML/JS вложения отдаются только как `application/octet-stream` attachment.

## Локальный запуск

```bash
cd server
npm ci
npm run check       # server.js + driveStore.js + public/app.js
npm test            # 20 backend/security/Drive/integration tests
npm start           # http://localhost:3000
```

По умолчанию используется локальное `server/data/db.json` и `server/uploads/` (обе папки в `.gitignore`). Для включения Drive передай процессу:

```text
GOOGLE_CLIENT_ID=…
GOOGLE_CLIENT_SECRET=…
GOOGLE_REFRESH_TOKEN=…
GOOGLE_DRIVE_FOLDER_ID=              # пусто: сервер создаст приватную папку
SMILE_BACKUP_NAMESPACE=smile-main
SMILE_REQUIRE_DRIVE=true             # запретить молчаливый local-only fallback
SMILE_OWNER_SETUP_KEY=<минимум 24 случайных символа>
```

Получение OAuth с минимальным scope `drive.file` описано в **[STAGING.md](STAGING.md)**. Секреты нельзя коммитить.

### Docker

```bash
cp .env.example .env   # заполни локально; .env игнорируется Git
docker compose up -d --build
curl -fsS http://127.0.0.1:3000/api/health
```

Локальные volumes `./server/data` и `./server/uploads` сохраняются между контейнерами. Если Drive включён, он дополнительно становится источником восстановления после потери диска.

## Браузерная приёмка двух клиентов

Нужны Python 3, Playwright и Chromium:

```bash
python3 -m pip install -r scripts/requirements.txt
python3 -m playwright install chromium

# при запущенном сервере на :3000
python3 scripts/browser_e2e.py

# изолированный disposable-сервер для одноразового owner bootstrap
python3 scripts/owner_browser_e2e.py
```

`browser_e2e.py` реально проверяет регистрацию и Socket.IO, доставку <1 с, ссылки/typing/✓✓, вложения, запись и плеер голосового, кружок с flip во время REC, профиль/полку/Bloody John, группу, двустороннее WebRTC video, camera off/on и split‑media audio call, restore сессии и **320 / 390 / 720 / 740 / 1280 px**.

`owner_browser_e2e.py` каждый раз поднимает чистую БД и проверяет `ApJIaH`, повторный `409`, live‑объявление, отзыв сессий, временный пароль и блокировку REST/Socket до замены, блок/разблок, аудит и отсутствие приватных данных в admin API/UI.

`scripts/JavaSocketSmoke.java` проверяет точную Android‑библиотеку `io.socket:socket.io-client:2.1.1`, включая формат `unauthorized` и relay `call:media`.

## Android APK

Нужны полный JDK 17 с `jlink`, Android SDK 34 и Gradle wrapper:

```bash
cd android
./gradlew assembleDebug lintDebug
./gradlew assembleRelease \
  -PSMILE_SERVER_URL=https://your-smile.onrender.com
```

Подписанный Release дополнительно принимает `SMILE_KEYSTORE`, `SMILE_STORE_PASSWORD`, `SMILE_KEY_ALIAS`, `SMILE_KEY_PASSWORD`. Пароли передавай через `ORG_GRADLE_PROJECT_SMILE_STORE_PASSWORD` и `ORG_GRADLE_PROJECT_SMILE_KEY_PASSWORD` в окружении процесса, а не в командной строке `ps`. Ключ и пароли не входят в Git. Текущая версия: **versionName `1.2`, versionCode `3`** — при совпадающем сертификате ставится поверх прежних APK.

Android сначала читает два HTTPS JSON‑зеркала (`SMILE_CONFIG_URL_1/2`), затем сохранённый и встроенный адрес; каждый кандидат проверяется через `/api/stats`.

## GitHub Actions

`.github/workflows/build-apk.yml` на push в `main` и теги `v*`:

1. `npm ci`, syntax check и **20** серверных/Drive/security тестов;
2. две независимые Chromium‑приёмки на production‑mode CSP;
3. реальный Docker build → non‑root startup/healthcheck → регистрация → restart → проверка сохранённой сессии;
4. Android Debug + Lint и, при Secrets, signed Release с проверкой подписи/URL;
5. артефакт `Smile.apk`, а на теге `v*` — GitHub Release.

Production Render имеет `autoDeploy: false`; staging использует `render.staging.yaml` и namespace `smile-staging`.

## Структура

```text
smile-messenger/
├── server/
│   ├── server.js / driveStore.js
│   ├── public/index.html, styles.css, experience.css, app.js
│   └── test/{integration,admin-security,drive-store}.test.js
├── android/app/src/main/ (MainActivity, ChatService, ServerFinder, BootReceiver)
├── scripts/{browser_e2e.py,owner_browser_e2e.py,JavaSocketSmoke.java}
├── .github/workflows/build-apk.yml
├── render.yaml / render.staging.yaml
├── Dockerfile / docker-compose.yml
├── STAGING.md / TESTING.md
└── README.md
```

Smile 1.2 • сделано с улыбкой 😊
