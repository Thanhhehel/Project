// store.js — Persistent JSON data store for ZaloTools KairoDev Server
'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DATA_DIR = path.join(__dirname, 'data');
const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
const UPDATES_UI_DIR = path.join(DATA_DIR, 'updates', 'ui');
const UPDATES_APP_DIR = path.join(DATA_DIR, 'updates', 'app');
const STORE_PATH = path.join(DATA_DIR, 'store.json');
const LICENSES_PATH = path.join(DATA_DIR, 'licenses.json');

function ensureDirs() {
  for (const dir of [DATA_DIR, UPLOADS_DIR, UPDATES_UI_DIR, UPDATES_APP_DIR]) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function defaultState() {
  return {
    activeAccountUid: null,
    accounts: [],
    savedCookie: { cookie: '', imei: '', userAgent: '' },
    proxies: [],
    proxyActiveId: null,
    proxyRotation: {
      enabled: false,
      autoRotateOnFail: true,
      rotateEveryMessages: 10,
    },
    legacyProxy: null,
    savedGroups: {},
    joinedGroups: [],
    settings: {
      theme: 'light',
      delayMs: 3000,
      randomizeIcon: true,
    },
    stats: {
      totalScanned: 0,
      groupCount: 0,
      totalSuccess: 0,
      totalFailed: 0,
    },
    autoGroupSend: {
      active: false,
      posts: [],
      intervalMs: 600000,
      delayMs: 3000,
      randomizeIcon: true,
      startedAt: null,
      lastRunAt: null,
      runCount: 0,
    },
    chat: {
      connected: false,
      contacts: [],
      messagesByThread: {},
      groupMembersByGroup: {},
      historyCache: null,
      errorLogs: [],
    },
  };
}

function defaultLicenses() {
  return {
    allowAnyKey: process.env.ALLOW_ANY_KEY !== '0',
    keys: {
      'LOCAL-DEV-KEY-2026': {
        expiresAt: '2099-12-31T23:59:59.000Z',
        maxDevices: 10,
        devices: [],
        note: 'Default self-hosted development key',
      },
    },
  };
}

class Store {
  constructor() {
    ensureDirs();
    this.state = this._loadJson(STORE_PATH, defaultState());
    this.licenses = this._loadJson(LICENSES_PATH, defaultLicenses());
    if (!fs.existsSync(LICENSES_PATH)) {
      this._saveJson(LICENSES_PATH, this.licenses);
    }
    this.sessions = new Map(); // token -> { key, deviceId, createdAt, expiresAt }
  }

  _loadJson(filePath, fallback) {
    try {
      const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      return { ...fallback, ...parsed };
    } catch {
      return fallback;
    }
  }

  _saveJson(filePath, data) {
    const tmp = filePath + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf8');
    fs.renameSync(tmp, filePath);
  }

  save() {
    this._saveJson(STORE_PATH, this.state);
  }

  saveLicenses() {
    this._saveJson(LICENSES_PATH, this.licenses);
  }

  authenticate(key, deviceId) {
    const normalizedKey = String(key || '').trim().toUpperCase();
    if (!normalizedKey) {
      return { ok: false, reason: 'invalid', message: 'Key không hợp lệ.' };
    }

    let record = this.licenses.keys[normalizedKey];
    if (!record) {
      if (!this.licenses.allowAnyKey) {
        return { ok: false, reason: 'invalid', message: 'Key không tồn tại.' };
      }
      record = {
        expiresAt: '2099-12-31T23:59:59.000Z',
        maxDevices: 10,
        devices: [],
      };
      this.licenses.keys[normalizedKey] = record;
    }

    if (record.revoked) {
      return { ok: false, reason: 'revoked', message: 'Key đã bị thu hồi.' };
    }
    if (record.expiresAt && new Date(record.expiresAt).getTime() < Date.now()) {
      return { ok: false, reason: 'expired', message: 'Key đã hết hạn.' };
    }

    const dev = String(deviceId || 'unknown');
    if (!Array.isArray(record.devices)) record.devices = [];
    if (!record.devices.includes(dev)) {
      if (record.maxDevices && record.devices.length >= record.maxDevices) {
        return {
          ok: false,
          reason: 'device-limit',
          message: 'Key đã đạt giới hạn thiết bị.',
        };
      }
      record.devices.push(dev);
      this.saveLicenses();
    }

    const token = crypto.randomBytes(32).toString('hex');
    const tokenTtlMs = 24 * 60 * 60 * 1000;
    this.sessions.set(token, {
      key: normalizedKey,
      deviceId: dev,
      createdAt: Date.now(),
      expiresAt: Date.now() + tokenTtlMs,
    });

    return {
      ok: true,
      token,
      tokenTtlMs,
      expiresAt: record.expiresAt || null,
      key: normalizedKey,
      message: 'Kích hoạt thành công.',
    };
  }

  verifyToken(token) {
    if (!token) return null;
    const sess = this.sessions.get(token);
    if (!sess) return null;
    if (sess.expiresAt < Date.now()) {
      this.sessions.delete(token);
      return null;
    }
    return sess;
  }

  revokeToken(token) {
    this.sessions.delete(token);
  }
}

module.exports = {
  Store,
  DATA_DIR,
  UPLOADS_DIR,
  UPDATES_UI_DIR,
  UPDATES_APP_DIR,
};
