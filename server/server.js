'use strict';

const path = require('node:path');
const fs = require('node:fs');
const http = require('node:http');
const crypto = require('node:crypto');
const express = require('express');
const multer = require('multer');
const { Server } = require('socket.io');
const { DriveStore, SAFE_FILE } = require('./driveStore');

const PORT = Number(process.env.PORT || 3000);
const ROOT = __dirname;
const DATA_DIR = process.env.DATA_DIR || path.join(ROOT, 'data');
const DB_FILE = process.env.DB_FILE || path.join(DATA_DIR, 'db.json');
const UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(ROOT, 'uploads');
const MAX_FILE_SIZE = 200 * 1024 * 1024;
const MAX_MESSAGES_PER_CHAT = 5000;
const OWNER_NICK = 'ApJIaH';
const OWNER_KEY = 'apjiah';
const OWNER_SETUP_KEY = String(process.env.SMILE_OWNER_SETUP_KEY || '');
const NICK_RE = /^(?=.{3,20}$)[A-Za-zА-Яа-яЁё0-9_]+$/;
const RESERVED = new Set([
  'admin', 'administrator', 'support', 'smile', 'system', 'moderator', 'root',
  'official', 'security', 'help', 'админ', 'администратор', 'поддержка', 'система', OWNER_KEY
]);
const FRAMES = new Set(['none', 'redjohn', 'mentalist', 'gamer', 'cinema', 'neon', 'gothic', 'joker', 'space', 'anime', 'horror', 'fire', 'ice', 'royal']);
const EFFECTS = new Set(['none', 'redjohn', 'matrix', 'sakura', 'fire', 'snow', 'stars', 'neon', 'horror', 'hearts', 'confetti']);
const BADGES = new Set(['', '🩸', '🎩', '🎮', '📺', '🃏', '👑', '⚡', '🔥', '❄️', '🌌', '💀', '🦇', '🎭', '🦊', '🐺', '🥷', '🤖', '💯', '🌟', '🌸', '😊', '🛡️']);
const MESSAGE_TYPES = new Set(['text', 'photo', 'video', 'round', 'voice', 'audio', 'file', 'system']);

fs.mkdirSync(path.dirname(DB_FILE), { recursive: true, mode: 0o700 });
fs.mkdirSync(UPLOAD_DIR, { recursive: true, mode: 0o700 });

const keyOf = (nick) => String(nick || '').trim().toLocaleLowerCase('ru-RU');
const id = () => crypto.randomUUID();
const token = () => crypto.randomBytes(32).toString('hex');
const clampText = (value, max) => String(value == null ? '' : value).trim().slice(0, max);
const asyncRoute = (handler) => (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);

function cleanLine(value, max) {
  return clampText(String(value == null ? '' : value).replace(/[\u0000-\u001f\u007f]/g, ' '), max);
}

function cleanMultiline(value, max) {
  return clampText(String(value == null ? '' : value).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, ''), max);
}

function normalizeBadges(value, legacy = '') {
  const source = Array.isArray(value) ? value : (legacy ? [legacy] : []);
  return [...new Set(source.filter((badge) => typeof badge === 'string' && badge && BADGES.has(badge)))].slice(0, 8);
}

function normalizeMeta(meta = {}) {
  const rawAnnouncement = meta.announcement && typeof meta.announcement === 'object' ? meta.announcement : {};
  const audit = Array.isArray(meta.audit) ? meta.audit.slice(-300).filter((entry) => entry && typeof entry === 'object').map((entry) => ({
    id: String(entry.id || id()),
    at: Number(entry.at) || 0,
    actor: cleanLine(entry.actor, 40),
    action: cleanLine(entry.action, 60),
    target: cleanLine(entry.target, 40),
    details: entry.details && typeof entry.details === 'object' && !Array.isArray(entry.details)
      ? Object.fromEntries(Object.entries(entry.details).slice(0, 6).map(([key, value]) => [cleanLine(key, 30), cleanLine(value, 180)]))
      : {}
  })) : [];
  return {
    updatedAt: Math.max(0, Number(meta.updatedAt) || 0),
    ownerKey: meta.ownerKey === OWNER_KEY ? OWNER_KEY : '',
    announcement: {
      text: cleanMultiline(rawAnnouncement.text, 280),
      enabled: Boolean(rawAnnouncement.enabled && rawAnnouncement.text),
      updatedAt: Number(rawAnnouncement.updatedAt) || 0,
      by: cleanLine(rawAnnouncement.by, 40)
    },
    audit
  };
}

