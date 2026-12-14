'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { io } = require('socket.io-client');
const { migrateDatabase } = require('../server');

const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'smile-admin-test-'));
const port = 22000 + (process.pid % 1000);
const base = `http://127.0.0.1:${port}`;
const setupKey = 'test-owner-setup-key-32-chars-minimum';
let child;
let logs = '';

async function request(route, { method = 'GET', token, body } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body) headers['Content-Type'] = 'application/json';
  const response = await fetch(base + route, { method, headers, body: body ? JSON.stringify(body) : undefined });
  return { status: response.status, data: await response.json() };
}

function connect(value) {
  return new Promise((resolve, reject) => {
    const socket = io(base, { auth: { token: value }, transports: ['websocket'], reconnection: false, timeout: 2000 });
    socket.once('connect', () => resolve(socket));
    socket.once('connect_error', reject);
  });
}

function emitAck(socket, event, payload) {
  return new Promise((resolve, reject) => {
    socket.timeout(1500).emit(event, payload, (error, response) => error ? reject(error) : resolve(response));
  });
}

test('Smile: владелец, профиль, модерация и обязательная смена временного пароля', async (t) => {
  const sockets = new Set();
  t.after(async () => {
    for (const socket of sockets) socket.disconnect();
    if (child && child.exitCode === null) {
      child.kill('SIGTERM');
      await once(child, 'exit');
    }
    fs.rmSync(temp, { recursive: true, force: true });
  });

  child = spawn(process.execPath, [path.join(__dirname, '..', 'server.js')], {
    env: {
      ...process.env, PORT: String(port), DATA_DIR: path.join(temp, 'data'), UPLOAD_DIR: path.join(temp, 'uploads'),
      SMILE_OWNER_SETUP_KEY: setupKey
    }, stdio: ['ignore', 'pipe', 'pipe']
  });
  child.stdout.on('data', (chunk) => { logs += chunk; });
  child.stderr.on('data', (chunk) => { logs += chunk; });
  for (let i = 0; i < 80; i++) {
    try { if ((await fetch(`${base}/api/stats`)).ok) break; } catch {}
    await new Promise((resolve) => setTimeout(resolve, 75));
    if (i === 79) assert.fail(logs);
  }

  await t.test('ник ApJIaH зарезервирован; права выдаются один раз и только по серверному секрету', async () => {
    const status = await request('/api/owner/status');
    assert.deepEqual(status.data, { nick: 'ApJIaH', setupRequired: true, setupAvailable: true, accountExists: false });
    assert.equal((await request('/api/register', { method: 'POST', body: { nick: 'apjiah', pass: '1234' } })).status, 400);
    assert.equal((await request('/api/owner/bootstrap', { method: 'POST', body: { nick: 'ApJIaH', pass: 'owner-secret', setupKey: 'wrong' } })).status, 403);
    assert.equal((await request('/api/owner/bootstrap', { method: 'POST', body: { nick: 'Арлан', pass: 'owner-secret', setupKey } })).status, 400);
    const owner = await request('/api/owner/bootstrap', { method: 'POST', body: { nick: 'ApJIaH', pass: 'owner-secret', setupKey } });
    assert.equal(owner.status, 201, JSON.stringify(owner.data));
    assert.equal(owner.data.user.nick, 'ApJIaH');
    assert.equal(owner.data.user.role, 'owner');
    assert.equal('passHash' in owner.data.user, false);
    t.owner = owner.data;
    assert.equal((await request('/api/owner/bootstrap', { method: 'POST', body: { nick: 'ApJIaH', pass: 'owner-secret', setupKey } })).status, 409);
    assert.equal((await request('/api/owner/status')).data.setupRequired, false);
  });

  let member;
  let dmId;
  await t.test('Discord-профиль, полка значков и валидация полей', async () => {
    member = (await request('/api/register', { method: 'POST', body: { nick: 'PatJane', pass: 'old-password' } })).data;
    const profile = await request('/api/profile', {
      method: 'POST', token: member.token,
      body: {
        displayName: 'Patrick Jane', pronouns: 'он / его', status: 'Наблюдаю 👀',
        about: 'Менталист.\nЛюблю чай и красные улыбки.', accent: '#dc2648',
        frame: 'redjohn', effect: 'redjohn', badges: ['🩸', '🎩', '🩸', '🧠']
      }
    });
    assert.equal(profile.status, 400, 'неизвестный значок отклоняется');
    const unchanged = await request('/api/me', { token: member.token });
    assert.equal(unchanged.data.user.displayName, 'PatJane', 'отклонённый PATCH не меняет ранние поля');
    assert.equal(unchanged.data.user.frame, 'none', 'отклонённый PATCH не меняет рамку');
    assert.equal(unchanged.data.user.accent, '#8b5cf6', 'отклонённый PATCH не меняет акцент');
    profile.data = (await request('/api/profile', {
      method: 'POST', token: member.token,
      body: {
        displayName: 'Patrick Jane', pronouns: 'он / его', status: 'Наблюдаю 👀',
        about: 'Менталист.\nЛюблю чай и красные улыбки.', accent: '#dc2648',
        frame: 'redjohn', effect: 'redjohn', badges: ['🩸', '🎩', '🩸', '🃏']
      }
    })).data;
    assert.equal(profile.data.user.displayName, 'Patrick Jane');
    assert.equal(profile.data.user.pronouns, 'он / его');
    assert.deepEqual(profile.data.user.badges, ['🩸', '🎩', '🃏']);
    assert.equal(profile.data.user.badge, '🩸');
    assert.equal(profile.data.user.accent, '#dc2648');
    const fetched = await request('/api/user/PatJane', { token: t.owner.token });
    assert.equal(fetched.data.user.about, 'Менталист.\nЛюблю чай и красные улыбки.');
    assert.equal('mustChangePassword' in fetched.data.user, false);
    assert.equal((await request('/api/profile', { method: 'POST', token: member.token, body: { about: 'x'.repeat(601) } })).status, 400);
    assert.equal((await request('/api/profile', { method: 'POST', token: member.token, body: { accent: 'red' } })).status, 400);
    assert.equal((await request('/api/admin/overview', { token: member.token })).status, 403);
  });

  let ownerSocket;
  let memberSocket;
  await t.test('объявления рассылаются мгновенно, а админский поиск не раскрывает переписку', async () => {
    ownerSocket = await connect(t.owner.token); sockets.add(ownerSocket);
    memberSocket = await connect(member.token); sockets.add(memberSocket);
    dmId = (await request('/api/add-friend', { method: 'POST', token: t.owner.token, body: { nick: 'PatJane' } })).data.chat.id;
    const secretText = 'ОЧЕНЬ_ЛИЧНОЕ_СООБЩЕНИЕ_НЕ_ДЛЯ_АДМИНА';
    assert.equal((await emitAck(ownerSocket, 'msg:send', { chatId: dmId, type: 'text', text: secretText })).ok, true);
    assert.equal((await emitAck(ownerSocket, 'msg:send', { chatId: dmId, type: 'system', text: 'fake' })).ok, false);
    const announced = new Promise((resolve) => memberSocket.once('announcement', resolve));
    const published = await request('/api/admin/announcement', { method: 'POST', token: t.owner.token, body: { text: 'Smile 1.2 скоро 😊', enabled: true } });
    assert.equal(published.status, 200);
    assert.equal((await announced).announcement.text, 'Smile 1.2 скоро 😊');
    assert.equal((await request('/api/announcement')).data.announcement.text, 'Smile 1.2 скоро 😊');

    const list = await request('/api/admin/users?q=patrick', { token: t.owner.token });
    assert.equal(list.status, 200);
    assert.equal(list.data.users.length, 1);
    assert.equal(list.data.users[0].messageCount, 0);
    assert.equal('passHash' in list.data.users[0], false);
    assert.equal('token' in list.data.users[0], false);
    assert.equal(JSON.stringify(list.data).includes(secretText), false);
    const overview = await request('/api/admin/overview', { token: t.owner.token });
    assert.equal(overview.data.users, 2);
    assert.equal(overview.data.messages, 1);
    assert.equal(overview.data.storage.enabled, false);
    assert.equal(JSON.stringify(overview.data).includes(secretText), false);
    assert.equal((await request('/api/admin/backup', { method: 'POST', token: t.owner.token, body: {} })).status, 409);
    await request('/api/admin/announcement', { method: 'POST', token: t.owner.token, body: { text: '', enabled: false } });
    assert.equal((await request('/api/announcement')).data.announcement, null);
  });

  await t.test('сброс пароля отзывает сессии, не светит пароль в аудите и требует замены', async () => {
    const revokedEvent = new Promise((resolve) => memberSocket.once('auth:revoked', resolve));
    const reset = await request('/api/admin/users/PatJane/password-reset', { method: 'POST', token: t.owner.token, body: {} });
    assert.equal(reset.status, 200);
    assert.match(reset.data.temporaryPassword, /^Smile-/);
    assert.equal((await revokedEvent).reason, 'password_reset');
    assert.equal((await request('/api/me', { token: member.token })).status, 401);
    assert.equal((await request('/api/login', { method: 'POST', body: { nick: 'PatJane', pass: 'old-password' } })).status, 401);
    const temporary = await request('/api/login', { method: 'POST', body: { nick: 'PatJane', pass: reset.data.temporaryPassword } });
    assert.equal(temporary.status, 200);
    assert.equal(temporary.data.user.mustChangePassword, true);
    assert.equal((await request('/api/chats', { token: temporary.data.token })).data.code, 'PASSWORD_CHANGE_REQUIRED');
    await assert.rejects(connect(temporary.data.token), /password_change_required/);
    assert.equal((await request('/api/account/password', {
      method: 'POST', token: temporary.data.token,
      body: { currentPassword: reset.data.temporaryPassword, newPassword: reset.data.temporaryPassword }
    })).status, 400);
    const changed = await request('/api/account/password', {
      method: 'POST', token: temporary.data.token,
      body: { currentPassword: reset.data.temporaryPassword, newPassword: 'brand-new-password' }
    });
    assert.equal(changed.status, 200, JSON.stringify(changed.data));
    assert.equal(changed.data.user.mustChangePassword, false);
    assert.equal((await request('/api/me', { token: temporary.data.token })).status, 401);
    member = changed.data;
    memberSocket = await connect(member.token); sockets.add(memberSocket);
    const audit = await request('/api/admin/audit', { token: t.owner.token });
    assert.equal(audit.status, 200);
    assert.ok(audit.data.audit.some((entry) => entry.action === 'user.password_reset'));
    assert.equal(JSON.stringify(audit.data).includes(reset.data.temporaryPassword), false);
    assert.equal(JSON.stringify(audit.data).includes('brand-new-password'), false);
    assert.equal(fs.readFileSync(path.join(temp, 'data', 'db.json'), 'utf8').includes(reset.data.temporaryPassword), false);
  });

  await t.test('блокировка мгновенно закрывает socket и REST; владельца защитить нельзя случайно', async () => {
    const revokedEvent = new Promise((resolve) => memberSocket.once('auth:revoked', resolve));
    const blocked = await request('/api/admin/users/PatJane/block', {
      method: 'POST', token: t.owner.token, body: { blocked: true, reason: 'Тестовая пауза' }
    });
    assert.equal(blocked.status, 200);
    assert.ok(blocked.data.blockedAt);
    assert.equal((await revokedEvent).reason, 'account_blocked');
    assert.equal((await request('/api/me', { token: member.token })).status, 401);
    const denied = await request('/api/login', { method: 'POST', body: { nick: 'PatJane', pass: 'brand-new-password' } });
    assert.equal(denied.status, 403);
    assert.match(denied.data.error, /Тестовая пауза/);
    assert.equal((await request('/api/admin/users/ApJIaH/block', { method: 'POST', token: t.owner.token, body: { blocked: true } })).status, 400);
    assert.equal((await request('/api/admin/users/ApJIaH/password-reset', { method: 'POST', token: t.owner.token, body: {} })).status, 400);
    assert.equal((await request('/api/admin/users/PatJane/block', { method: 'POST', token: t.owner.token, body: { blocked: false } })).status, 200);
    const login = await request('/api/login', { method: 'POST', body: { nick: 'PatJane', pass: 'brand-new-password' } });
    assert.equal(login.status, 200);
    memberSocket = await connect(login.data.token); sockets.add(memberSocket);
    const revokedEvent2 = new Promise((resolve) => memberSocket.once('auth:revoked', resolve));
    const revoked = await request('/api/admin/users/PatJane/sessions/revoke', { method: 'POST', token: t.owner.token, body: {} });
    assert.equal(revoked.data.revoked, 1);
    assert.equal((await revokedEvent2).reason, 'sessions_revoked');
  });
});

