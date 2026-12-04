// remote-client.js
'use strict';

const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { EventEmitter } = require('events');

const RPC_REQUEST_TIMEOUT_MS = 60000;

function request(baseUrl, method, endpoint, {
  json,
  stream,
  size,
  headers = {},
  timeout = RPC_REQUEST_TIMEOUT_MS,
} = {}) {
  return new Promise((resolve, reject) => {
    const url = new URL(endpoint, baseUrl);
    const transport = url.protocol === 'https:' ? https : http;
    const body = json !== undefined ? Buffer.from(JSON.stringify(json)) : null;

    const req = transport.request(
      url,
      {
        method,
        headers: {
          ...(body
            ? {
                'content-type': 'application/json',
                'content-length': body.length,
              }
            : {}),
          ...(stream
            ? {
                'content-type': 'application/octet-stream',
                'content-length': size,
              }
            : {}),
          ...headers,
        },
      },
      (res) => {
        const chunks = [];
        res.on('data', (chunk) => chunks.push(chunk));
        res.on('end', () => {
          const text = Buffer.concat(chunks).toString('utf8');
          let data = null;
          try {
            data = text ? JSON.parse(text) : null;
          } catch {
            data = { ok: false, error: text.slice(0, 300) };
          }
          resolve({ status: res.statusCode, data });
        });
        res.on('error', reject);
      }
    );

    req.setTimeout(timeout, () =>
      req.destroy(Object.assign(new Error('Máy chủ phản hồi quá lâu.'), { network: true }))
    );
    req.on('error', (err) => reject(Object.assign(err, { network: true })));

    if (body) {
      req.end(body);
    } else if (stream) {
      stream.pipe(req);
    } else {
      req.end();
    }
  });
}

function sha256File(filePath) {
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash('sha256');
    fs.createReadStream(filePath)
      .on('data', (chunk) => hash.update(chunk))
      .on('end', () => resolve(hash.digest('hex')))
      .on('error', reject);
  });
}

class RemoteClient extends EventEmitter {
  constructor({ serverUrl }) {
    super();
    this.serverUrl = String(serverUrl || '').replace(/\/+$/, '') + '/';
    this.token = '';
    this.key = '';
    this.deviceId = '';
    this.authing = null;
    this.uploadCache = new Map();
    this.lastEventId = 0;
    this.eventsReq = null;
    this.eventsWanted = false;
    this.retryMs = 1000;
    this.credentialsProvider = null;
    this.autoTried = false;
    this.authWaiters = [];
  }

  setCredentialsProvider(provider) {
    this.credentialsProvider = provider;
  }

  waitForAuth() {
    return new Promise((resolve) => this.authWaiters.push(resolve));
  }

  async ensureAuth() {
    if (this.token) {
      return;
    }
    if (this.authing) {
      await this.authing.catch(() => {});
      if (this.token) {
        return;
      }
    }
    if (!this.key && !this.autoTried && this.credentialsProvider) {
      this.autoTried = true;
      let creds = null;
      try {
        creds = this.credentialsProvider();
      } catch {}
      if (creds && creds.key) {
        this.authing = this.authenticate(creds.key, creds.deviceId).finally(() => {
          this.authing = null;
        });
        await this.authing.catch(() => {});
        if (this.token) {
          return;
        }
      }
    }
    if (this.key) {
      await this.reauth();
      return;
    }
    await this.waitForAuth();
  }

  async authenticate(key, deviceId) {
    const res = await request(this.serverUrl, 'POST', 'api/auth', {
      json: { key, deviceId },
      timeout: 20000,
    }).catch((err) => ({
      status: 0,
      data: {
        ok: false,
        reason: 'network',
        message: 'Không kết nối được máy chủ ZaloTool: ' + (err.message || err),
      },
    }));

    const data = res.data || {
      ok: false,
      reason: 'server',
      message: 'Máy chủ không phản hồi.',
    };

    if (data.ok && data.token) {
      this.token = data.token;
      this.key = key;
      this.deviceId = deviceId;
      this.startEvents();
      for (const resolveWaiter of this.authWaiters.splice(0)) {
        resolveWaiter();
      }
    }

    const { token: _token, tokenTtlMs: _tokenTtlMs, ...publicData } = data;
    return publicData;
  }

  async reauth() {
    if (!this.key) {
      throw Object.assign(new Error('Chưa kích hoạt key.'), { auth: true });
    }
    if (!this.authing) {
      this.authing = this.authenticate(this.key, this.deviceId).finally(() => {
        this.authing = null;
      });
    }
    const result = await this.authing;
    if (!result.ok) {
      if (result.reason !== 'network') {
        this.key = '';
        this.emit('license-revoked', result);
      }
      throw Object.assign(new Error(result.message || 'Key không hợp lệ.'), {
        auth: result.reason !== 'network',
      });
    }
  }

  async logout() {
    const currentToken = this.token;
    this.token = '';
    this.key = '';
    this.autoTried = true;
    this.stopEvents();
    this.uploadCache.clear();
    if (currentToken) {
      await request(this.serverUrl, 'POST', 'api/logout', {
        headers: { authorization: 'Bearer ' + currentToken },
        timeout: 5000,
      }).catch(() => {});
    }
  }

  async authed(method, endpoint, options = {}) {
    await this.ensureAuth();
    const send = () =>
      request(this.serverUrl, method, endpoint, {
        ...options,
        headers: {
          ...(options.headers || {}),
          authorization: 'Bearer ' + this.token,
        },
      });

    let res = await send();
    if (res.status === 401 && !options.stream) {
      this.token = '';
      await this.reauth();
      res = await send();
    }
    return res;
  }