function migrateDatabase(parsed = {}) {
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('Некорректный формат базы Smile');
  const next = { version: 2, meta: normalizeMeta(parsed.meta), users: {}, tokens: {}, chats: {} };
  for (const [storedKey, raw] of Object.entries(parsed.users || {})) {
    if (!raw || typeof raw !== 'object') continue;
    const key = keyOf(raw.nick || storedKey);
    if (!key) continue;
    const createdAt = Number(raw.createdAt) || Date.now();
    const badges = normalizeBadges(raw.badges, raw.badge);
    next.users[key] = {
      ...raw,
      nick: cleanLine(raw.nick || storedKey, 20) || storedKey,
      passHash: String(raw.passHash || ''),
      displayName: cleanLine(raw.displayName || raw.nick || storedKey, 32),
      pronouns: cleanLine(raw.pronouns, 24),
      status: cleanMultiline(raw.status, 80),
      about: cleanMultiline(raw.about, 600),
      avatar: String(raw.avatar || ''),
      banner: String(raw.banner || ''),
      accent: /^#[0-9a-f]{6}$/i.test(String(raw.accent || '')) ? String(raw.accent).toLowerCase() : '#8b5cf6',
      frame: FRAMES.has(raw.frame) ? raw.frame : 'none',
      effect: EFFECTS.has(raw.effect) ? raw.effect : 'none',
      badge: badges[0] || (BADGES.has(raw.badge) ? raw.badge : ''),
      badges,
      createdAt,
      profileUpdatedAt: Number(raw.profileUpdatedAt) || createdAt,
      sessionVersion: Math.max(0, Math.floor(Number(raw.sessionVersion) || 0)),
      mustChangePassword: Boolean(raw.mustChangePassword),
      blockedAt: Math.max(0, Number(raw.blockedAt) || 0),
      blockedReason: cleanLine(raw.blockedReason, 160),
      lastSeenAt: Math.max(0, Number(raw.lastSeenAt) || 0)
    };
  }
  for (const [value, raw] of Object.entries(parsed.tokens || {})) {
    if (!raw || typeof raw !== 'object' || !next.users[keyOf(raw.nick)]) continue;
    next.tokens[value] = {
      nick: keyOf(raw.nick),
      createdAt: Number(raw.createdAt) || Date.now(),
      version: Math.max(0, Math.floor(Number(raw.version) || 0))
    };
  }
  for (const [chatId, raw] of Object.entries(parsed.chats || {})) {
    if (!raw || typeof raw !== 'object' || !Array.isArray(raw.members) || !Array.isArray(raw.messages)) continue;
    next.chats[chatId] = {
      ...raw,
      id: String(raw.id || chatId),
      type: raw.type === 'group' ? 'group' : 'dm',
      name: cleanLine(raw.name, 40),
      icon: cleanLine(raw.icon, 8) || '😊',
      members: [...new Set(raw.members.map(keyOf).filter((key) => next.users[key]))],
      createdAt: Number(raw.createdAt) || Date.now(),
      messages: raw.messages.filter((message) => message && typeof message === 'object').map((message) => ({
        ...message,
        readBy: Array.isArray(message.readBy) ? message.readBy.map(keyOf) : [],
        wave: Array.isArray(message.wave) ? message.wave.slice(0, 64).map((n) => Math.max(0, Math.min(1, Number(n) || 0))) : []
      }))
    };
  }
  return next;
}

function loadDb() {
  if (!fs.existsSync(DB_FILE)) return migrateDatabase({ version: 1, users: {}, tokens: {}, chats: {} });
  return migrateDatabase(JSON.parse(fs.readFileSync(DB_FILE, 'utf8')));
}

let db = loadDb();
const drive = new DriveStore({ dbFile: DB_FILE, uploadDir: UPLOAD_DIR });
let saveTimer = null;
let saving = false;
let saveAgain = false;

function persistNow({ remote = true } = {}) {
  clearTimeout(saveTimer);
  saveTimer = null;
  if (saving) {
    saveAgain = true;
    return;
  }
  saving = true;
  const temp = `${DB_FILE}.${process.pid}.tmp`;
  try {
    db.meta.updatedAt = Date.now();
    fs.writeFileSync(temp, JSON.stringify(db), { mode: 0o600 });
    fs.renameSync(temp, DB_FILE);
    if (remote) drive.scheduleBackup();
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
      saveTimer = setTimeout(() => {
        try { persistNow(); } catch (retryError) { console.error('Повторное сохранение базы:', retryError); }
      }, 500);
    }
  }, 80);
}

function audit(actorKey, action, targetKey = '', details = {}) {
  const safeDetails = Object.fromEntries(Object.entries(details).slice(0, 6).map(([key, value]) => [
    cleanLine(key, 30), typeof value === 'boolean' || typeof value === 'number' ? value : cleanLine(value, 180)
  ]));
  db.meta.audit.push({
    id: id(), at: Date.now(),
    actor: db.users[actorKey]?.nick || cleanLine(actorKey, 40),
    action: cleanLine(action, 60),
    target: db.users[targetKey]?.nick || cleanLine(targetKey, 40),
    details: safeDetails
  });
  if (db.meta.audit.length > 300) db.meta.audit.splice(0, db.meta.audit.length - 300);
}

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

