'use strict';

const path = require('path');
const fs = require('fs');
const http = require('http');
const crypto = require('crypto');
const express = require('express');
const multer = require('multer');
const { Server } = require('socket.io');

const PORT = Number(process.env.PORT || 3000);
const ROOT = __dirname;
const DATA_DIR = process.env.DATA_DIR || path.join(ROOT, 'data');
const DB_FILE = process.env.DB_FILE || path.join(DATA_DIR, 'db.json');
const UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(ROOT, 'uploads');
const MAX_FILE_SIZE = 200 * 1024 * 1024;
const MAX_MESSAGES_PER_CHAT = 5000;
const NICK_RE = /^(?=.{3,20}$)[A-Za-zА-Яа-яЁё0-9_]+$/;
const RESERVED = new Set([
  'admin', 'administrator', 'support', 'smile', 'system', 'moderator', 'root',
  'official', 'security', 'help', 'админ', 'администратор', 'поддержка', 'система'
]);
const FRAMES = new Set(['none', 'redjohn', 'mentalist', 'gamer', 'cinema', 'neon', 'gothic', 'joker', 'space', 'anime', 'horror', 'fire', 'ice', 'royal']);
const EFFECTS = new Set(['none', 'redjohn', 'matrix', 'sakura', 'fire', 'snow', 'stars', 'neon', 'horror', 'hearts', 'confetti']);
const BADGES = new Set(['', '🩸', '🎩', '🎮', '📺', '🃏', '👑', '⚡', '🔥', '❄️', '🌌', '💀', '🦇', '🎭', '🦊', '🐺', '🥷', '🤖', '💯', '🌟']);
const MESSAGE_TYPES = new Set(['text', 'photo', 'video', 'round', 'audio', 'file', 'system']);

fs.mkdirSync(path.dirname(DB_FILE), { recursive: true });
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

function loadDb() {
  if (!fs.existsSync(DB_FILE)) return { version: 1, users: {}, tokens: {}, chats: {} };
  const parsed = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
  return {
    version: 1,
    users: parsed.users || {},
    tokens: parsed.tokens || {},
    chats: parsed.chats || {}
  };
}

let db = loadDb();
let saveTimer = null;
let saving = false;
let saveAgain = false;

function persistNow() {
  clearTimeout(saveTimer);
  saveTimer = null;
  if (saving) {
    saveAgain = true;
    return;
  }
  saving = true;
  const temp = `${DB_FILE}.${process.pid}.tmp`;
  try {
    fs.writeFileSync(temp, JSON.stringify(db), { mode: 0o600 });
    fs.renameSync(temp, DB_FILE);
  } finally {
    saving = false;
    if (saveAgain) {
      saveAgain = false;
      scheduleSave();
    }
  }
}

function scheduleSave() {
  if (saveTimer) return;
  saveTimer = setTimeout(() => {
    try {
      persistNow();
    } catch (error) {
      console.error('Не удалось сохранить базу:', error);
      saveTimer = setTimeout(() => persistNow(), 500);
    }
  }, 80);
}

const keyOf = (nick) => String(nick || '').trim().toLocaleLowerCase('ru-RU');
const id = () => crypto.randomUUID();
const token = () => crypto.randomBytes(32).toString('hex');
const clampText = (value, max) => String(value == null ? '' : value).trim().slice(0, max);

function hashPassword(pass, salt = crypto.randomBytes(16).toString('hex')) {
  return `${salt}:${crypto.scryptSync(String(pass), salt, 32).toString('hex')}`;
}

