'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const { DriveStore, validDatabase } = require('../driveStore');

const json = (value, status = 200, headers = {}) => new Response(JSON.stringify(value), {
  status, headers: { 'Content-Type': 'application/json', ...headers }
});

class FakeGoogleDrive {
  constructor() {
    this.files = new Map();
    this.sessions = new Map();
    this.sequence = 0;
    this.failNextUpload = false;
    this.beforeUpload = null;
    this.fetch = this.fetch.bind(this);
  }

  makeFile(metadata, buffer = Buffer.alloc(0)) {
    const now = new Date(Date.now() + this.sequence++).toISOString();
    const file = {
      id: `file-${this.sequence}`,
      name: metadata.name,
      parents: metadata.parents || [],
      mimeType: metadata.mimeType || 'application/octet-stream',
      appProperties: metadata.appProperties || {},
      buffer: Buffer.from(buffer),
      createdTime: now,
      modifiedTime: now
    };
    this.files.set(file.id, file);
    return file;
  }

  metadata(file) {
    return {
      id: file.id, name: file.name, size: String(file.buffer.length),
      createdTime: file.createdTime, modifiedTime: file.modifiedTime,
      md5Checksum: crypto.createHash('md5').update(file.buffer).digest('hex')
    };
  }

  async fetch(rawUrl, options = {}) {
    const url = new URL(rawUrl);
    const method = options.method || 'GET';
    if (rawUrl === 'https://oauth2.googleapis.com/token') {
      return json({ access_token: 'fake-access-token', expires_in: 3600 });
    }
    if (url.hostname === 'fake.local' && method === 'PUT') {
      if (this.beforeUpload) {
        const hook = this.beforeUpload;
        this.beforeUpload = null;
        await hook();
      }
      if (this.failNextUpload) {
        this.failNextUpload = false;
        options.body?.destroy?.();
        return json({ error: 'temporary' }, 500);
      }
      const session = this.sessions.get(url.pathname.split('/').pop());
      if (!session) return json({ error: 'session missing' }, 404);
      const chunks = [];
      for await (const chunk of options.body) chunks.push(Buffer.from(chunk));
      const buffer = Buffer.concat(chunks);
      let file = session.fileId ? this.files.get(session.fileId) : null;
      if (!file) file = this.makeFile(session.metadata, buffer);
      else {
        file.buffer = buffer;
        file.modifiedTime = new Date(Date.now() + this.sequence++).toISOString();
      }
      this.sessions.delete(session.id);
      return json(this.metadata(file));
    }
    if (url.origin === 'https://www.googleapis.com' && url.pathname.startsWith('/upload/drive/v3/files') && method === 'POST') {
      const match = /^\/upload\/drive\/v3\/files\/([^/]+)$/.exec(url.pathname);
      const id = `session-${++this.sequence}`;
      this.sessions.set(id, {
        id, fileId: match ? match[1] : '',
        metadata: options.body ? JSON.parse(options.body) : {}
      });
      return json({}, 200, { Location: `https://fake.local/upload/${id}` });
    }
    if (url.origin !== 'https://www.googleapis.com') throw new Error(`Unexpected URL ${rawUrl}`);

    const copyMatch = /^\/drive\/v3\/files\/([^/]+)\/copy$/.exec(url.pathname);
    if (copyMatch && method === 'POST') {
      const source = this.files.get(copyMatch[1]);
      if (!source) return json({ error: 'not found' }, 404);
      const body = JSON.parse(options.body);
      return json(this.metadata(this.makeFile({ ...body, mimeType: source.mimeType }, source.buffer)));
    }
    const fileMatch = /^\/drive\/v3\/files\/([^/]+)$/.exec(url.pathname);
    if (fileMatch && url.searchParams.get('alt') === 'media') {
      const file = this.files.get(fileMatch[1]);
      if (!file) return json({ error: 'not found' }, 404);
      return new Response(file.buffer, { status: 200, headers: { 'Content-Length': String(file.buffer.length) } });
    }
    if (fileMatch && method === 'DELETE') {
      this.files.delete(fileMatch[1]);
      return new Response(null, { status: 204 });
    }
    if (url.pathname === '/drive/v3/files' && method === 'POST') {
      const file = this.makeFile(JSON.parse(options.body));
      return json({ id: file.id });
    }
    if (url.pathname === '/drive/v3/files' && method === 'GET') {
      const query = url.searchParams.get('q') || '';
      const exact = /name='([^']+)'/.exec(query)?.[1];
      const contains = /name contains '([^']+)'/.exec(query)?.[1];
      const parent = /'([^']+)' in parents/.exec(query)?.[1];
      const folder = query.includes("mimeType='application/vnd.google-apps.folder'");
      let files = [...this.files.values()].filter((file) => {
        if (exact && file.name !== exact) return false;
        if (contains && !file.name.includes(contains)) return false;
        if (parent && !file.parents.includes(parent)) return false;
        if (folder && file.mimeType !== 'application/vnd.google-apps.folder') return false;
        return true;
      }).sort((a, b) => b.createdTime.localeCompare(a.createdTime));
      files = files.slice(0, Number(url.searchParams.get('pageSize') || 100));
      return json({ files: files.map((file) => this.metadata(file)) });
    }
    throw new Error(`Unhandled fake Drive request: ${method} ${rawUrl}`);
  }
}