function secretEquals(actual, expected) {
  if (!expected || expected.length < 24) return false;
  const a = Buffer.from(String(actual || ''));
  const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

const isOwnerKey = (key) => key === OWNER_KEY && db.meta.ownerKey === OWNER_KEY && Boolean(db.users[OWNER_KEY]);

function publicUser(userOrKey) {
  const key = typeof userOrKey === 'string' ? userOrKey : keyOf(userOrKey?.nick);
  const user = typeof userOrKey === 'string' ? db.users[userOrKey] : userOrKey;
  if (!user) return null;
  const badges = normalizeBadges(user.badges, user.badge);
  return {
    nick: user.nick,
    displayName: user.displayName || user.nick,
    pronouns: user.pronouns || '',
    status: user.status || '',
    about: user.about || '',
    avatar: user.avatar || '',
    banner: user.banner || '',
    accent: user.accent || '#8b5cf6',
    frame: user.frame || 'none',
    effect: user.effect || 'none',
    badge: badges[0] || '',
    badges,
    role: isOwnerKey(key) ? 'owner' : 'member',
    createdAt: user.createdAt,
    profileUpdatedAt: user.profileUpdatedAt || user.createdAt
  };
}

function selfUser(user) {
  return { ...publicUser(user), mustChangePassword: Boolean(user.mustChangePassword) };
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
  db.tokens[value] = { nick: keyOf(user.nick), createdAt: Date.now(), version: user.sessionVersion || 0 };
  scheduleSave();
  return { token: value, user: selfUser(user) };
}

function revokeSessions(targetKey) {
  const user = db.users[targetKey];
  if (!user) return 0;
  user.sessionVersion = (user.sessionVersion || 0) + 1;
  let count = 0;
  for (const [value, session] of Object.entries(db.tokens)) {
    if (session.nick === targetKey) {
      delete db.tokens[value];
      count++;
    }
  }
  return count;
}

function disconnectUser(targetKey, reason) {
  io.to(`user:${targetKey}`).emit('auth:revoked', { reason });
  io.in(`user:${targetKey}`).disconnectSockets(true);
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
    wave: Array.isArray(message.wave) ? message.wave : [],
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
  if (!url) return true;
  const match = /^\/uploads\/([A-Za-z0-9][A-Za-z0-9._-]{0,100})$/.exec(url);
  return Boolean(match && SAFE_FILE.test(match[1]) && !match[1].includes('..'));
}

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  maxHttpBufferSize: 2 * 1024 * 1024,
  cors: { origin: true, credentials: false }
});

app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'same-origin');
  res.setHeader('Permissions-Policy', 'camera=(self), microphone=(self), geolocation=()');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
  if (process.env.NODE_ENV === 'production') {
    res.setHeader('Content-Security-Policy', [
      "default-src 'self'", "script-src 'self'", "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob:", "media-src 'self' blob: data:", "connect-src 'self' ws: wss:",
      "font-src 'self' data:", "worker-src 'self' blob:", "object-src 'none'", "base-uri 'none'",
      "form-action 'self'", "frame-ancestors 'none'"
    ].join('; '));
  }
  if (req.path === '/' || req.path === '/index.html') res.setHeader('Cache-Control', 'no-cache');
  next();
});
app.use(express.json({ limit: '2mb' }));

const uploadStatic = express.static(UPLOAD_DIR, {
  maxAge: '7d',
  setHeaders(res, filePath) {
    if (/\.(html?|svg|xml|js|mjs)$/i.test(filePath)) {
      res.setHeader('Content-Type', 'application/octet-stream');
      res.setHeader('Content-Disposition', 'attachment');
    }
  }
});
app.use('/uploads', asyncRoute(async (req, res, next) => {
  const filename = String(req.path || '').replace(/^\//, '');
  if (filename && (!SAFE_FILE.test(filename) || filename.includes('..'))) {
    return res.status(404).json({ error: 'Файл не найден' });
  }
  if (filename && !fs.existsSync(path.join(UPLOAD_DIR, filename)) && drive.enabled) {
    await drive.ensureUploadLocal(filename);
  }
  uploadStatic(req, res, next);
}));
app.use(express.static(path.join(ROOT, 'public')));

function createRateLimiter({ windowMs, max, prefix }) {
  const buckets = new Map();
  return (req, res, next) => {
    const now = Date.now();
    if (buckets.size > 5000) {
      for (const [key, entry] of buckets) if (entry.resetAt <= now) buckets.delete(key);
    }
    const key = `${prefix}:${req.ip || req.socket.remoteAddress || 'unknown'}`;
    let entry = buckets.get(key);
    if (!entry || entry.resetAt <= now) entry = { count: 0, resetAt: now + windowMs };
    entry.count++;
    buckets.set(key, entry);
    if (entry.count > max) {
      res.setHeader('Retry-After', String(Math.ceil((entry.resetAt - now) / 1000)));
      return res.status(429).json({ error: 'Слишком много попыток. Подождите немного.' });
    }
    next();
  };
}

const registerLimit = createRateLimiter({ windowMs: 60 * 60 * 1000, max: 60, prefix: 'register' });
const loginLimit = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 60, prefix: 'login' });
const ownerLimit = createRateLimiter({ windowMs: 60 * 60 * 1000, max: 12, prefix: 'owner' });