function verifyPassword(pass, stored) {
  try {
    const [salt, expectedHex] = String(stored).split(':');
    const actual = crypto.scryptSync(String(pass), salt, 32);
    const expected = Buffer.from(expectedHex, 'hex');
    return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

function publicUser(userOrKey) {
  const user = typeof userOrKey === 'string' ? db.users[userOrKey] : userOrKey;
  if (!user) return null;
  return {
    nick: user.nick,
    status: user.status || '',
    avatar: user.avatar || '',
    banner: user.banner || '',
    frame: user.frame || 'none',
    effect: user.effect || 'none',
    badge: user.badge || '',
    createdAt: user.createdAt
  };
}

const online = new Map(); // canonical nick -> Set<socket.id>
const calls = new Map(); // callId -> { a, b, video, createdAt }
const isOnline = (key) => Boolean(online.get(key)?.size);

function contactsFor(key) {
  const result = new Set();
  for (const chat of Object.values(db.chats)) {
    if (!chat.members.includes(key)) continue;
    for (const member of chat.members) if (member !== key) result.add(member);
  }
  return result;
}

function issueSession(user) {
  const value = token();
  db.tokens[value] = { nick: keyOf(user.nick), createdAt: Date.now() };
  scheduleSave();
  return { token: value, user: publicUser(user) };
}

function serializeMessage(message) {
  return {
    id: message.id,
    from: db.users[message.from]?.nick || message.from,
    type: message.type,
    text: message.text || '',
    file: message.file || '',
    fileName: message.fileName || '',
    dur: message.dur || 0,
    ts: message.ts,
    readBy: (message.readBy || []).map((key) => db.users[key]?.nick || key)
  };
}

function chatView(chat, viewerKey) {
  const members = chat.members.map((key) => db.users[key]?.nick || key);
  const peerKey = chat.type === 'dm' ? chat.members.find((key) => key !== viewerKey) : null;
  const lastRaw = chat.messages[chat.messages.length - 1];
  return {
    id: chat.id,
    type: chat.type,
    name: chat.name || '',
    icon: chat.icon || '😊',
    members,
    createdAt: chat.createdAt,
    peer: peerKey ? publicUser(peerKey) : null,
    online: peerKey ? isOnline(peerKey) : false,
    last: lastRaw ? serializeMessage(lastRaw) : null,
    unread: chat.messages.reduce((count, message) => (
      count + (message.from !== viewerKey && !(message.readBy || []).includes(viewerKey) ? 1 : 0)
    ), 0)
  };
}

function findDm(a, b) {
  return Object.values(db.chats).find((chat) => (
    chat.type === 'dm' && chat.members.length === 2 && chat.members.includes(a) && chat.members.includes(b)
  ));
}

function safeUploadUrl(value) {
  const url = String(value || '');
  return !url || /^\/uploads\/[A-Za-z0-9._-]+$/.test(url);
}

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  maxHttpBufferSize: 2 * 1024 * 1024,
  cors: { origin: true, credentials: false }
});

app.disable('x-powered-by');
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'same-origin');
  next();
});
app.use(express.json({ limit: '2mb' }));
app.use('/uploads', express.static(UPLOAD_DIR, {
  maxAge: '7d',
  setHeaders(res, filePath) {
    if (/\.(html?|svg|xml|js|mjs)$/i.test(filePath)) {
      res.setHeader('Content-Type', 'application/octet-stream');
      res.setHeader('Content-Disposition', 'attachment');
    }
  }
}));
app.use(express.static(path.join(ROOT, 'public')));

function auth(req, res, next) {
  const match = /^Bearer\s+(.+)$/i.exec(req.headers.authorization || '');
  const session = match && db.tokens[match[1]];
  const user = session && db.users[session.nick];
  if (!user) return res.status(401).json({ error: 'Нужно войти в аккаунт' });
  req.userKey = session.nick;
  req.user = user;
  next();
}

app.post('/api/register', (req, res) => {
  const nick = clampText(req.body?.nick, 40);
  const pass = String(req.body?.pass || '');
  if (!NICK_RE.test(nick)) {
    return res.status(400).json({ error: 'Ник: 3–20 символов — буквы, цифры или _' });
  }
  const key = keyOf(nick);
  if (RESERVED.has(key)) return res.status(400).json({ error: 'Этот ник зарезервирован' });
  if (db.users[key]) return res.status(400).json({ error: 'Такой ник уже занят' });
  if (pass.length < 4 || pass.length > 128) {
    return res.status(400).json({ error: 'Пароль должен быть от 4 до 128 символов' });
  }
  const user = {
    nick,
    passHash: hashPassword(pass),
    status: 'Привет! Я в Smile 😊',
    avatar: '',
    banner: '',
    frame: 'none',
    effect: 'none',
    badge: '',
    createdAt: Date.now()
  };
  db.users[key] = user;
  const session = issueSession(user);
  scheduleSave();
  res.status(201).json(session);
});

app.post('/api/login', (req, res) => {
  const key = keyOf(req.body?.nick);
  const user = db.users[key];
  if (!user || !verifyPassword(String(req.body?.pass || ''), user.passHash)) {
    return res.status(401).json({ error: 'Неверный ник или пароль' });
  }
  res.json(issueSession(user));
});

app.get('/api/me', auth, (req, res) => res.json({ user: publicUser(req.user) }));