const credentials = {
  GOOGLE_CLIENT_ID: 'client-id',
  GOOGLE_CLIENT_SECRET: 'client-secret',
  GOOGLE_REFRESH_TOKEN: 'refresh-token',
  SMILE_BACKUP_NAMESPACE: 'smile-test'
};

function sampleDb(stamp = 100) {
  return {
    version: 2,
    meta: { updatedAt: stamp, ownerKey: '', audit: [], announcement: {} },
    users: { alice: { nick: 'Alice', passHash: 'salt:hash', createdAt: 1 } },
    tokens: { persistentToken: { nick: 'alice', createdAt: 1 } },
    chats: { c1: { id: 'c1', type: 'dm', members: ['alice', 'alice'], messages: [{ id: 'm1', from: 'alice', type: 'text', text: 'Не потеряйся', ts: 2 }] } }
  };
}

test('Google Drive: полный цикл backup → потеря диска → restore БД и медиа + backfill + retry', async (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'smile-drive-test-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const fake = new FakeGoogleDrive();
  const firstDir = path.join(root, 'first');
  const dbFile = path.join(firstDir, 'data', 'db.json');
  const uploadDir = path.join(firstDir, 'uploads');
  fs.mkdirSync(path.dirname(dbFile), { recursive: true });
  fs.mkdirSync(uploadDir, { recursive: true });
  const original = sampleDb();
  fs.writeFileSync(dbFile, JSON.stringify(original));
  const voiceBytes = Buffer.from('OGG-SMILE-VOICE-🎙️');
  fs.writeFileSync(path.join(uploadDir, 'voice-1.ogg'), voiceBytes);

  const first = new DriveStore({ env: credentials, dbFile, uploadDir, fetchImpl: fake.fetch });
  const initial = await first.restore(original);
  assert.equal(initial.restored, false);
  assert.equal(first.status().ready, true);
  await first.saveUpload('voice-1.ogg', 'audio/ogg');

  const updated = sampleDb(200);
  updated.users.bob = { nick: 'Bob', passHash: 'salt2:hash2', createdAt: 3 };
  fs.writeFileSync(dbFile, JSON.stringify(updated));
  await first.flush(true);
  const snapshot = await first.createManualSnapshot();
  assert.match(snapshot.name, /manual/);
  assert.ok((await first.listBackups()).some((item) => item.name === snapshot.name));
  first.close();

  // Render потерял весь ephemeral disk: новый инстанс начинает с абсолютно пустых папок.
  const secondDir = path.join(root, 'second');
  const restoredDbFile = path.join(secondDir, 'data', 'db.json');
  const restoredUploads = path.join(secondDir, 'uploads');
  fs.mkdirSync(path.dirname(restoredDbFile), { recursive: true });
  fs.mkdirSync(restoredUploads, { recursive: true });
  const empty = sampleDb(0);
  empty.users = {}; empty.tokens = {}; empty.chats = {};
  const second = new DriveStore({ env: credentials, dbFile: restoredDbFile, uploadDir: restoredUploads, fetchImpl: fake.fetch });
  t.after(() => second.close());
  const restored = await second.restore(empty);
  assert.equal(restored.restored, true);
  assert.equal(restored.db.users.bob.nick, 'Bob');
  assert.equal(restored.db.chats.c1.messages[0].text, 'Не потеряйся');
  assert.equal(restored.db.tokens.persistentToken.nick, 'alice');
  assert.equal(fs.existsSync(path.join(restoredUploads, 'voice-1.ogg')), false);
  assert.equal(await second.ensureUploadLocal('voice-1.ogg'), true);
  assert.deepEqual(fs.readFileSync(path.join(restoredUploads, 'voice-1.ogg')), voiceBytes);
  assert.equal(await second.ensureUploadLocal('../secret'), false);
  assert.equal(await second.ensureUploadLocal('missing.jpg'), false);

  fs.writeFileSync(path.join(restoredUploads, 'legacy.jpg'), Buffer.from('OLD-LOCAL-MEDIA'));
  fake.failNextUpload = true; // первая попытка PUT вернёт 500, вторая обязана успешно повторить файл
  const media = await second.backfillLocalUploads();
  assert.equal(media.failed, 0);
  assert.equal(media.uploaded, 1);
  assert.equal(media.skipped, 1);
  const secondPass = await second.backfillLocalUploads();
  assert.equal(secondPass.uploaded, 0);
  assert.equal(secondPass.skipped, 2);
});