  async invoke(channel, args) {
    const preparedArgs = await this.prepareUploads(args);
    let res = await this.authed('POST', 'api/rpc', {
      json: { channel, args: preparedArgs },
    });
    let state = res.data || {};
    let retryCount = 0;

    while (!state.done) {
      try {
        res = await this.authed('GET', 'api/rpc/' + encodeURIComponent(state.id));
        retryCount = 0;
        if (res.data) {
          state = res.data;
        }
      } catch (err) {
        if (!err.network || ++retryCount > 40) {
          throw err;
        }
        await new Promise((resolve) =>
          setTimeout(resolve, Math.min(15000, retryCount * 1000))
        );
      }
    }

    if (!state.ok) {
      throw new Error(state.error || 'Lỗi máy chủ.');
    }
    return state.value;
  }

  async uploadFile(filePath) {
    const stat = fs.statSync(filePath);
    const cacheKey = filePath + '|' + stat.size + '|' + stat.mtimeMs;
    if (this.uploadCache.has(cacheKey)) {
      return this.uploadCache.get(cacheKey);
    }

    const fileName = path.basename(filePath);
    const digest = await sha256File(filePath);
    let res = await this.authed('POST', 'api/upload/check', {
      json: { sha256: digest, name: fileName },
    });
    let remotePath = res.data?.exists ? res.data.path : '';

    if (!remotePath) {
      await this.ensureAuth();
      res = await this.authed(
        'POST',
        'api/upload?name=' + encodeURIComponent(fileName) + '&sha256=' + digest,
        {
          stream: fs.createReadStream(filePath),
          size: stat.size,
          timeout: 600000,
        }
      );
      if (!res.data?.ok) {
        throw new Error(res.data?.error || 'Upload file thất bại.');
      }
      remotePath = res.data.path;
    }

    this.uploadCache.set(cacheKey, remotePath);
    return remotePath;
  }

  async mapAttachment(attachment) {
    const localPath = typeof attachment === 'string' ? attachment : attachment?.path;
    if (!localPath || typeof localPath !== 'string') {
      return attachment;
    }

    let isFile = false;
    try {
      isFile = fs.statSync(localPath).isFile();
    } catch {}
    if (!isFile) {
      return attachment;
    }

    const remotePath = await this.uploadFile(localPath);
    if (typeof attachment === 'string') {
      return remotePath;
    }
    return { ...attachment, path: remotePath };
  }

  async prepareUploads(value, keyName = '', depth = 0) {
    if (depth > 12 || value == null || typeof value !== 'object') {
      return value;
    }
    if (Array.isArray(value)) {
      if (keyName === 'attachments') {
        return Promise.all(value.map((item) => this.mapAttachment(item)));
      }
      return Promise.all(
        value.map((item) => this.prepareUploads(item, keyName, depth + 1))
      );
    }

    const result = {};
    for (const [k, v] of Object.entries(value)) {
      result[k] = await this.prepareUploads(v, k, depth + 1);
    }
    return result;
  }

  startEvents() {
    this.eventsWanted = true;
    if (this.eventsReq) {
      return;
    }
    this.connectEvents();
  }

  stopEvents() {
    this.eventsWanted = false;
    try {
      this.eventsReq?.destroy();
    } catch {}
    this.eventsReq = null;
  }

  connectEvents() {
    if (!this.eventsWanted || !this.token) {
      return;
    }

    const url = new URL('api/events', this.serverUrl);
    const transport = url.protocol === 'https:' ? https : http;
    const req = transport.request(
      url,
      {
        method: 'GET',
        headers: {
          authorization: 'Bearer ' + this.token,
          accept: 'text/event-stream',
          ...(this.lastEventId ? { 'last-event-id': String(this.lastEventId) } : {}),
        },
      },
      (res) => {
        if (res.statusCode === 401) {
          res.resume();
          this.token = '';
          this.reauth().catch(() => {});
          return;
        }
        if (res.statusCode !== 200) {
          res.resume();
          return;
        }

        this.retryMs = 1000;
        this.emit('connection', true);
        res.setEncoding('utf8');

        let buffer = '';
        res.on('data', (chunk) => {
          buffer += chunk;
          let splitIndex;
          while ((splitIndex = buffer.indexOf('\n\n')) >= 0) {
            const block = buffer.slice(0, splitIndex);
            buffer = buffer.slice(splitIndex + 2);
            this.handleSseBlock(block);
          }
        });
      }
    );

    req.setTimeout(45000, () => req.destroy(new Error('events timeout')));
    req.on('error', () => {});
    req.on('close', () => {
      if (this.eventsReq === req) {
        this.eventsReq = null;
      }
      this.emit('connection', false);
      if (!this.eventsWanted) {
        return;
      }
      const delay = this.retryMs;
      this.retryMs = Math.min(15000, this.retryMs * 2);
      setTimeout(() => {
        if (!this.eventsReq) {
          this.connectEvents();
        }
      }, delay);
    });

    req.end();
    this.eventsReq = req;
  }

  handleSseBlock(block) {
    let eventId = 0;
    let rawData = '';

    for (const line of block.split('\n')) {
      if (line.startsWith('id:')) {
        eventId = Number(line.slice(3).trim()) || 0;
      } else if (line.startsWith('data:')) {
        rawData += line.slice(5).trimStart();
      }
    }

    if (!rawData) {
      return;
    }
    if (eventId) {
      this.lastEventId = eventId;
    }

    let parsed;
    try {
      parsed = JSON.parse(rawData);
    } catch {
      return;
    }

    if (parsed.channel === '__license') {
      this.token = '';
      this.key = '';
      this.emit('license-revoked', parsed.payload || {});
      return;
    }
    if (parsed.channel === '__worker') {
      return;
    }

    this.emit('event', parsed.channel, parsed.payload);
  }
}

module.exports = { RemoteClient };