app.get('/api/user/:nick', auth, (req, res) => {
  const key = keyOf(req.params.nick);
  const user = db.users[key];
  if (!user) return res.status(404).json({ error: 'Пользователь не найден' });
  res.json({ user: publicUser(user), isFriend: Boolean(findDm(req.userKey, key)), online: isOnline(key) });
});

app.post('/api/add-friend', auth, (req, res) => {
  const friendKey = keyOf(req.body?.nick);
  const friend = db.users[friendKey];
  if (!friend) return res.status(404).json({ error: 'Такого пользователя нет' });
  if (friendKey === req.userKey) return res.status(400).json({ error: 'Нельзя добавить самого себя' });

  let chat = findDm(req.userKey, friendKey);
  if (chat) return res.json({ chat: chatView(chat, req.userKey), already: true });

  chat = { id: id(), type: 'dm', name: '', icon: '😊', members: [req.userKey, friendKey], createdAt: Date.now(), messages: [] };
  db.chats[chat.id] = chat;
  scheduleSave();

  for (const member of chat.members) {
    const otherKey = chat.members.find((key) => key !== member);
    io.to(`user:${member}`).socketsJoin(`chat:${chat.id}`);
    io.to(`user:${member}`).emit('chat:new', chatView(chat, member));
    io.to(`user:${member}`).emit('friend:added', { nick: db.users[otherKey].nick, user: publicUser(otherKey) });
  }
  res.status(201).json({ chat: chatView(chat, req.userKey) });
});

app.post('/api/group', auth, (req, res) => {
  const name = clampText(req.body?.name, 40);
  const icon = clampText(req.body?.icon, 8) || '😊';
  if (!name) return res.status(400).json({ error: 'Введите название группы' });
  if (!Array.isArray(req.body?.members)) return res.status(400).json({ error: 'Укажите участников' });
  const keys = [...new Set(req.body.members.map(keyOf).filter((key) => key && key !== req.userKey))];
  if (keys.length < 1) return res.status(400).json({ error: 'Добавьте хотя бы одного участника' });
  if (keys.length + 1 > 10) return res.status(400).json({ error: 'В группе может быть максимум 10 человек' });
  if (keys.some((key) => !db.users[key])) {
    const missing = req.body.members.find((nick) => !db.users[keyOf(nick)]);
    return res.status(404).json({ error: `Пользователь ${missing} не найден` });
  }
  const chat = {
    id: id(), type: 'group', name, icon, members: [req.userKey, ...keys], createdAt: Date.now(), messages: []
  };
  db.chats[chat.id] = chat;
  const system = {
    id: id(), from: req.userKey, type: 'system', text: `${req.user.nick} создал(а) группу «${name}»`,
    file: '', fileName: '', dur: 0, ts: Date.now(), readBy: chat.members.slice()
  };
  chat.messages.push(system);
  scheduleSave();
  for (const member of chat.members) {
    io.to(`user:${member}`).socketsJoin(`chat:${chat.id}`);
    io.to(`user:${member}`).emit('chat:new', chatView(chat, member));
    io.to(`user:${member}`).emit('msg:new', { chatId: chat.id, message: serializeMessage(system) });
  }
  res.status(201).json({ chat: chatView(chat, req.userKey) });
});

app.get('/api/chats', auth, (req, res) => {
  const chats = Object.values(db.chats)
    .filter((chat) => chat.members.includes(req.userKey))
    .map((chat) => chatView(chat, req.userKey))
    .sort((a, b) => (b.last?.ts || b.createdAt) - (a.last?.ts || a.createdAt));
  res.json({ chats });
});

app.get('/api/messages/:chatId', auth, (req, res) => {
  const chat = db.chats[req.params.chatId];
  if (!chat || !chat.members.includes(req.userKey)) return res.status(404).json({ error: 'Чат не найден' });
  const after = Number(req.query.after || 0);
  const source = after > 0 ? chat.messages.filter((message) => message.ts > after) : chat.messages.slice(-300);
  res.json({
    messages: source.map(serializeMessage),
    members: chat.members.map(publicUser).filter(Boolean)
  });
});

const storage = multer.diskStorage({
  destination: (_req, _file, callback) => callback(null, UPLOAD_DIR),
  filename: (_req, file, callback) => {
    const ext = path.extname(file.originalname).toLowerCase().replace(/[^a-z0-9.]/g, '').slice(0, 12);
    callback(null, `${id()}${ext}`);
  }
});
const upload = multer({ storage, limits: { fileSize: MAX_FILE_SIZE, files: 1 } });

