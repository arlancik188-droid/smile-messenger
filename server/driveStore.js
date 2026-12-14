'use strict';

/**
 * Приватное хранилище Smile в Google Drive без сторонних зависимостей.
 * OAuth refresh token живёт только в переменных окружения сервера.
 * База периодически зеркалируется целиком, медиа загружаются по одному файлу
 * и при исчезновении локального диска скачиваются обратно по требованию.
 */
const fs = require('node:fs');
const path = require('node:path');
const { Readable } = require('node:stream');
const { pipeline } = require('node:stream/promises');

const API_ROOT = 'https://www.googleapis.com/drive/v3';
const UPLOAD_ROOT = 'https://www.googleapis.com/upload/drive/v3';
const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const FOLDER_MIME = 'application/vnd.google-apps.folder';
const MAX_DB_BYTES = 128 * 1024 * 1024;
const MAX_MEDIA_BYTES = 200 * 1024 * 1024;
const SAFE_FILE = /^(?!\.\.)[A-Za-z0-9][A-Za-z0-9._-]{0,79}$/;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const quoteQuery = (value) => String(value).replace(/\\/g, '\\\\').replace(/'/g, "\\'");

function validDatabase(value) {
  return Boolean(
    value &&
      typeof value === 'object' &&
      !Array.isArray(value) &&
      value.users && typeof value.users === 'object' && !Array.isArray(value.users) &&
      value.chats && typeof value.chats === 'object' && !Array.isArray(value.chats) &&
      value.tokens && typeof value.tokens === 'object' && !Array.isArray(value.tokens) &&
      Object.values(value.users).every((user) => user && typeof user === 'object' && typeof user.nick === 'string' && typeof user.passHash === 'string') &&
      Object.values(value.tokens).every((session) => session && typeof session === 'object' && typeof session.nick === 'string') &&
      Object.values(value.chats).every((chat) => chat && typeof chat === 'object' && Array.isArray(chat.members) && Array.isArray(chat.messages) && chat.messages.every((message) => message && typeof message === 'object'))
  );
}

class DriveStore {
  constructor({ env = process.env, dbFile, uploadDir, fetchImpl = globalThis.fetch } = {}) {
    this.clientId = String(env.GOOGLE_CLIENT_ID || '').trim();
    this.clientSecret = String(env.GOOGLE_CLIENT_SECRET || '').trim();
    this.refreshToken = String(env.GOOGLE_REFRESH_TOKEN || '').trim();
    this.namespace = String(env.SMILE_BACKUP_NAMESPACE || 'smile-main')
      .trim().toLowerCase().replace(/[^a-z0-9_-]/g, '-').slice(0, 48) || 'smile-main';
    this.configuredFolder = String(env.GOOGLE_DRIVE_FOLDER_ID || '').trim();
    this.required = String(env.SMILE_REQUIRE_DRIVE || '').toLowerCase() === 'true';
    this.configured = Boolean(this.clientId || this.clientSecret || this.refreshToken);
    this.enabled = Boolean(this.clientId && this.clientSecret && this.refreshToken);
    this.dbFile = dbFile;
    this.uploadDir = uploadDir;
    this.fetchImpl = fetchImpl;
    this.folderId = '';
    this.dbFileId = '';
    this.accessToken = '';
    this.tokenExpiresAt = 0;
    this.tokenPromise = null;
    this.ready = false;
    this.dirty = false;
    this.timer = null;
    this.syncPromise = null;
    this.lastBackupAt = 0;
    this.lastBackupDurationMs = 0;
    this.lastError = '';
    this.lastRotationDate = '';
    this.downloads = new Map();
    this.remoteUploads = new Map();
    this.closing = false;
    this.backfillPromise = null;
    this.mediaSync = { running: false, total: 0, uploaded: 0, skipped: 0, pending: 0, failed: 0, completedAt: null };
  }

  status() {
    return {
      enabled: this.enabled,
      required: this.required,
      configured: this.configured,
      ready: this.ready,
      namespace: this.namespace,
      pending: this.dirty,
      lastBackupAt: this.lastBackupAt || null,
      lastBackupDurationMs: this.lastBackupDurationMs,
      lastError: this.lastError || null,
      cachedRemoteUploads: this.remoteUploads.size,
      mediaSync: { ...this.mediaSync }
    };
  }

  assertConfiguration() {
    if (this.configured && !this.enabled) {
      throw new Error('Google Drive: заполнены не все GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET / GOOGLE_REFRESH_TOKEN');
    }
    if (this.required && !this.enabled) {
      throw new Error('SMILE_REQUIRE_DRIVE=true, но доступ Google Drive не настроен');
    }
    if (typeof this.fetchImpl !== 'function') throw new Error('Нужен Node.js 20+ с fetch');
  }

  async accessTokenValue(force = false) {
    if (!force && this.accessToken && Date.now() < this.tokenExpiresAt) return this.accessToken;
    if (!force && this.tokenPromise) return this.tokenPromise;
    this.tokenPromise = (async () => {
      const response = await this.fetchImpl(TOKEN_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          client_id: this.clientId,
          client_secret: this.clientSecret,
          refresh_token: this.refreshToken,
          grant_type: 'refresh_token'
        }),
        signal: AbortSignal.timeout(30000)
      });
      if (!response.ok) throw new Error(`Google OAuth ответил HTTP ${response.status}`);
      const data = await response.json();
      if (!data.access_token) throw new Error('Google OAuth не вернул access token');
      this.accessToken = data.access_token;
      this.tokenExpiresAt = Date.now() + Math.max(60, Number(data.expires_in) || 3600) * 1000 - 60000;
      return this.accessToken;
    })();
    try {
      return await this.tokenPromise;
    } finally {
      this.tokenPromise = null;
    }
  }

  async request(url, options = {}, allowAuthRetry = true) {
    const token = await this.accessTokenValue(Boolean(options.forceToken));
    const headers = { ...(options.headers || {}), Authorization: `Bearer ${token}` };
    const { forceToken: _forceToken, ...fetchOptions } = options;
    const response = await this.fetchImpl(url, { ...fetchOptions, headers });
    if (response.status === 401 && allowAuthRetry) {
      this.accessToken = '';
      this.tokenExpiresAt = 0;
      return this.request(url, { ...options, forceToken: true }, false);
    }
    return response;
  }

  async jsonRequest(url, options = {}) {
    const response = await this.request(url, {
      ...options,
      signal: options.signal || AbortSignal.timeout(35000)
    });
    if (!response.ok) throw new Error(`Google Drive HTTP ${response.status}`);
    return response.status === 204 ? {} : response.json();
  }

  async ensureFolder() {
    if (this.folderId) return this.folderId;
    if (this.configuredFolder) {
      this.folderId = this.configuredFolder;
      return this.folderId;
    }
    const name = `Smile Messenger — ${this.namespace}`;
    const query = new URLSearchParams({
      q: `name='${quoteQuery(name)}' and mimeType='${FOLDER_MIME}' and trashed=false`,
      fields: 'files(id,name)', pageSize: '1', spaces: 'drive'
    });
    const found = await this.jsonRequest(`${API_ROOT}/files?${query}`);
    if (found.files?.[0]?.id) this.folderId = found.files[0].id;
    else {
      const created = await this.jsonRequest(`${API_ROOT}/files?fields=id&supportsAllDrives=true`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, mimeType: FOLDER_MIME })
      });
      if (!created.id) throw new Error('Google Drive не создал приватную папку Smile');
      this.folderId = created.id;
    }
    return this.folderId;
  }

  async findFile(name) {
    await this.ensureFolder();
    const query = new URLSearchParams({
      q: `'${quoteQuery(this.folderId)}' in parents and name='${quoteQuery(name)}' and trashed=false`,
      fields: 'files(id,name,size,md5Checksum,modifiedTime,createdTime)',
      orderBy: 'createdTime desc', pageSize: '1', spaces: 'drive', supportsAllDrives: 'true', includeItemsFromAllDrives: 'true'
    });
    const result = await this.jsonRequest(`${API_ROOT}/files?${query}`);
    return result.files?.[0] || null;
  }

  databaseName() { return `${this.namespace}-db.json`; }

  async downloadToFile(fileId, destination, maxBytes) {
    const response = await this.request(`${API_ROOT}/files/${encodeURIComponent(fileId)}?alt=media&supportsAllDrives=true`, {
      signal: AbortSignal.timeout(10 * 60 * 1000)
    });
    if (!response.ok) throw new Error(`Google Drive download HTTP ${response.status}`);
    const declared = Number(response.headers.get('content-length') || 0);
    if (declared > maxBytes) throw new Error('Файл резервной копии слишком большой');
    const temp = `${destination}.${process.pid}.${Date.now()}.download`;
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    try {
      if (!response.body) throw new Error('Пустой ответ Google Drive');
      const source = Readable.fromWeb(response.body);
      let total = 0;
      source.on('data', (chunk) => {
        total += chunk.length;
        if (total > maxBytes) source.destroy(new Error('Превышен допустимый размер файла'));
      });
      await pipeline(source, fs.createWriteStream(temp, { mode: 0o600 }));
      fs.renameSync(temp, destination);
    } finally {
      if (fs.existsSync(temp)) fs.rmSync(temp, { force: true });
    }
  }

  async restore(localDb) {
    this.assertConfiguration();
    if (!this.enabled) return { db: localDb, restored: false };
    const remote = await this.findFile(this.databaseName());
    this.dbFileId = remote?.id || '';
    const localHasUsers = Object.keys(localDb.users || {}).length > 0;
    const localStamp = Number(localDb.meta?.updatedAt || 0);
    if (remote) {
      const temp = `${this.dbFile}.${process.pid}.restore`;
      await this.downloadToFile(remote.id, temp, MAX_DB_BYTES);
      let parsed;
      try {
        parsed = JSON.parse(fs.readFileSync(temp, 'utf8'));
      } finally {
        fs.rmSync(temp, { force: true });
      }
      if (!validDatabase(parsed)) throw new Error('Резервная копия Smile в Drive повреждена — локальная база не перезаписана');
      const remoteStamp = Number(parsed.meta?.updatedAt || 0);
      if (!localHasUsers || remoteStamp >= localStamp) {
        fs.writeFileSync(this.dbFile, JSON.stringify(parsed), { mode: 0o600 });
        this.ready = true;
        this.lastBackupAt = Date.parse(remote.modifiedTime || '') || Date.now();
        this.lastError = '';
        this.dirty = false;
        return { db: parsed, restored: true };
      }
    }
    // Локальная база новее (или Drive ещё пуст): сохраняем её до приёма запросов.
    this.ready = true;
    this.dirty = true;
    await this.flush();
    return { db: localDb, restored: false };
  }

  async resumableUpload({ filePath, mime, name, fileId = '', kind }) {
    const size = fs.statSync(filePath).size;
    const limit = kind === 'database' ? MAX_DB_BYTES : MAX_MEDIA_BYTES;
    if (size > limit) throw new Error(kind === 'database' ? 'JSON-база выросла свыше 128 МБ' : 'Файл больше 200 МБ');
    const metadata = fileId ? {} : {
      name,
      parents: [this.folderId],
      appProperties: { smileNamespace: this.namespace, smileKind: kind }
    };
    const query = 'uploadType=resumable&fields=id,size,modifiedTime,md5Checksum&supportsAllDrives=true';
    const endpoint = fileId ? `${UPLOAD_ROOT}/files/${encodeURIComponent(fileId)}` : `${UPLOAD_ROOT}/files`;
    let lastError;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const init = await this.request(`${endpoint}?${query}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json; charset=UTF-8',
            'X-Upload-Content-Type': mime || 'application/octet-stream',
            'X-Upload-Content-Length': String(size)
          },
          body: JSON.stringify(metadata),
          signal: AbortSignal.timeout(35000)
        });
        if (!init.ok) throw new Error(`Google upload init HTTP ${init.status}`);
        const session = init.headers.get('location');
        if (!session) throw new Error('Google Drive не выдал resumable upload URL');
        // Поток нельзя переиспользовать при внутреннем retry 401 — создаём новый на следующей попытке.
        const uploaded = await this.request(session, {
          method: 'PUT',
          headers: {
            'Content-Type': mime || 'application/octet-stream',
            'Content-Length': String(size)
          },
          body: fs.createReadStream(filePath),
          duplex: 'half',
          signal: AbortSignal.timeout(10 * 60 * 1000)
        }, false);
        if (uploaded.status === 401) {
          this.accessToken = '';
          this.tokenExpiresAt = 0;
        }
        if (!uploaded.ok) throw new Error(`Google upload HTTP ${uploaded.status}`);
        const result = await uploaded.json();
        if (result.size !== undefined && Number(result.size) !== size) throw new Error('Google Drive подтвердил неверный размер файла');
        return result;
      } catch (error) {
        lastError = error;
        if (attempt < 2) await sleep(500 * (2 ** attempt));
      }
    }
    throw lastError;
  }

  async saveUpload(filename, mime = 'application/octet-stream') {
    this.assertConfiguration();
    if (!this.enabled) return null;
    if (!SAFE_FILE.test(filename) || filename.includes('..')) throw new Error('Небезопасное имя файла');
    await this.ensureFolder();
    const filePath = path.join(this.uploadDir, filename);
    const existing = this.remoteUploads.get(filename) || await this.findFile(filename);
    const result = await this.resumableUpload({
      filePath, mime, name: filename, fileId: existing?.id || '', kind: 'upload'
    });
    if (result.id) this.remoteUploads.set(filename, result);
    return result;
  }

  async ensureUploadLocal(filename) {
    if (!this.enabled || !SAFE_FILE.test(filename) || filename.includes('..')) return false;
    const destination = path.join(this.uploadDir, filename);
    if (fs.existsSync(destination)) return true;
    if (this.downloads.has(filename)) return this.downloads.get(filename);
    const job = (async () => {
      const cached = this.remoteUploads.get(filename);
      const remote = cached || await this.findFile(filename);
      if (!remote) return false;
      if (Number(remote.size || 0) > MAX_MEDIA_BYTES) throw new Error('Удалённый файл больше 200 МБ');
      await this.downloadToFile(remote.id, destination, MAX_MEDIA_BYTES);
      this.remoteUploads.set(filename, remote);
      return true;
    })();
    this.downloads.set(filename, job);
    try {
      return await job;
    } finally {
      this.downloads.delete(filename);
    }
  }

  async backfillLocalUploads() {
    if (!this.enabled || !this.ready) return this.status().mediaSync;
    if (this.backfillPromise) return this.backfillPromise;
    this.backfillPromise = (async () => {
      const files = fs.existsSync(this.uploadDir)
        ? fs.readdirSync(this.uploadDir, { withFileTypes: true })
          .filter((entry) => entry.isFile() && SAFE_FILE.test(entry.name) && !entry.name.endsWith('.download'))
          .map((entry) => entry.name)
        : [];
      this.mediaSync = {
        running: true, total: files.length, uploaded: 0, skipped: 0,
        pending: files.length, failed: 0, completedAt: null
      };
      let cursor = 0;
      const worker = async () => {
        while (cursor < files.length) {
          const filename = files[cursor++];
          try {
            const fullPath = path.join(this.uploadDir, filename);
            const size = fs.statSync(fullPath).size;
            if (size > MAX_MEDIA_BYTES) throw new Error('Файл больше 200 МБ');
            const remote = this.remoteUploads.get(filename) || await this.findFile(filename);
            if (remote && Number(remote.size || -1) === size) {
              this.remoteUploads.set(filename, remote);
              this.mediaSync.skipped++;
            } else {
              await this.saveUpload(filename);
              this.mediaSync.uploaded++;
            }
          } catch (error) {
            this.mediaSync.failed++;
            this.lastError = `Медиа ${filename}: ${String(error.message || error).slice(0, 220)}`;
          } finally {
            this.mediaSync.pending--;
          }
        }
      };
      await Promise.all([worker(), worker()]);
      this.mediaSync.running = false;
      this.mediaSync.completedAt = Date.now();
      if (!this.mediaSync.failed && this.lastError.startsWith('Медиа ')) this.lastError = '';
      if (this.mediaSync.failed) {
        setTimeout(() => this.backfillLocalUploads().catch(() => {}), 60000).unref?.();
      }
      return { ...this.mediaSync };
    })();
    try {
      return await this.backfillPromise;
    } finally {
      this.backfillPromise = null;
    }
  }

  async listBackups() {
    if (!this.enabled || !this.ready) return [];
    await this.ensureFolder();
    const query = new URLSearchParams({
      q: `'${quoteQuery(this.folderId)}' in parents and name contains '${quoteQuery(this.namespace)}-backup-' and trashed=false`,
      fields: 'files(id,name,size,createdTime,modifiedTime)', orderBy: 'createdTime desc', pageSize: '30', spaces: 'drive'
    });
    const result = await this.jsonRequest(`${API_ROOT}/files?${query}`);
    return (result.files || []).map((file) => ({
      name: file.name,
      size: Number(file.size || 0),
      createdAt: file.createdTime,
      modifiedAt: file.modifiedTime
    }));
  }

  async createManualSnapshot() {
    if (!this.enabled || !this.ready) throw new Error('Google Drive не настроен');
    await this.flush(true);
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    const name = `${this.namespace}-backup-manual-${stamp}.json`;
    await this.jsonRequest(`${API_ROOT}/files/${encodeURIComponent(this.dbFileId)}/copy?fields=id,size,createdTime&supportsAllDrives=true`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, parents: [this.folderId] })
    });
    await this.pruneOldSnapshots().catch(() => {});
    return { name, createdAt: new Date().toISOString() };
  }

  scheduleBackup(delayMs = 2500) {
    if (!this.enabled || !this.ready || this.closing) return;
    this.dirty = true;
    if (this.timer || this.syncPromise) return;
    const sinceLast = Date.now() - this.lastBackupAt;
    const wait = Math.max(delayMs, sinceLast < 10000 ? 10000 - sinceLast : 0);
    this.timer = setTimeout(() => {
      this.timer = null;
      this.flush().catch(() => {});
    }, wait);
    this.timer.unref?.();
  }

  async flush(force = false) {
    if (!this.enabled || !this.ready) return false;
    clearTimeout(this.timer);
    this.timer = null;
    if (force) this.dirty = true;
    if (!this.dirty) return true;
    if (this.syncPromise) return this.syncPromise;
    this.syncPromise = (async () => {
      while (this.dirty) {
        // Сбрасываем флаг ДО await: изменение базы во время upload запустит ещё один цикл.
        this.dirty = false;
        const started = Date.now();
        // persistNow использует atomic rename; копия фиксирует inode одной ревизии на всё время сети.
        const snapshotPath = `${this.dbFile}.${process.pid}.${Date.now()}.upload`;
        try {
          fs.copyFileSync(this.dbFile, snapshotPath);
          fs.chmodSync(snapshotPath, 0o600);
          const existing = this.dbFileId ? { id: this.dbFileId } : await this.findFile(this.databaseName());
          const result = await this.resumableUpload({
            filePath: snapshotPath,
            mime: 'application/json',
            name: this.databaseName(),
            fileId: existing?.id || '',
            kind: 'database'
          });
          this.dbFileId = result.id || existing?.id || this.dbFileId;
          this.lastBackupAt = Date.now();
          this.lastBackupDurationMs = Date.now() - started;
          this.lastError = '';
          await this.rotateDailyCopy().catch((error) => {
            console.warn('Smile Drive: не удалось обновить дневной снапшот:', error.message);
          });
        } catch (error) {
          this.dirty = true;
          this.lastError = String(error.message || error).slice(0, 300);
          console.error('Smile Drive backup:', this.lastError);
          if (!this.timer) {
            this.timer = setTimeout(() => {
              this.timer = null;
              this.flush().catch(() => {});
            }, 30000);
            this.timer.unref?.();
          }
          throw error;
        } finally {
          fs.rmSync(snapshotPath, { force: true });
        }
      }
      return true;
    })();
    try {
      return await this.syncPromise;
    } finally {
      this.syncPromise = null;
    }
  }

  async rotateDailyCopy() {
    if (!this.dbFileId) return;
    const date = new Date().toISOString().slice(0, 10);
    if (this.lastRotationDate === date) return;
    const name = `${this.namespace}-backup-${date}.json`;
    if (await this.findFile(name)) {
      this.lastRotationDate = date;
      return;
    }
    await this.jsonRequest(`${API_ROOT}/files/${encodeURIComponent(this.dbFileId)}/copy?fields=id&supportsAllDrives=true`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, parents: [this.folderId] })
    });
    this.lastRotationDate = date;
    await this.pruneOldSnapshots().catch(() => {});
  }

  async pruneOldSnapshots() {
    const query = new URLSearchParams({
      q: `'${quoteQuery(this.folderId)}' in parents and name contains '${quoteQuery(this.namespace)}-backup-' and trashed=false`,
      fields: 'files(id,name,createdTime)', orderBy: 'createdTime desc', pageSize: '100', spaces: 'drive'
    });
    const result = await this.jsonRequest(`${API_ROOT}/files?${query}`);
    for (const file of (result.files || []).slice(30)) {
      await this.jsonRequest(`${API_ROOT}/files/${encodeURIComponent(file.id)}?supportsAllDrives=true`, { method: 'DELETE' });
    }
  }

  close() {
    this.closing = true;
    clearTimeout(this.timer);
    this.timer = null;
  }
}

module.exports = { DriveStore, validDatabase, SAFE_FILE };