function auth(req, res, next) {
  const match = /^Bearer\s+(.+)$/i.exec(req.headers.authorization || '');
  const session = match && db.tokens[match[1]];
  const user = session && db.users[session.nick];
  if (!user || (session.version || 0) !== (user.sessionVersion || 0)) {
    return res.status(401).json({ error: 'Сессия завершена. Войдите снова.', code: 'SESSION_REVOKED' });
  }
  if (user.blockedAt) {
    return res.status(403).json({ error: user.blockedReason ? `Аккаунт заблокирован: ${user.blockedReason}` : 'Аккаунт заблокирован', code: 'ACCOUNT_BLOCKED' });
  }
  const route = req.originalUrl.split('?')[0];
  if (user.mustChangePassword && route !== '/api/me' && route !== '/api/account/password') {
    return res.status(403).json({ error: 'Сначала установите новый пароль', code: 'PASSWORD_CHANGE_REQUIRED' });
  }
  req.sessionToken = match[1];
  req.userKey = session.nick;
  req.user = user;
  next();
}

function ownerOnly(req, res, next) {
  if (!isOwnerKey(req.userKey)) return res.status(403).json({ error: 'Доступно только владельцу Smile' });
  next();
}

function validatePassword(pass) {
  return pass.length >= 4 && pass.length <= 128;
}

app.get('/api/owner/status', (_req, res) => {
  res.json({
    nick: OWNER_NICK,
    setupRequired: !db.meta.ownerKey,
    setupAvailable: !db.meta.ownerKey && OWNER_SETUP_KEY.length >= 24,
    accountExists: Boolean(db.users[OWNER_KEY])
  });
});

app.post('/api/owner/bootstrap', ownerLimit, (req, res) => {
  if (db.meta.ownerKey) return res.status(409).json({ error: 'Владелец уже настроен. Повторная выдача прав отключена.' });
  if (!secretEquals(req.body?.setupKey, OWNER_SETUP_KEY)) {
    return res.status(403).json({ error: 'Неверный или незаданный серверный ключ настройки' });
  }
  if (keyOf(req.body?.nick) !== OWNER_KEY || req.body?.nick !== OWNER_NICK) {
    return res.status(400).json({ error: `Ник владельца должен быть точно ${OWNER_NICK} (латиница)` });
  }
  const pass = String(req.body?.pass || '');
  if (!validatePassword(pass)) return res.status(400).json({ error: 'Пароль должен быть от 4 до 128 символов' });
  let user = db.users[OWNER_KEY];
  const migratedAccount = Boolean(user);
  if (user) {
    if (!verifyPassword(pass, user.passHash)) return res.status(401).json({ error: 'Для существующего аккаунта введите его текущий пароль' });
  } else {
    user = {
      nick: OWNER_NICK, passHash: hashPassword(pass), displayName: OWNER_NICK,
      pronouns: '', status: 'Владелец Smile 🛡️', about: '', avatar: '', banner: '', accent: '#ef4444',
      frame: 'royal', effect: 'none', badge: '🛡️', badges: ['🛡️'], createdAt: Date.now(),
      profileUpdatedAt: Date.now(), sessionVersion: 0, mustChangePassword: false,
      blockedAt: 0, blockedReason: '', lastSeenAt: 0
    };
    db.users[OWNER_KEY] = user;
  }
  user.nick = OWNER_NICK;
  db.meta.ownerKey = OWNER_KEY;
  audit(OWNER_KEY, 'owner.bootstrap', OWNER_KEY, { migrated: migratedAccount });
  scheduleSave();
  res.status(201).json(issueSession(user));
});

app.post('/api/register', registerLimit, (req, res) => {
  const nick = clampText(req.body?.nick, 40);
  const pass = String(req.body?.pass || '');
  if (!NICK_RE.test(nick)) return res.status(400).json({ error: 'Ник: 3–20 символов — буквы, цифры или _' });
  const key = keyOf(nick);
  if (RESERVED.has(key)) {
    return res.status(400).json({ error: key === OWNER_KEY ? 'Ник владельца создаётся через первоначальную настройку' : 'Этот ник зарезервирован' });
  }
  if (db.users[key]) return res.status(400).json({ error: 'Такой ник уже занят' });
  if (!validatePassword(pass)) return res.status(400).json({ error: 'Пароль должен быть от 4 до 128 символов' });
  const now = Date.now();
  const user = {
    nick, passHash: hashPassword(pass), displayName: nick, pronouns: '',
    status: 'Привет! Я в Smile 😊', about: '', avatar: '', banner: '', accent: '#8b5cf6',
    frame: 'none', effect: 'none', badge: '', badges: [], createdAt: now, profileUpdatedAt: now,
    sessionVersion: 0, mustChangePassword: false, blockedAt: 0, blockedReason: '', lastSeenAt: 0
  };
  db.users[key] = user;
  const session = issueSession(user);
  scheduleSave();
  res.status(201).json(session);
});

app.post('/api/login', loginLimit, (req, res) => {
  const key = keyOf(req.body?.nick);
  const user = db.users[key];
  if (!user || !verifyPassword(String(req.body?.pass || ''), user.passHash)) {
    return res.status(401).json({ error: 'Неверный ник или пароль' });
  }
  if (user.blockedAt) {
    return res.status(403).json({ error: user.blockedReason ? `Аккаунт заблокирован: ${user.blockedReason}` : 'Аккаунт заблокирован', code: 'ACCOUNT_BLOCKED' });
  }
  res.json(issueSession(user));
});

app.get('/api/me', auth, (req, res) => res.json({ user: selfUser(req.user) }));

