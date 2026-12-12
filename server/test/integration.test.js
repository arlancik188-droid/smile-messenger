'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { io } = require('socket.io-client');

const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'smile-test-'));
const port = 21000 + (process.pid % 1000);
const base = `http://127.0.0.1:${port}`;
let child;
let output = '';

async function startServer() {
  child = spawn(process.execPath, [path.join(__dirname, '..', 'server.js')], {
    env: { ...process.env, PORT: String(port), DATA_DIR: path.join(temp, 'data'), UPLOAD_DIR: path.join(temp, 'uploads') },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  child.stdout.on('data', (chunk) => { output += chunk; });
  child.stderr.on('data', (chunk) => { output += chunk; });
  for (let i = 0; i < 80; i++) {
    try { const res = await fetch(`${base}/api/stats`); if (res.ok) return; } catch {}
    await new Promise((resolve) => setTimeout(resolve, 75));
  }
  throw new Error(`Сервер не запустился:\n${output}`);
}

async function stopServer() {
  if (!child || child.exitCode !== null) return;
  child.kill('SIGTERM');
  await once(child, 'exit');
}

async function request(route, { method = 'GET', token, body, raw = false } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body && !(body instanceof FormData)) headers['Content-Type'] = 'application/json';
  const response = await fetch(base + route, { method, headers, body: body instanceof FormData ? body : body ? JSON.stringify(body) : undefined });
  const data = raw ? await response.text() : await response.json();
  return { status: response.status, data, headers: response.headers };
}

async function register(nick, pass = '1234') {
  const result = await request('/api/register', { method: 'POST', body: { nick, pass } });
  assert.equal(result.status, 201, JSON.stringify(result.data));
  return result.data;
}

function connect(token) {
  return new Promise((resolve, reject) => {
    const socket = io(base, { auth: { token }, transports: ['websocket'], reconnection: false, timeout: 2000 });
    socket.on('connect', () => resolve(socket));
    socket.on('connect_error', reject);
  });
}

function eventOnce(socket, event, predicate = () => true, timeout = 1500) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => { socket.off(event, handler); reject(new Error(`Таймаут события ${event}`)); }, timeout);
    const handler = (data) => {
      if (!predicate(data)) return;
      clearTimeout(timer); socket.off(event, handler); resolve(data);
    };
    socket.on(event, handler);
  });
}

function emitAck(socket, event, payload) {
  return new Promise((resolve, reject) => {
    socket.timeout(1500).emit(event, payload, (error, response) => error ? reject(error) : resolve(response));
  });
}