test('миграция v1 сохраняет пароль, старую сессию, сообщения и добавляет только безопасные defaults', () => {
  const legacy = {
    version: 1,
    users: { oldnick: { nick: 'OldNick', passHash: 'salt:hash', status: 'old', avatar: '', frame: 'redjohn', effect: 'redjohn', badge: '🩸', createdAt: 123 } },
    tokens: { abc: { nick: 'oldnick', createdAt: 123 } },
    chats: {
      c1: { id: 'c1', type: 'dm', members: ['oldnick', 'oldnick'], createdAt: 123, messages: [{ id: 'm1', from: 'oldnick', type: 'voice', file: '/uploads/a.webm', ts: 124 }] }
    }
  };
  const migrated = migrateDatabase(legacy);
  assert.equal(migrated.version, 2);
  assert.equal(migrated.users.oldnick.passHash, 'salt:hash');
  assert.equal(migrated.users.oldnick.displayName, 'OldNick');
  assert.equal(migrated.users.oldnick.accent, '#8b5cf6');
  assert.deepEqual(migrated.users.oldnick.badges, ['🩸']);
  assert.deepEqual(migrated.tokens.abc, { nick: 'oldnick', createdAt: 123, version: 0 });
  assert.deepEqual(migrated.chats.c1.messages[0].readBy, []);
  assert.equal(migrated.meta.updatedAt, 0);
});