app.post('/api/account/password', auth, (req, res) => {
  const current = String(req.body?.currentPassword || '');
  const nextPassword = String(req.body?.newPassword || '');
  if (!verifyPassword(current, req.user.passHash)) return res.status(401).json({ error: 'Текущий пароль неверный' });
  if (!validatePassword(nextPassword)) return res.status(400).json({ error: 'Новый пароль должен быть от 4 до 128 символов' });
  if (verifyPassword(nextPassword, req.user.passHash)) return res.status(400).json({ error: 'Новый пароль должен отличаться от текущего' });
  req.user.passHash = hashPassword(nextPassword);
  req.user.mustChangePassword = false;
  revokeSessions(req.userKey);
  disconnectUser(req.userKey, 'password_changed');
  if (isOwnerKey(req.userKey)) audit(req.userKey, 'owner.password_changed', req.userKey);
  const session = issueSession(req.user);
  scheduleSave();
  res.json(session);
});

app.get('/api/announcement', (_req, res) => {
  const item = db.meta.announcement;
  res.json({ announcement: item.enabled && item.text ? { text: item.text, updatedAt: item.updatedAt, by: item.by } : null });
});

app.get('/api/user/:nick', auth, (req, res) => {
  const key = keyOf(req.params.nick);
  const user = db.users[key];
  if (!user) return res.status(404).json({ error: 'Пользователь не найден' });
  res.json({ user: publicUser(user), isFriend: Boolean(findDm(req.userKey, key)), online: isOnline(key) });
});