test('Google Drive: изменение базы во время upload не теряется, повреждённый remote не затирает локальное', async (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'smile-drive-race-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const fake = new FakeGoogleDrive();
  const dbFile = path.join(root, 'db.json');
  const uploadDir = path.join(root, 'uploads');
  fs.mkdirSync(uploadDir);
  const db = sampleDb(100);
  fs.writeFileSync(dbFile, JSON.stringify(db));
  const store = new DriveStore({ env: { ...credentials, SMILE_BACKUP_NAMESPACE: 'smile-race' }, dbFile, uploadDir, fetchImpl: fake.fetch });
  t.after(() => store.close());
  await store.restore(db);

  let notifyStarted;
  let release;
  const started = new Promise((resolve) => { notifyStarted = resolve; });
  const gate = new Promise((resolve) => { release = resolve; });
  fake.beforeUpload = async () => { notifyStarted(); await gate; };
  const revision2 = sampleDb(200); revision2.chats.c1.messages[0].text = 'revision 2';
  fs.writeFileSync(dbFile, JSON.stringify(revision2));
  const flushing = store.flush(true);
  await started;
  const revision3 = sampleDb(300); revision3.chats.c1.messages[0].text = 'revision 3 — последнее слово';
  fs.writeFileSync(dbFile, JSON.stringify(revision3));
  store.scheduleBackup(0);
  release();
  await flushing;
  const primary = [...fake.files.values()].find((file) => file.name === 'smile-race-db.json');
  assert.equal(JSON.parse(primary.buffer.toString('utf8')).chats.c1.messages[0].text, 'revision 3 — последнее слово');
  assert.equal(store.dirty, false);

  const localBefore = fs.readFileSync(dbFile, 'utf8');
  primary.buffer = Buffer.from(JSON.stringify({ users: { broken: null }, chats: {}, tokens: {} }));
  const anotherFile = path.join(root, 'another.json');
  fs.writeFileSync(anotherFile, localBefore);
  const guarded = new DriveStore({ env: { ...credentials, SMILE_BACKUP_NAMESPACE: 'smile-race' }, dbFile: anotherFile, uploadDir, fetchImpl: fake.fetch });
  await assert.rejects(guarded.restore(revision3), /повреждена/);
  assert.equal(fs.readFileSync(anotherFile, 'utf8'), localBefore);
  assert.equal(validDatabase(JSON.parse(primary.buffer.toString('utf8'))), false);
});

test('Google Drive: неполная конфигурация и обязательный режим не падают молча в local-only', () => {
  const partial = new DriveStore({ env: { GOOGLE_CLIENT_ID: 'only-id' }, dbFile: '/tmp/no', uploadDir: '/tmp/no' });
  assert.throws(() => partial.assertConfiguration(), /не все/);
  const required = new DriveStore({ env: { SMILE_REQUIRE_DRIVE: 'true' }, dbFile: '/tmp/no', uploadDir: '/tmp/no' });
  assert.throws(() => required.assertConfiguration(), /SMILE_REQUIRE_DRIVE/);
});
