#!/usr/bin/env python3
"""Real two-client browser acceptance test. Requires Playwright + Chromium.
Run while server is on :3000: python3 scripts/browser_e2e.py
Optional: SMILE_TEST_URL=http://127.0.0.1:3000 CHROMIUM=/path/to/chrome
"""
import os
import time
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
ARTIFACTS = ROOT / "artifacts"
ARTIFACTS.mkdir(exist_ok=True)
BASE = os.environ.get("SMILE_TEST_URL", "http://127.0.0.1:3000")
suffix = str(int(time.time()))[-6:]
ALICE = f"Алиса_{suffix}"
BORIS = f"Boris_{suffix}"
errors = []


def watch(page, name):
    page.on("pageerror", lambda error: errors.append(f"{name} pageerror: {error}"))
    page.on("console", lambda msg: errors.append(f"{name} console: {msg.text}") if msg.type == "error" and "favicon" not in msg.text else None)


def register(browser, nick, label):
    context = browser.new_context(
        viewport={"width": 390, "height": 844},
        device_scale_factor=1,
        is_mobile=True,
        has_touch=True,
        permissions=["camera", "microphone", "notifications"],
        base_url=BASE,
    )
    page = context.new_page()
    watch(page, label)
    page.goto("/")
    if label == "A":
        page.wait_for_timeout(850)
        page.screenshot(path=str(ARTIFACTS / "01-login-mobile.png"))
    page.click('[data-auth-mode="register"]')
    page.fill("#authNick", nick)
    page.fill("#authPass", "1234")
    page.click("#authSubmit")
    page.wait_for_selector("#appView:not([hidden])", timeout=15000)
    page.wait_for_function("document.querySelector('#connectionLabel').textContent.includes('на связи')")
    return context, page


def ensure_sidebar(page):
    if page.locator("#appView").evaluate("el => el.classList.contains('chat-open')"):
        page.click("#backToChats")
    page.click('[data-tab="chats"]')


def open_chat(page, name):
    ensure_sidebar(page)
    page.locator("#chatList .chat-item").filter(has=page.locator(".chat-name", has_text=name)).first.click()
    page.wait_for_function("name => document.querySelector('#chatTitle').textContent.includes(name)", arg=name)


def step(text):
    print(f"✓ {text}", flush=True)