app.post('/api/add-friend', auth, (req, res) => {
  const friendKey = keyOf(req.body?.nick);
  const friend = db.users[friendKey];
  if (!friend || friend.blockedAt) return res.status(404).json({ error: 'Такого пользователя нет или он недоступен' });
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
  if (keys.some((key) => !db.users[key] || db.users[key].blockedAt)) {
    const missing = req.body.members.find((nick) => !db.users[keyOf(nick)] || db.users[keyOf(nick)].blockedAt);
    return res.status(404).json({ error: `Пользователь ${missing} не найден или недоступен` });
  }
  const chat = {
    id: id(), type: 'group', name, icon, members: [req.userKey, ...keys], createdAt: Date.now(), messages: []
  };
  db.chats[chat.id] = chat;
  const system = {
    id: id(), from: req.userKey, type: 'system', text: `${req.user.nick} создал(а) группу «${name}»`,
    file: '', fileName: '', dur: 0, wave: [], ts: Date.now(), readBy: chat.members.slice()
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

app.post('/api/upload', auth, upload.single('file'), asyncRoute(async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Файл не получен' });
  const decodedName = Buffer.from(req.file.originalname, 'latin1').toString('utf8');
  const originalName = decodedName.includes('\uFFFD') ? req.file.originalname : decodedName;
  if (drive.enabled) {
    try {
      await drive.saveUpload(req.file.filename, req.file.mimetype);
    } catch (error) {
      fs.rmSync(req.file.path, { force: true });
      return res.status(503).json({ error: 'Не удалось надёжно сохранить файл в Google Drive. Попробуйте ещё раз.' });
    }
  }
  res.status(201).json({
    url: `/uploads/${req.file.filename}`,
    name: originalName.slice(0, 255),
    size: req.file.size,
    mime: req.file.mimetype
  });
}));

app.post('/api/profile', auth, (req, res) => {
  const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
  // Валидируем весь запрос на отдельном кандидате: ошибка в позднем поле не должна
  // оставлять в профиле частично применённые ранние поля.
  const candidate = { ...req.user };
  const textFields = [
    ['status', 80, false, 'Статус — максимум 80 символов'],
    ['displayName', 32, true, 'Имя — максимум 32 символов'],
    ['pronouns', 24, true, 'Форма обращения — максимум 24 символа'],
    ['about', 600, false, '«О себе» — максимум 600 символов']
  ];
  for (const [field, max, singleLine, error] of textFields) {
    if (body[field] === undefined) continue;
    if (String(body[field]).length > max) return res.status(400).json({ error });
    candidate[field] = singleLine ? cleanLine(body[field], max) : cleanMultiline(body[field], max);
  }
  if (!candidate.displayName) candidate.displayName = candidate.nick;
  for (const field of ['avatar', 'banner']) {
    if (body[field] === undefined) continue;
    if (!safeUploadUrl(body[field])) return res.status(400).json({ error: 'Некорректная картинка' });
    candidate[field] = String(body[field] || '');
  }
  if (body.accent !== undefined) {
    if (!/^#[0-9a-f]{6}$/i.test(String(body.accent))) return res.status(400).json({ error: 'Цвет должен быть в формате #RRGGBB' });
    candidate.accent = String(body.accent).toLowerCase();
  }
  if (body.frame !== undefined) {
    if (!FRAMES.has(body.frame)) return res.status(400).json({ error: 'Неизвестная рамка' });
    candidate.frame = body.frame;
  }
  if (body.effect !== undefined) {
    if (!EFFECTS.has(body.effect)) return res.status(400).json({ error: 'Неизвестный эффект' });
    candidate.effect = body.effect;
  }
  if (body.badges !== undefined && (!Array.isArray(body.badges) || body.badges.length > 8 || body.badges.some((badge) => !badge || !BADGES.has(badge)))) {
    return res.status(400).json({ error: 'На полке может быть до 8 известных значков' });
  }
  if (body.badge !== undefined && !BADGES.has(body.badge)) {
    return res.status(400).json({ error: 'Неизвестный значок' });
  }
  if (body.badges !== undefined) {
    candidate.badges = normalizeBadges(body.badges);
    candidate.badge = candidate.badges[0] || '';
  } else if (body.badge !== undefined) {
    candidate.badge = body.badge;
    candidate.badges = normalizeBadges(body.badge ? [body.badge] : []);
  }
  candidate.profileUpdatedAt = Date.now();
  Object.assign(req.user, candidate);
  scheduleSave();
  const user = publicUser(req.user);
  for (const contact of contactsFor(req.userKey)) io.to(`user:${contact}`).emit('profile:update', user);
  io.to(`user:${req.userKey}`).emit('profile:update', user);
  res.json({ user });
});

// Владелец видит только метаданные аккаунтов. API для чтения личных переписок намеренно отсутствует.
app.get('/api/admin/overview', auth, ownerOnly, asyncRoute(async (_req, res) => {
  const chats = Object.values(db.chats);
  let uploadBytes = 0;
  let uploadCount = 0;
  for (const entry of fs.readdirSync(UPLOAD_DIR, { withFileTypes: true })) {
    if (!entry.isFile() || entry.name.endsWith('.download')) continue;
    try { uploadBytes += fs.statSync(path.join(UPLOAD_DIR, entry.name)).size; uploadCount++; } catch {}
  }
  let backups = [];
  let backupsError = '';
  if (drive.enabled) {
    try { backups = await drive.listBackups(); } catch { backupsError = 'Список копий временно недоступен'; }
  }
  res.json({
    users: Object.keys(db.users).length,
    blockedUsers: Object.values(db.users).filter((user) => user.blockedAt).length,
    onlineUsers: online.size,
    chats: chats.length,
    groups: chats.filter((chat) => chat.type === 'group').length,
    messages: chats.reduce((sum, chat) => sum + chat.messages.length, 0),
    uptimeSeconds: Math.floor(process.uptime()),
    node: process.version,
    databaseBytes: fs.existsSync(DB_FILE) ? fs.statSync(DB_FILE).size : 0,
    media: { files: uploadCount, bytes: uploadBytes },
    storage: drive.status(),
    announcement: db.meta.announcement,
    backups,
    backupsError
  });
}));

app.get('/api/admin/users', auth, ownerOnly, (req, res) => {
  const query = keyOf(req.query.q);
  const limit = Math.max(1, Math.min(100, Number(req.query.limit) || 50));
  const counts = new Map();
  for (const chat of Object.values(db.chats)) {
    for (const member of new Set(chat.members)) {
      const current = counts.get(member) || { chats: 0, messages: 0 };
      current.chats++;
      current.messages += chat.messages.filter((message) => message.from === member).length;
      counts.set(member, current);
    }
  }
  const users = Object.entries(db.users)
    .filter(([key, user]) => !query || key.includes(query) || keyOf(user.displayName).includes(query))
    .sort(([, a], [, b]) => b.createdAt - a.createdAt)
    .slice(0, limit)
    .map(([key, user]) => ({
      ...publicUser(user),
      online: isOnline(key),
      blockedAt: user.blockedAt || null,
      blockedReason: user.blockedReason || '',
      mustChangePassword: Boolean(user.mustChangePassword),
      activeSessions: Object.values(db.tokens).filter((session) => session.nick === key).length,
      lastSeenAt: user.lastSeenAt || null,
      chatCount: counts.get(key)?.chats || 0,
      messageCount: counts.get(key)?.messages || 0
    }));
  res.json({ users });
});

app.post('/api/admin/users/:nick/block', auth, ownerOnly, (req, res) => {
  const targetKey = keyOf(req.params.nick);
  const target = db.users[targetKey];
  if (!target) return res.status(404).json({ error: 'Пользователь не найден' });
  if (targetKey === OWNER_KEY) return res.status(400).json({ error: 'Аккаунт владельца нельзя заблокировать' });
  const blocked = req.body?.blocked !== false;
  const reason = blocked ? (cleanLine(req.body?.reason, 160) || 'Нарушение правил Smile') : '';
  if (blocked && String(req.body?.reason || '').length > 160) return res.status(400).json({ error: 'Причина — максимум 160 символов' });
  target.blockedAt = blocked ? Date.now() : 0;
  target.blockedReason = reason;
  let revoked = 0;
  if (blocked) {
    revoked = revokeSessions(targetKey);
    disconnectUser(targetKey, 'account_blocked');
  }
  audit(req.userKey, blocked ? 'user.block' : 'user.unblock', targetKey, blocked ? { reason, revoked } : {});
  scheduleSave();
  res.json({ ok: true, user: publicUser(target), blockedAt: target.blockedAt || null, revoked });
});

app.post('/api/admin/users/:nick/sessions/revoke', auth, ownerOnly, (req, res) => {
  const targetKey = keyOf(req.params.nick);
  const target = db.users[targetKey];
  if (!target) return res.status(404).json({ error: 'Пользователь не найден' });
  const revoked = revokeSessions(targetKey);
  disconnectUser(targetKey, 'sessions_revoked');
  audit(req.userKey, 'user.sessions_revoke', targetKey, { revoked });
  scheduleSave();
  res.json({ ok: true, revoked });
});

app.post('/api/admin/users/:nick/password-reset', auth, ownerOnly, (req, res) => {
  const targetKey = keyOf(req.params.nick);
  const target = db.users[targetKey];
  if (!target) return res.status(404).json({ error: 'Пользователь не найден' });
  if (targetKey === OWNER_KEY) return res.status(400).json({ error: 'Пароль владельца меняется в настройках его аккаунта' });
  const temporaryPassword = `Smile-${crypto.randomBytes(12).toString('base64url')}`;
  target.passHash = hashPassword(temporaryPassword);
  target.mustChangePassword = true;
  const revoked = revokeSessions(targetKey);
  disconnectUser(targetKey, 'password_reset');
  audit(req.userKey, 'user.password_reset', targetKey, { revoked });
  scheduleSave();
  // Временный пароль возвращается один раз и нигде не записывается в открытом виде.
  res.json({ ok: true, temporaryPassword, revoked, mustChangePassword: true });
});

app.post('/api/admin/announcement', auth, ownerOnly, (req, res) => {
  if (String(req.body?.text || '').length > 280) return res.status(400).json({ error: 'Объявление — максимум 280 символов' });
  const text = cleanMultiline(req.body?.text, 280);
  const enabled = Boolean(req.body?.enabled);
  if (enabled && !text) return res.status(400).json({ error: 'Введите текст объявления' });
  db.meta.announcement = { text, enabled, updatedAt: Date.now(), by: req.user.nick };
  audit(req.userKey, enabled ? 'announcement.publish' : 'announcement.hide', '', { length: text.length });
  scheduleSave();
  const announcement = enabled ? { text, updatedAt: db.meta.announcement.updatedAt, by: req.user.nick } : null;
  io.emit('announcement', { announcement });
  res.json({ ok: true, announcement: db.meta.announcement });
});

app.post('/api/admin/backup', auth, ownerOnly, asyncRoute(async (req, res) => {
  if (!drive.enabled) return res.status(409).json({ error: 'Сначала настройте Google Drive на сервере' });
  persistNow();
  await drive.backfillLocalUploads();
  if (drive.mediaSync.failed) return res.status(503).json({ error: 'Некоторые медиа ещё не скопированы. Повторите через минуту.', storage: drive.status() });
  const snapshot = await drive.createManualSnapshot();
  audit(req.userKey, 'storage.manual_backup', '', { snapshot: snapshot.name });
  scheduleSave();
  res.json({ ok: true, snapshot, storage: drive.status() });
}));

app.get('/api/admin/audit', auth, ownerOnly, (req, res) => {
  const limit = Math.max(1, Math.min(300, Number(req.query.limit) || 100));
  res.json({ audit: db.meta.audit.slice(-limit).reverse() });
});

app.get('/api/health', (_req, res) => {
  const storage = drive.status();
  const healthy = !drive.enabled || (storage.ready && !storage.lastError && !storage.mediaSync.failed);
  res.status(healthy ? 200 : 503).json({
    status: healthy ? 'ok' : 'degraded',
    persistence: drive.enabled ? (healthy ? 'google-drive' : 'degraded') : 'local',
    required: drive.required,
    pending: storage.pending
  });
});

// Контракт используется старыми APK для поиска сервера — поля не менять.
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
  const user = session && db.users[session.nick];
  if (!session || !user || (session.version || 0) !== (user.sessionVersion || 0)) return next(new Error('unauthorized'));
  if (user.blockedAt) return next(new Error('account_blocked'));
  if (user.mustChangePassword) return next(new Error('password_change_required'));
  socket.data.key = session.nick;
  socket.data.sessionToken = String(value);
  next();
});

function canChat(socket, chatId) {
  const user = db.users[socket.data.key];
  const chat = db.chats[chatId];
  return user && !user.blockedAt && chat && chat.members.includes(socket.data.key) ? chat : null;
}

function routeCall(socket, event, data, ack) {
  if (db.users[socket.data.key]?.blockedAt) {
    if (typeof ack === 'function') ack({ ok: false, error: 'Аккаунт заблокирован' });
    return;
  }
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
  socket.use((_packet, next) => {
    const user = db.users[key];
    const session = db.tokens[socket.data.sessionToken];
    const hasValidSession = Boolean(session && session.nick === key && session.version === (user?.sessionVersion || 0));
    if (!user || user.blockedAt || !hasValidSession) return next(new Error(user?.blockedAt ? 'account_blocked' : 'unauthorized'));
    next();
  });
  socket.join(`user:${key}`);
  for (const chat of Object.values(db.chats)) {
    if (chat.members.includes(key)) socket.join(`chat:${chat.id}`);
  }

  if (!online.has(key)) online.set(key, new Set());
  const first = online.get(key).size === 0;
  online.get(key).add(socket.id);
  const now = Date.now();
  if (!db.users[key].lastSeenAt || now - db.users[key].lastSeenAt > 5 * 60 * 1000) {
    db.users[key].lastSeenAt = now;
    scheduleSave();
  }
  const contacts = contactsFor(key);
  for (const contact of contacts) {
    io.to(`user:${contact}`).emit('presence', { nick: db.users[key].nick, online: true });
    if (db.users[contact]) socket.emit('presence', { nick: db.users[contact].nick, online: isOnline(contact) });
  }
  if (!contacts.size && first) socket.emit('presence', { nick: db.users[key].nick, online: true });

  socket.on('msg:send', (rawData, ack) => {
    const data = rawData && typeof rawData === 'object' && !Array.isArray(rawData) ? rawData : {};
    const reply = typeof ack === 'function' ? ack : () => {};
    const chat = canChat(socket, String(data?.chatId || ''));
    if (!chat) return reply({ ok: false, error: 'Чат не найден' });
    if (data.type === 'system') return reply({ ok: false, error: 'Системные сообщения создаёт только сервер' });
    const type = MESSAGE_TYPES.has(data.type) ? data.type : 'text';
    const text = clampText(data.text, 10000);
    const file = String(data.file || '');
    if (type !== 'text' && type !== 'system' && !safeUploadUrl(file)) return reply({ ok: false, error: 'Прикрепите файл' });
    if (type === 'text' && !text) return reply({ ok: false, error: 'Пустое сообщение' });
    const wave = Array.isArray(data.wave) ? data.wave.slice(0, 64).map((n) => Math.max(0, Math.min(1, Number(n) || 0))) : [];
    const message = {
      id: id(), from: key, type, text, file,
      fileName: clampText(data.fileName, 255), dur: Math.max(0, Math.min(86400, Number(data.dur) || 0)), wave,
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
      if (message.ts <= ts && message.from !== key && !(message.readBy || []).includes(key)) {
        if (!Array.isArray(message.readBy)) message.readBy = [];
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
    if (!db.users[other] || db.users[other].blockedAt || other === key || !findDm(key, other)) return reply({ ok: false, error: 'Пользователь недоступен' });
    if (!isOnline(other)) return reply({ ok: false, error: 'Сейчас собеседник не в сети' });
    const callId = /^[A-Za-z0-9-]{8,64}$/.test(String(data?.callId || '')) ? String(data.callId) : id();
    calls.set(callId, { a: key, b: other, video: Boolean(data?.video), createdAt: Date.now() });
    io.to(`user:${other}`).emit('call:invite', { from: db.users[key].nick, video: Boolean(data?.video), callId });
    reply({ ok: true, callId });
  });

  for (const event of ['call:accept', 'call:reject', 'call:end', 'call:offer', 'call:answer', 'call:ice', 'call:media']) {
    socket.on(event, (data, ack) => routeCall(socket, event, data || {}, ack));
  }

  socket.on('disconnect', () => {
    const sockets = online.get(key);
    sockets?.delete(socket.id);
    if (db.users[key]) db.users[key].lastSeenAt = Date.now();
    if (sockets && sockets.size === 0) {
      online.delete(key);
      scheduleSave();
      for (const contact of contactsFor(key)) {
        io.to(`user:${contact}`).emit('presence', { nick: db.users[key].nick, online: false });
      }
    }
    for (const [callId, call] of calls) {
      if (call.a !== key && call.b !== key) continue;
      if (isOnline(key)) continue;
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

let startPromise = null;
function start(port = PORT) {
  if (startPromise) return startPromise;
  startPromise = (async () => {
    const restored = await drive.restore(db);
    db = migrateDatabase(restored.db);
    persistNow({ remote: false });
    if (drive.enabled) await drive.flush(true);
    await new Promise((resolve, reject) => {
      server.once('error', reject);
      server.listen(port, '0.0.0.0', () => {
        server.off('error', reject);
        resolve();
      });
    });
    if (drive.enabled) drive.backfillLocalUploads().catch((error) => console.warn('Smile media backfill:', error.message));
    return server;
  })().catch((error) => {
    startPromise = null;
    throw error;
  });
  return startPromise;
}

let shuttingDown = false;
function shutdown() {
  if (shuttingDown) return;
  shuttingDown = true;
  clearInterval(callSweeper);
  try { persistNow({ remote: false }); } catch (error) { console.error('Локальное сохранение при выходе:', error); }
  drive.close();
  let finished = false;
  const forceExit = setTimeout(() => {
    console.error('Таймаут graceful shutdown');
    process.exit(1);
  }, 30000);
  forceExit.unref();
  const finish = async () => {
    if (finished) return;
    finished = true;
    let code = 0;
    try {
      persistNow({ remote: false });
      if (drive.enabled) await drive.flush(true);
    } catch (error) {
      code = 1;
      console.error('Финальный backup не завершён:', error.message);
    } finally {
      clearTimeout(forceExit);
      process.exit(code);
    }
  };
  io.close(finish);
}

if (require.main === module) {
  start().then(() => {
    console.log(`😊 Smile запущен: http://0.0.0.0:${server.address().port} · хранилище: ${drive.enabled ? 'Google Drive' : 'локальное'}`);
  }).catch((error) => {
    console.error('Smile не запущен:', error.message);
    process.exit(1);
  });
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

module.exports = { app, server, io, start, persistNow, migrateDatabase };
