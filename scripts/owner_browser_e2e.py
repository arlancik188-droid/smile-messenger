#!/usr/bin/env python3
"""Isolated real-browser acceptance test for owner bootstrap and Smile Control.

Spawns its own disposable server/database so the one-time owner bootstrap stays
repeatable. Requires Playwright + Chromium and server/node_modules.
"""
import json
import os
import shutil
import socket
import subprocess
import tempfile
import time
import urllib.request
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
ARTIFACTS = ROOT / "artifacts"
ARTIFACTS.mkdir(exist_ok=True)
SETUP_KEY = "browser-owner-setup-key-32-chars-minimum"
OWNER_PASS = "owner-browser-secret"
OLD_PASS = "member-old-secret"
NEW_PASS = "member-brand-new-secret"
SECRET_TEXT = "PRIVATE_DM_MUST_NEVER_APPEAR_IN_SMILE_CONTROL"
ANNOUNCEMENT = "Smile 1.2: голосовые, кружки и новые профили уже здесь 😊"
MEMBER = f"Pat_{str(int(time.time()))[-6:]}"
errors = []
admin_payloads = []


def wait_js(page, expression, arg=None, timeout=10000):
    """Poll in Playwright's isolated world; strict page CSP forbids wait_for_function's eval."""
    deadline = time.monotonic() + timeout / 1000
    while True:
        value = page.evaluate(expression, arg) if arg is not None else page.evaluate(expression)
        if value:
            return value
        if time.monotonic() >= deadline:
            raise TimeoutError(f"Timed out after {timeout} ms waiting for: {expression[:140]}")
        page.wait_for_timeout(45)


def step(text):
    print(f"✓ {text}", flush=True)


def free_port():
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        return sock.getsockname()[1]


def wait_server(base, process):
    for _ in range(100):
        if process.poll() is not None:
            raise RuntimeError(f"Server exited: {process.returncode}")
        try:
            with urllib.request.urlopen(base + "/api/health", timeout=1) as response:
                if response.status == 200:
                    return
        except Exception:
            time.sleep(0.08)
    raise RuntimeError("Disposable Smile server did not start")


def watch(page, name):
    page.on("pageerror", lambda error: errors.append(f"{name} pageerror: {error}"))
    page.on(
        "console",
        lambda msg: errors.append(f"{name} console: {msg.text}")
        if msg.type == "error" and "Failed to load resource" not in msg.text and "favicon" not in msg.text
        else None,
    )
    if name == "owner":
        def capture(response):
            if "/api/admin/" in response.url and response.request.method == "GET" and response.status == 200:
                try:
                    admin_payloads.append(response.text())
                except Exception:
                    pass
        page.on("response", capture)


def new_page(browser, base, name, width=390, height=844):
    context = browser.new_context(
        viewport={"width": width, "height": height},
        is_mobile=width < 721,
        has_touch=width < 721,
        permissions=["notifications"],
        base_url=base,
    )
    page = context.new_page()
    watch(page, name)
    page.goto("/")
    return context, page


def login(page, nick, password, expect_error=False, expect_forced=False):
    if page.locator('[data-auth-mode="login"]').evaluate("el => !el.classList.contains('active')"):
        page.click('[data-auth-mode="login"]')
    page.fill("#authNick", nick)
    page.fill("#authPass", password)
    page.click("#authSubmit")
    if expect_error:
        wait_js(page, "document.querySelector('#authError').textContent.length > 0")
        return page.locator("#authError").text_content()
    page.wait_for_selector("#appView:not([hidden])", timeout=12000)
    if expect_forced:
        page.wait_for_selector("#passwordModal:not([hidden])", timeout=5000)
        return ""
    wait_js(page, "document.querySelector('#connectionLabel').textContent.includes('на связи')", timeout=8000)
    return ""


def wait_logged_out(page):
    page.wait_for_selector("#authView:not([hidden])", timeout=6000)
    assert page.locator('[data-auth-mode="login"]').evaluate("el => el.classList.contains('active')")
    assert page.evaluate("localStorage.getItem('smile-token')") in (None, "null", "")