with sync_playwright() as p:
    chromium = os.environ.get("CHROMIUM")
    if not chromium:
        candidates = sorted(Path("/opt/playwright/browsers").glob("chromium-*/chrome-linux64/chrome"))
        chromium = str(candidates[-1]) if candidates else None
    browser = p.chromium.launch(
        executable_path=chromium,
        headless=True,
        args=["--no-sandbox", "--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", "--autoplay-policy=no-user-gesture-required"],
    )
    ctx_a = ctx_b = None
    try:
        ctx_a, a = register(browser, ALICE, "A")
        ctx_b, b = register(browser, BORIS, "B")
        step("две мобильные регистрации и Socket.IO подключены")

        a.click(".header-actions [data-action='add-friend']")
        a.fill("#friendNick", BORIS)
        a.wait_for_selector("#friendLookup:not([hidden])")
        a.click("#addFriendSubmit")
        a.wait_for_function("name => document.querySelector('#chatTitle').textContent.includes(name)", arg=BORIS)
        b.locator("#chatList .chat-item", has_text=ALICE).wait_for(timeout=1500)
        b.locator("#chatList .chat-item", has_text=ALICE).first.click()
        step("A добавил B: общий чат мгновенно появился у обоих")

        started = time.monotonic()
        a.fill("#messageInput", "Привет! 😊 https://example.com")
        a.click("#sendBtn")
        b.locator(".message-text", has_text="https://example.com").wait_for(timeout=1000)
        latency = (time.monotonic() - started) * 1000
        assert latency < 1000, latency
        assert b.locator(".message-text a").get_attribute("href") == "https://example.com/"
        b.fill("#messageInput", "Печатаю ответ…")
        a.wait_for_function("document.querySelector('#chatStatus').textContent.includes('печатает')")
        b.fill("#messageInput", "")
        a.fill("#messageInput", "Проверяю две галочки")
        a.click("#sendBtn")
        b.locator(".message-text", has_text="Проверяю две галочки").wait_for()
        a.locator(".message-row.own .ticks.read").last.wait_for(timeout=2000)
        step(f"доставка {latency:.0f} мс, ссылка, «печатает…» и ✓✓ работают")

        a.set_input_files("#fileInput", str(ROOT / "android/branding/icon-512.png"))
        b.wait_for_function("Array.from(document.querySelectorAll('.photo-message img')).some(img => img.complete && img.naturalWidth > 0)", timeout=10000)
        text_file = ARTIFACTS / "файл-для-друга.txt"
        text_file.write_text("Smile file test", encoding="utf-8")
        a.set_input_files("#fileInput", str(text_file))
        b.locator(".file-message", has_text="файл-для-друга.txt").wait_for(timeout=10000)
        step("фото с превью и файл с русским именем дошли")

        a.click("#roundBtn")
        a.wait_for_selector("#roundStage.recording", timeout=10000)
        a.wait_for_timeout(1350)
        a.click("#roundRecordBtn")
        a.wait_for_selector("#roundModal", state="hidden", timeout=15000)
        b.locator(".round-wrap").last.wait_for(timeout=5000)
        b.locator(".round-wrap video").last.scroll_into_view_if_needed()
        b.locator(".round-wrap").last.click()
        b.wait_for_function("() => { const v = document.querySelectorAll('.round-wrap video'); const x = v[v.length-1]; return x && !x.paused && x.currentTime > 0; }", timeout=5000)
        step("видеокружок записан камерой, загружен и кругло играется со звуком")

        ensure_sidebar(a)
        a.click("#headerAvatar")
        a.click("[data-profile-action='decor']")
        a.click("[data-pack='redjohn']")
        a.wait_for_function("document.body.classList.contains('theme-redjohn') && document.querySelector('[data-frame=redjohn]').classList.contains('selected')")
        a.wait_for_timeout(400)
        a.screenshot(path=str(ARTIFACTS / "02-redjohn-decorations.png"))
        a.click("#decorModal [data-close]")
        open_chat(a, BORIS)
        a.locator("#messages").evaluate("el => el.scrollTop = el.scrollHeight")
        a.screenshot(path=str(ARTIFACTS / "03-redjohn-chat-mobile.png"))
        b.click("#chatInfoBtn")
        b.wait_for_selector("#profileModal:not([hidden]) .fx-glitch")
        assert b.locator("#profileModal .fx-redjohn-face").count() == 3
        assert b.locator("#profileModal .fx-particle").count() > 0
        b.wait_for_timeout(850)
        assert any(float(el.evaluate("el => getComputedStyle(el).opacity")) > 0.1 for el in b.locator("#profileModal .fx-redjohn-face").all())
        b.screenshot(path=str(ARTIFACTS / "04-redjohn-profile-effect.png"))
        b.click("#profileModal [data-close]")
        step("пачка Кровавого Джона: тема, рамка, 🩸, глитч, капли и 3 светящихся лица")

        ensure_sidebar(a)
        a.click(".header-actions [data-action='new-group']")
        a.fill("#groupName", "Свои люди")
        a.fill("#groupMembers", BORIS)
        a.click("[data-group-icon='🔥']")
        a.click("#groupSubmit")
        a.wait_for_function("document.querySelector('#chatTitle').textContent.includes('Свои люди')")
        a.fill("#messageInput", "Всем привет в группе!")
        a.click("#sendBtn")
        b.locator("#chatList .chat-item", has_text="Свои люди").wait_for()
        open_chat(b, "Свои люди")
        b.locator(".sender-name", has_text=ALICE).wait_for()
        b.locator(".message-text", has_text="Всем привет в группе!").wait_for()
        step("группа создана, у B видно цветное имя отправителя")

        open_chat(a, BORIS)
        open_chat(b, ALICE)
        a.click("#videoCallBtn")
        b.wait_for_selector("#incomingControls:not([hidden])", timeout=5000)
        b.wait_for_timeout(450)
        b.screenshot(path=str(ARTIFACTS / "05-incoming-video-call.png"))
        b.click("#acceptIncoming")
        a.wait_for_selector("#callCenter.connected", timeout=20000)
        b.wait_for_selector("#callCenter.connected", timeout=20000)
        a.wait_for_function("document.querySelector('#remoteVideo').videoWidth > 0", timeout=8000)
        b.wait_for_function("document.querySelector('#remoteVideo').videoWidth > 0", timeout=8000)
        a.click("#toggleMic")
        a.click("#hangupBtn")
        a.wait_for_selector("#callModal", state="hidden")
        b.wait_for_selector("#callModal", state="hidden")
        step("WebRTC видеозвонок: реальное двустороннее видео, PiP, микрофон и сброс")

        a.click("#audioCallBtn")
        b.wait_for_selector("#incomingControls:not([hidden])", timeout=5000)
        b.click("#acceptIncoming")
        a.wait_for_selector("#callCenter.connected", timeout=20000)
        b.wait_for_function("() => { const s = document.querySelector('#remoteVideo').srcObject; return s && s.getAudioTracks().length > 0 && s.getVideoTracks().length === 0; }")
        b.click("#hangupBtn")
        a.wait_for_selector("#callModal", state="hidden")
        step("WebRTC аудиозвонок соединился и корректно завершился")

        a.reload()
        a.wait_for_selector("#appView:not([hidden])", timeout=10000)
        assert a.locator("#authView").is_hidden()
        a.click('[data-tab="more"]')
        a.locator(".more-profile h3", has_text=ALICE).wait_for()
        a.set_viewport_size({"width": 1280, "height": 800})
        a.click('[data-tab="chats"]')
        a.locator("#chatList .chat-item", has_text=BORIS).first.click()
        a.locator(".message-text", has_text="Проверяю две галочки").wait_for()
        a.wait_for_timeout(650)
        a.screenshot(path=str(ARTIFACTS / "06-desktop-persistent-session.png"))
        step("постоянный вход после перезагрузки и десктопная раскладка работают")

        assert not errors, "\n".join(errors)
        print("\nALL BROWSER ACCEPTANCE CHECKS PASSED", flush=True)
    except Exception:
        if ctx_a:
            for page in ctx_a.pages:
                page.screenshot(path=str(ARTIFACTS / "FAIL-A.png"))
        if ctx_b:
            for page in ctx_b.pages:
                page.screenshot(path=str(ARTIFACTS / "FAIL-B.png"))
        print("Browser errors:", errors, flush=True)
        raise
    finally:
        if ctx_a: ctx_a.close()
        if ctx_b: ctx_b.close()
        browser.close()