app.post('/api/upload', auth, upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Файл не получен' });
  // multipart historically decodes filenames as latin1; restore Cyrillic UTF-8 names.
  const decodedName = Buffer.from(req.file.originalname, 'latin1').toString('utf8');
  const originalName = decodedName.includes('\uFFFD') ? req.file.originalname : decodedName;
  res.status(201).json({
    url: `/uploads/${req.file.filename}`,
    name: originalName.slice(0, 255),
    size: req.file.size,
    mime: req.file.mimetype
  });
});

app.post('/api/profile', auth, (req, res) => {
  const body = req.body || {};
  if (body.status !== undefined) {
    if (String(body.status).length > 80) return res.status(400).json({ error: 'Статус — максимум 80 символов' });
    req.user.status = String(body.status);
  }
  for (const field of ['avatar', 'banner']) {
    if (body[field] !== undefined) {
      if (!safeUploadUrl(body[field])) return res.status(400).json({ error: 'Некорректная картинка' });
      req.user[field] = body[field];
    }
  }
  if (body.frame !== undefined) {
    if (!FRAMES.has(body.frame)) return res.status(400).json({ error: 'Неизвестная рамка' });
    req.user.frame = body.frame;
  }
  if (body.effect !== undefined) {
    if (!EFFECTS.has(body.effect)) return res.status(400).json({ error: 'Неизвестный эффект' });
    req.user.effect = body.effect;
  }
  if (body.badge !== undefined) {
    if (!BADGES.has(body.badge)) return res.status(400).json({ error: 'Неизвестный значок' });
    req.user.badge = body.badge;
  }
  scheduleSave();
  const user = publicUser(req.user);
  for (const contact of contactsFor(req.userKey)) io.to(`user:${contact}`).emit('profile:update', user);
  io.to(`user:${req.userKey}`).emit('profile:update', user);
  res.json({ user });
});

app.get('/api/stats', (_req, res) => {
  const chats = Object.values(db.chats);
  res.json({
    users: Object.keys(db.users).length,
    chats: chats.length,
    messages: chats.reduce((sum, chat) => sum + chat.messages.length, 0)
  });
});

app.use('/api', (_req, res) => res.status(404).json({ error: 'Метод не найден' }));
app.use((error, _req, res, _next) => {
  console.error(error);
  if (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({ error: 'Файл больше 200 МБ' });
  }
  res.status(error.type === 'entity.parse.failed' ? 400 : 500).json({ error: 'Что-то пошло не так. Попробуйте ещё раз.' });
});

io.use((socket, next) => {
  const value = socket.handshake.auth?.token || socket.handshake.query?.token;
  const session = value && db.tokens[String(value)];
  if (!session || !db.users[session.nick]) return next(new Error('unauthorized'));
  socket.data.key = session.nick;
  next();
});

function canChat(socket, chatId) {
  const chat = db.chats[chatId];
  return chat && chat.members.includes(socket.data.key) ? chat : null;
}

function routeCall(socket, event, data, ack) {
  const call = calls.get(String(data?.callId || ''));
  if (!call || (call.a !== socket.data.key && call.b !== socket.data.key)) {
    if (typeof ack === 'function') ack({ ok: false, error: 'Звонок уже завершён' });
    return;
  }
  const other = call.a === socket.data.key ? call.b : call.a;
  const payload = { ...data, from: db.users[socket.data.key].nick };
  delete payload.to;
  io.to(`user:${other}`).emit(event, payload);
  if (event === 'call:end' || event === 'call:reject') calls.delete(String(data.callId));
  if (typeof ack === 'function') ack({ ok: true });
}