test('Smile: полный контракт REST + Socket.IO + сохранение после перезапуска', async (t) => {
  await startServer();
  t.after(async () => {
    socketA?.disconnect(); socketB?.disconnect(); socketC?.disconnect();
    await stopServer();
    fs.rmSync(temp, { recursive: true, force: true });
  });

  const users = {};
  let socketA, socketB, socketC, dmId, groupId, uploaded;

  await t.test('health-check и защищённые методы', async () => {
    const stats = await request('/api/stats');
    assert.deepEqual(stats.data, { users: 0, chats: 0, messages: 0 });
    assert.equal((await request('/api/me')).status, 401);
    assert.match((await request('/', { raw: true })).data, /Smile/);
  });

  await t.test('регистрация, формат, резерв, пароль и дубль ника в любом регистре', async () => {
    assert.equal((await request('/api/register', { method: 'POST', body: { nick: 'a!', pass: '1234' } })).status, 400);
    assert.equal((await request('/api/register', { method: 'POST', body: { nick: 'Admin', pass: '1234' } })).status, 400);
    assert.equal((await request('/api/register', { method: 'POST', body: { nick: 'Vasya', pass: '123' } })).status, 400);
    users.Vasya = await register('Vasya', 'secret');
    assert.equal(users.Vasya.user.nick, 'Vasya');
    assert.equal('passHash' in users.Vasya.user, false);
    const duplicate = await request('/api/register', { method: 'POST', body: { nick: 'vAsYa', pass: 'other' } });
    assert.equal(duplicate.status, 400);
    assert.equal(duplicate.data.error, 'Такой ник уже занят');
    assert.equal((await request('/api/login', { method: 'POST', body: { nick: 'VASYA', pass: 'bad' } })).status, 401);
    const login = await request('/api/login', { method: 'POST', body: { nick: 'VASYA', pass: 'secret' } });
    assert.equal(login.status, 200);
    assert.equal((await request('/api/me', { token: login.data.token })).data.user.nick, 'Vasya');
    users.Vasya = login.data;
    users['Маша'] = await register('Маша');
    users.Alex = await register('Alex_7');
    await assert.rejects(connect('not-a-token'));
  });

  await t.test('A добавляет B: оба мгновенно получают один общий чат, повтор открывает его же', async () => {
    socketA = await connect(users.Vasya.token);
    socketB = await connect(users['Маша'].token);
    socketC = await connect(users.Alex.token);

    const chatA = eventOnce(socketA, 'chat:new');
    const chatB = eventOnce(socketB, 'chat:new');
    const friendB = eventOnce(socketB, 'friend:added');
    const started = performance.now();
    const response = await request('/api/add-friend', { method: 'POST', token: users.Vasya.token, body: { nick: 'маша' } });
    assert.equal(response.status, 201);
    const [viewA, viewB, friend] = await Promise.all([chatA, chatB, friendB]);
    assert.ok(performance.now() - started < 1000, 'оба клиента должны узнать о чате меньше чем за секунду');
    dmId = response.data.chat.id;
    assert.equal(viewA.id, dmId); assert.equal(viewB.id, dmId);
    assert.equal(friend.user.nick, 'Vasya');
    assert.equal(response.data.chat.peer.nick, 'Маша');
    const again = await request('/api/add-friend', { method: 'POST', token: users.Vasya.token, body: { nick: 'МАША' } });
    assert.equal(again.data.already, true); assert.equal(again.data.chat.id, dmId);
    assert.equal((await request('/api/chats', { token: users['Маша'].token })).data.chats[0].id, dmId);
  });

  await t.test('сообщение A → B доставляется <1 сек; typing и ✓✓ работают', async () => {
    const delivered = eventOnce(socketB, 'msg:new', (data) => data.chatId === dmId);
    const started = performance.now();
    const ack = await emitAck(socketA, 'msg:send', { chatId: dmId, type: 'text', text: 'Привет, Маша! https://example.com' });
    const incoming = await delivered;
    const elapsed = performance.now() - started;
    assert.equal(ack.ok, true); assert.equal(incoming.message.text, ack.message.text);
    assert.ok(elapsed < 1000, `доставка заняла ${elapsed.toFixed(1)} мс`);
    t.diagnostic(`Задержка доставки: ${elapsed.toFixed(1)} мс`);

    const typing = eventOnce(socketA, 'typing', (data) => data.chatId === dmId);
    socketB.emit('typing', { chatId: dmId });
    assert.equal((await typing).by, 'Маша');

    const read = eventOnce(socketA, 'msg:read', (data) => data.chatId === dmId && data.by === 'Маша');
    socketB.emit('msg:read', { chatId: dmId, ts: incoming.message.ts });
    await read;
    await new Promise((resolve) => setTimeout(resolve, 120));
    const history = await request(`/api/messages/${dmId}`, { token: users.Vasya.token });
    assert.ok(history.data.messages[0].readBy.includes('Маша'));
    const unread = (await request('/api/chats', { token: users['Маша'].token })).data.chats[0].unread;
    assert.equal(unread, 0);
    assert.equal((await emitAck(socketA, 'msg:send', { chatId: dmId, type: 'text', text: '' })).ok, false);
  });

  await t.test('фото/файл загружается, раздаётся и уходит сообщением', async () => {
    const form = new FormData();
    form.append('file', new Blob([Buffer.from('Smile real file payload 🎬')], { type: 'text/plain' }), 'привет.txt');
    const upload = await request('/api/upload', { method: 'POST', token: users.Vasya.token, body: form });
    assert.equal(upload.status, 201, JSON.stringify(upload.data));
    uploaded = upload.data;
    assert.match(uploaded.url, /^\/uploads\//);
    const fileResponse = await fetch(base + uploaded.url);
    assert.equal(await fileResponse.text(), 'Smile real file payload 🎬');
    assert.equal(fileResponse.headers.get('x-content-type-options'), 'nosniff');
    const gotFile = eventOnce(socketB, 'msg:new', (data) => data.message.type === 'file');
    const sent = await emitAck(socketA, 'msg:send', { chatId: dmId, type: 'file', file: uploaded.url, fileName: uploaded.name });
    assert.equal(sent.ok, true);
    assert.equal((await gotFile).message.fileName, 'привет.txt');
  });

  await t.test('профиль, аватар/баннер и пачка Кровавого Джона рассылаются контактам', async () => {
    const updated = eventOnce(socketB, 'profile:update', (user) => user.nick === 'Vasya');
    const response = await request('/api/profile', {
      method: 'POST', token: users.Vasya.token,
      body: { status: 'Улыбнись 😊', avatar: uploaded.url, banner: uploaded.url, frame: 'redjohn', effect: 'redjohn', badge: '🩸' }
    });
    assert.equal(response.status, 200); assert.equal(response.data.user.frame, 'redjohn');
    assert.equal((await updated).effect, 'redjohn');
    assert.equal((await request('/api/profile', { method: 'POST', token: users.Vasya.token, body: { status: 'x'.repeat(81) } })).status, 400);
    assert.equal((await request('/api/profile', { method: 'POST', token: users.Vasya.token, body: { frame: 'hacker' } })).status, 400);
  });

  await t.test('группа до 10: создание у всех, имя отправителя и after=ts', async () => {
    const atB = eventOnce(socketB, 'chat:new', (chat) => chat.type === 'group');
    const atC = eventOnce(socketC, 'chat:new', (chat) => chat.type === 'group');
    const created = await request('/api/group', { method: 'POST', token: users.Vasya.token, body: { name: 'Свои люди', icon: '🔥', members: ['Маша', 'Alex_7'] } });
    assert.equal(created.status, 201); groupId = created.data.chat.id;
    assert.equal((await atB).id, groupId); assert.equal((await atC).id, groupId);
    const timestamp = Date.now();
    await new Promise((resolve) => setTimeout(resolve, 3));
    const gotB = eventOnce(socketB, 'msg:new', (data) => data.chatId === groupId && data.message.type === 'text');
    const gotC = eventOnce(socketC, 'msg:new', (data) => data.chatId === groupId && data.message.type === 'text');
    await emitAck(socketA, 'msg:send', { chatId: groupId, type: 'text', text: 'Всем привет!' });
    const [b, c] = await Promise.all([gotB, gotC]);
    assert.equal(b.message.from, 'Vasya'); assert.equal(c.message.from, 'Vasya');
    const after = await request(`/api/messages/${groupId}?after=${timestamp}`, { token: users.Alex.token });
    assert.equal(after.data.messages.length, 1); assert.equal(after.data.members.length, 3);

    for (let i = 0; i < 8; i++) users[`extra${i}`] = await register(`User_${i}`);
    const tooMany = await request('/api/group', { method: 'POST', token: users.Vasya.token, body: { name: 'Слишком много', members: Object.keys(users).filter((nick) => nick !== 'Vasya') } });
    assert.equal(tooMany.status, 400);
  });

  await t.test('сигналинг аудио/видеозвонка: invite → accept → offer/ICE → answer → end', async () => {
    const callId = '11111111-2222-4333-8444-555555555555';
    const invited = eventOnce(socketB, 'call:invite');
    const invite = await emitAck(socketA, 'call:invite', { to: 'Маша', from: 'spoof', video: true, callId });
    assert.equal(invite.ok, true);
    const incoming = await invited;
    assert.deepEqual(incoming, { from: 'Vasya', video: true, callId });

    const accepted = eventOnce(socketA, 'call:accept');
    await emitAck(socketB, 'call:accept', { from: 'Маша', callId });
    assert.equal((await accepted).from, 'Маша');

    const offered = eventOnce(socketB, 'call:offer');
    await emitAck(socketA, 'call:offer', { from: 'Vasya', sdp: { type: 'offer', sdp: 'v=0 test-offer' }, callId });
    assert.equal((await offered).sdp.sdp, 'v=0 test-offer');

    const iceAtA = eventOnce(socketA, 'call:ice');
    await emitAck(socketB, 'call:ice', { from: 'Маша', candidate: { candidate: 'candidate:1 1 UDP 1 127.0.0.1 9 typ host' }, callId });
    assert.ok((await iceAtA).candidate.candidate.startsWith('candidate:'));

    const answered = eventOnce(socketA, 'call:answer');
    await emitAck(socketB, 'call:answer', { from: 'Маша', sdp: { type: 'answer', sdp: 'v=0 test-answer' }, callId });
    assert.equal((await answered).sdp.type, 'answer');

    const ended = eventOnce(socketB, 'call:end');
    await emitAck(socketA, 'call:end', { from: 'Vasya', callId });
    assert.equal((await ended).callId, callId);
    assert.equal((await emitAck(socketA, 'call:offer', { sdp: {}, callId })).ok, false);
  });

  await t.test('атомарная БД и постоянный вход переживают перезапуск сервера', async () => {
    socketA.disconnect(); socketB.disconnect(); socketC.disconnect();
    await stopServer();
    await startServer();
    const me = await request('/api/me', { token: users.Vasya.token });
    assert.equal(me.status, 200); assert.equal(me.data.user.nick, 'Vasya'); assert.equal(me.data.user.frame, 'redjohn');
    const chats = await request('/api/chats', { token: users.Vasya.token });
    assert.equal(chats.data.chats.length, 2);
    const duplicate = await request('/api/register', { method: 'POST', body: { nick: 'VASYA', pass: 'xxxx' } });
    assert.equal(duplicate.status, 400);
    assert.equal(await (await fetch(base + uploaded.url)).text(), 'Smile real file payload 🎬');
    const stats = await request('/api/stats');
    assert.equal(stats.data.users, 11); assert.ok(stats.data.messages >= 4);
  });
});