def user_row(page, nick):
    return page.locator("#adminUserList .admin-user", has_text=f"@{nick}")


def moderate(page, nick, action):
    row = user_row(page, nick)
    row.locator(f'[data-admin-action="{action}"]').click()
    page.wait_for_selector("#moderationModal:not([hidden])")
    if action == "block":
        page.fill("#moderationReason", "Тестовая пауза безопасности")
    page.click("#moderationSubmit")
    page.wait_for_selector("#moderationModal", state="hidden", timeout=8000)


def main():
    temp = Path(tempfile.mkdtemp(prefix="smile-owner-browser-"))
    port = free_port()
    base = f"http://127.0.0.1:{port}"
    env = {
        **os.environ,
        "PORT": str(port),
        "DATA_DIR": str(temp / "data"),
        "UPLOAD_DIR": str(temp / "uploads"),
        "SMILE_OWNER_SETUP_KEY": SETUP_KEY,
        "NODE_ENV": "test",
    }
    process = subprocess.Popen(
        ["node", "server.js"], cwd=ROOT / "server", env=env,
        stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True,
    )
    contexts = []
    try:
        wait_server(base, process)
        with sync_playwright() as p:
            chromium = os.environ.get("CHROMIUM")
            if not chromium:
                candidates = sorted(Path("/opt/playwright/browsers").glob("chromium-*/chrome-linux64/chrome"))
                chromium = str(candidates[-1]) if candidates else None
            browser = p.chromium.launch(executable_path=chromium, headless=True, args=["--no-sandbox"])
            try:
                member_ctx, member = new_page(browser, base, "member")
                contexts.append(member_ctx)
                member.click('[data-auth-mode="register"]')
                member.fill("#authNick", MEMBER)
                member.fill("#authPass", OLD_PASS)
                member.click("#authSubmit")
                member.wait_for_selector("#appView:not([hidden])", timeout=12000)
                wait_js(member, "document.querySelector('#connectionLabel').textContent.includes('на связи')")
                assert member.locator("#adminRailBtn").is_hidden()
                forbidden = member.evaluate("fetch('/api/admin/overview', { headers: { Authorization: `Bearer ${localStorage.getItem('smile-token')}` } }).then(r => r.status)")
                assert forbidden == 403

                owner_ctx, owner = new_page(browser, base, "owner", 1100, 850)
                contexts.append(owner_ctx)
                owner.wait_for_selector("#ownerSetupLink:not([hidden])")
                owner.click("#ownerSetupLink")
                assert owner.locator("#ownerSetupNick").input_value() == "ApJIaH"
                assert owner.locator("#ownerSetupNick").get_attribute("readonly") is not None
                owner.fill("#ownerSetupKey", "wrong-key")
                owner.fill("#ownerSetupPass", OWNER_PASS)
                owner.click("#ownerSetupSubmit")
                wait_js(owner, "document.querySelector('#ownerSetupError').textContent.includes('Неверный')")
                assert owner.locator("#ownerSetupKey").input_value() == ""
                owner.fill("#ownerSetupKey", SETUP_KEY)
                owner.fill("#ownerSetupPass", OWNER_PASS)
                owner.click("#ownerSetupSubmit")
                owner.wait_for_selector("#appView:not([hidden])", timeout=12000)
                owner.wait_for_selector("#adminRailBtn:not([hidden])")
                assert owner.evaluate("localStorage.getItem('smile-token')")
                assert SETUP_KEY not in owner.evaluate("JSON.stringify(localStorage)")
                repeated = owner.request.post(base + "/api/owner/bootstrap", data={"nick": "ApJIaH", "setupKey": SETUP_KEY, "pass": OWNER_PASS})
                assert repeated.status == 409
                status = owner.request.get(base + "/api/owner/status").json()
                assert status == {"nick": "ApJIaH", "setupRequired": False, "setupAvailable": False, "accountExists": True}
                step("точный ApJIaH: защищённый bootstrap в UI, очистка ключа и одноразовый 409")

                owner.click(".header-actions [data-action='add-friend']")
                owner.fill("#friendNick", MEMBER)
                owner.wait_for_selector("#friendLookup:not([hidden])")
                owner.click("#addFriendSubmit")
                wait_js(owner, "name => document.querySelector('#chatTitle').textContent.includes(name)", arg=MEMBER)
                owner.fill("#messageInput", SECRET_TEXT)
                owner.click("#sendBtn")
                member.locator("#chatList .chat-item", has_text="ApJIaH").click()
                member.locator(".message-text", has_text=SECRET_TEXT).wait_for(timeout=3000)

                owner.click("#adminRailBtn")
                owner.wait_for_selector("#adminModal:not([hidden]) .admin-stat-grid")
                assert "2" == owner.locator(".admin-stat").first.locator("b").text_content()
                assert SECRET_TEXT not in owner.locator("#adminModal").text_content()
                assert "только счётчик" in owner.locator("#adminContent").text_content()

                owner.click('[data-admin-tab="broadcast"]')
                owner.wait_for_selector("#adminAnnouncementForm")
                owner.fill("#adminAnnouncementText", ANNOUNCEMENT)
                owner.check("#adminAnnouncementEnabled")
                started = time.monotonic()
                owner.click("#adminAnnouncementSubmit")
                member.wait_for_selector("#announcementBar:not([hidden])", timeout=2000)
                assert member.locator("#announcementText").text_content() == ANNOUNCEMENT
                assert (time.monotonic() - started) < 2
                member.screenshot(path=str(ARTIFACTS / "16-announcement-mobile.png"))
                member.click("#dismissAnnouncement")
                member.reload()
                member.wait_for_selector("#appView:not([hidden])", timeout=10000)
                member.wait_for_timeout(500)
                assert member.locator("#announcementBar").is_hidden()
                step("Smile Control показывает только счётчики; объявление доставлено live и запоминает dismiss")

                owner.click('[data-admin-tab="users"]')
                owner.wait_for_selector("#adminUserSearch")
                owner.fill("#adminUserSearch", MEMBER)
                wait_js(owner, "document.querySelectorAll('#adminUserList .admin-user').length === 1")
                assert MEMBER in user_row(owner, MEMBER).text_content()
                moderate(owner, MEMBER, "revoke")
                wait_logged_out(member)
                login(member, MEMBER, OLD_PASS)

                moderate(owner, MEMBER, "reset")
                owner.wait_for_selector("#tempPasswordModal:not([hidden])")
                temporary = owner.locator("#tempPasswordValue").text_content()
                assert temporary.startswith("Smile-") and len(temporary) > 16
                owner.screenshot(path=str(ARTIFACTS / "14-owner-one-time-password.png"))
                owner.click("#tempPasswordModal .primary-btn")
                assert owner.locator("#tempPasswordValue").text_content() == ""
                wait_logged_out(member)
                assert "Неверный" in login(member, MEMBER, OLD_PASS, expect_error=True)
                login(member, MEMBER, temporary, expect_forced=True)
                member.wait_for_selector("#passwordModal:not([hidden])")
                assert member.locator("#passwordClose").is_hidden()
                assert member.locator("#passwordLogout").is_visible()
                member.wait_for_timeout(400)
                member.screenshot(path=str(ARTIFACTS / "15-forced-password-mobile.png"))
                temp_token = member.evaluate("localStorage.getItem('smile-token')")
                locked = member.request.get(base + "/api/chats", headers={"Authorization": f"Bearer {temp_token}"})
                assert locked.status == 403 and locked.json()["code"] == "PASSWORD_CHANGE_REQUIRED"
                socket_error = member.evaluate("""token => new Promise(resolve => {
                  const s = io({ auth: { token }, transports: ['websocket'], reconnection: false, timeout: 3000 });
                  s.on('connect', () => { s.disconnect(); resolve('unexpected-connect'); });
                  s.on('connect_error', error => { s.disconnect(); resolve(error.message); });
                })""", temp_token)
                assert socket_error == "password_change_required"
                member.fill("#currentPassword", temporary)
                member.fill("#newPassword", NEW_PASS)
                member.fill("#confirmPassword", "different-pass")
                member.click("#passwordSubmit")
                assert "не совпадают" in member.locator("#passwordError").text_content()
                member.fill("#newPassword", temporary)
                member.fill("#confirmPassword", temporary)
                member.click("#passwordSubmit")
                wait_js(member, "document.querySelector('#passwordError').textContent.includes('отличаться')")
                member.fill("#newPassword", NEW_PASS)
                member.fill("#confirmPassword", NEW_PASS)
                member.click("#passwordSubmit")
                member.wait_for_selector("#passwordModal", state="hidden", timeout=8000)
                wait_js(member, "document.querySelector('#connectionLabel').textContent.includes('на связи')", timeout=8000)
                assert member.request.get(base + "/api/me", headers={"Authorization": f"Bearer {temp_token}"}).status == 401
                step("отзыв сессий + одноразовый пароль: REST/Socket заблокированы до обязательной замены")

                moderate(owner, MEMBER, "block")
                wait_logged_out(member)
                blocked_error = login(member, MEMBER, NEW_PASS, expect_error=True)
                assert "Тестовая пауза безопасности" in blocked_error
                moderate(owner, MEMBER, "unblock")
                login(member, MEMBER, NEW_PASS)
                step("мгновенная блокировка с причиной, запрет входа и разблокировка через UI")

                owner.click('[data-admin-tab="storage"]')
                owner.wait_for_selector(".admin-audit-list")
                audit_text = owner.locator("#adminContent").text_content()
                for label in ("Сброс пароля", "Блокировка", "Разблокировка", "Отзыв сессий", "Объявление опубликовано"):
                    assert label in audit_text, label
                assert owner.locator("#adminBackupBtn").is_disabled()
                owner.screenshot(path=str(ARTIFACTS / "13-owner-control-desktop.png"))
                owner.set_viewport_size({"width": 390, "height": 844})
                owner.wait_for_timeout(350)
                assert owner.evaluate("document.documentElement.scrollWidth") == 390
                owner.screenshot(path=str(ARTIFACTS / "17-owner-control-mobile.png"))

                owner_token = owner.evaluate("localStorage.getItem('smile-token')")
                headers = {"Authorization": f"Bearer {owner_token}"}
                for route in ("/api/admin/overview", f"/api/admin/users?q={MEMBER}", "/api/admin/audit"):
                    response = owner.request.get(base + route, headers=headers)
                    assert response.status == 200
                    admin_payloads.append(response.text())
                joined = "\n".join(admin_payloads)
                for secret in (SECRET_TEXT, SETUP_KEY, OWNER_PASS, OLD_PASS, NEW_PASS, temporary, "passHash"):
                    assert secret not in joined, f"admin payload leaked {secret[:16]}"
                db_text = (temp / "data" / "db.json").read_text(encoding="utf-8")
                for secret in (SETUP_KEY, OWNER_PASS, OLD_PASS, NEW_PASS, temporary):
                    assert secret not in db_text, f"database leaked plaintext {secret[:16]}"
                assert SECRET_TEXT in db_text, "sanity: private DM itself was created"
                step("приватность: секрет DM/пароли/токены отсутствуют в admin API, UI, аудите; БД без plaintext секретов")

                assert not errors, "\n".join(errors)
                print("\nALL OWNER BROWSER ACCEPTANCE CHECKS PASSED", flush=True)
            except Exception:
                owner_shot = locals().get("owner")
                member_shot = locals().get("member")
                if owner_shot:
                    owner_shot.screenshot(path=str(ARTIFACTS / "FAIL-OWNER.png"))
                if member_shot:
                    member_shot.screenshot(path=str(ARTIFACTS / "FAIL-MEMBER.png"))
                print("Browser errors:", errors, flush=True)
                raise
            finally:
                for context in contexts:
                    context.close()
                browser.close()
    finally:
        if process.poll() is None:
            process.terminate()
            try:
                process.wait(timeout=8)
            except subprocess.TimeoutExpired:
                process.kill()
                process.wait(timeout=3)
        if process.returncode not in (0, -15):
            output = process.stdout.read() if process.stdout else ""
            print(output, flush=True)
        shutil.rmtree(temp, ignore_errors=True)


if __name__ == "__main__":
    main()