io.on('connection', (socket) => {
  const key = socket.data.key;
  socket.join(`user:${key}`);
  for (const chat of Object.values(db.chats)) {
    if (chat.members.includes(key)) socket.join(`chat:${chat.id}`);
  }

  if (!online.has(key)) online.set(key, new Set());
  const first = online.get(key).size === 0;
  online.get(key).add(socket.id);
  const contacts = contactsFor(key);
  for (const contact of contacts) {
    io.to(`user:${contact}`).emit('presence', { nick: db.users[key].nick, online: true });
    socket.emit('presence', { nick: db.users[contact].nick, online: isOnline(contact) });
  }
  if (!contacts.size && first) socket.emit('presence', { nick: db.users[key].nick, online: true });

  socket.on('msg:send', (data, ack) => {
    const reply = typeof ack === 'function' ? ack : () => {};
    const chat = canChat(socket, String(data?.chatId || ''));
    if (!chat) return reply({ ok: false, error: 'Чат не найден' });
    const type = MESSAGE_TYPES.has(data.type) ? data.type : 'text';
    const text = clampText(data.text, 10000);
    const file = String(data.file || '');
    if (type !== 'text' && type !== 'system' && !safeUploadUrl(file)) return reply({ ok: false, error: 'Прикрепите файл' });
    if (type === 'text' && !text) return reply({ ok: false, error: 'Пустое сообщение' });
    const message = {
      id: id(), from: key, type, text, file,
      fileName: clampText(data.fileName, 255), dur: Math.max(0, Math.min(86400, Number(data.dur) || 0)),
      ts: Date.now(), readBy: [key]
    };
    chat.messages.push(message);
    if (chat.messages.length > MAX_MESSAGES_PER_CHAT) chat.messages.splice(0, chat.messages.length - MAX_MESSAGES_PER_CHAT);
    scheduleSave();
    const serialized = serializeMessage(message);
    io.to(`chat:${chat.id}`).emit('msg:new', { chatId: chat.id, message: serialized });
    reply({ ok: true, message: serialized });
  });

  socket.on('msg:read', (data) => {
    const chat = canChat(socket, String(data?.chatId || ''));
    if (!chat) return;
    const ts = Math.min(Date.now(), Number(data?.ts) || Date.now());
    let changed = false;
    for (const message of chat.messages) {
      if (message.ts <= ts && message.from !== key && !message.readBy.includes(key)) {
        message.readBy.push(key);
        changed = true;
      }
    }
    if (changed) scheduleSave();
    io.to(`chat:${chat.id}`).emit('msg:read', { chatId: chat.id, by: db.users[key].nick, ts });
  });

  socket.on('typing', (data) => {
    const chat = canChat(socket, String(data?.chatId || ''));
    if (!chat) return;
    socket.to(`chat:${chat.id}`).emit('typing', { chatId: chat.id, by: db.users[key].nick });
  });

  socket.on('call:invite', (data, ack) => {
    const reply = typeof ack === 'function' ? ack : () => {};
    const other = keyOf(data?.to || data?.nick);
    if (!db.users[other] || other === key || !findDm(key, other)) return reply({ ok: false, error: 'Пользователь недоступен' });
    if (!isOnline(other)) return reply({ ok: false, error: 'Сейчас собеседник не в сети' });
    const callId = /^[A-Za-z0-9-]{8,64}$/.test(String(data?.callId || '')) ? String(data.callId) : id();
    calls.set(callId, { a: key, b: other, video: Boolean(data?.video), createdAt: Date.now() });
    io.to(`user:${other}`).emit('call:invite', { from: db.users[key].nick, video: Boolean(data?.video), callId });
    reply({ ok: true, callId });
  });

  for (const event of ['call:accept', 'call:reject', 'call:end', 'call:offer', 'call:answer', 'call:ice']) {
    socket.on(event, (data, ack) => routeCall(socket, event, data || {}, ack));
  }

  socket.on('disconnect', () => {
    const sockets = online.get(key);
    sockets?.delete(socket.id);
    if (sockets && sockets.size === 0) {
      online.delete(key);
      for (const contact of contactsFor(key)) {
        io.to(`user:${contact}`).emit('presence', { nick: db.users[key].nick, online: false });
      }
    }
    for (const [callId, call] of calls) {
      if (call.a !== key && call.b !== key) continue;
      if (isOnline(key)) continue; // another device or native service is still connected
      const other = call.a === key ? call.b : call.a;
      io.to(`user:${other}`).emit('call:end', { from: db.users[key].nick, callId });
      calls.delete(callId);
    }
  });
});

const callSweeper = setInterval(() => {
  const cutoff = Date.now() - 2 * 60 * 60 * 1000;
  for (const [callId, call] of calls) if (call.createdAt < cutoff) calls.delete(callId);
}, 10 * 60 * 1000);
callSweeper.unref();

function start(port = PORT) {
  return new Promise((resolve) => server.listen(port, '0.0.0.0', () => resolve(server)));
}

function shutdown() {
  persistNow();
  clearInterval(callSweeper);
  io.close();
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 1500).unref();
}

if (require.main === module) {
  start().then(() => console.log(`😊 Smile запущен: http://0.0.0.0:${server.address().port}`));
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

module.exports = { app, server, io, start, persistNow };
