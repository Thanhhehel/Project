// updater.js
'use strict';

const { app } = require('electron');
const fs = require('fs');
const path = require('path');
const http = require('http');
const https = require('https');
const zlib = require('zlib');
const crypto = require('crypto');
const { EventEmitter } = require('events');

function cmpVersion(a, b) {
  const partsA = String(a || '0.0.0')
    .split('.')
    .map((n) => parseInt(n, 10) || 0);
  const partsB = String(b || '0.0.0')
    .split('.')
    .map((n) => parseInt(n, 10) || 0);

  for (let i = 0; i < 3; i++) {
    const valA = partsA[i] || 0;
    const valB = partsB[i] || 0;
    if (valA !== valB) {
      return valA > valB ? 1 : -1;
    }
  }
  return 0;
}

function httpGet(urlStr, { maxBytes = 314572800, timeout = 30000, redirects = 0 } = {}) {
  return new Promise((resolve, reject) => {
    const url = new URL(urlStr);
    const transport = url.protocol === 'https:' ? https : http;
    const req = transport.get(
      url,
      { headers: { 'cache-control': 'no-cache' } },
      (res) => {
        if (
          res.statusCode >= 300 &&
          res.statusCode < 400 &&
          res.headers.location &&
          redirects < 5
        ) {
          res.resume();
          return resolve(
            httpGet(new URL(res.headers.location, url).toString(), {
              maxBytes,
              timeout,
              redirects: redirects + 1,
            })
          );
        }
        if (res.statusCode !== 200) {
          res.resume();
          return reject(new Error('HTTP ' + res.statusCode));
        }

        const chunks = [];
        let totalBytes = 0;
        res.on('data', (chunk) => {
          totalBytes += chunk.length;
          if (totalBytes > maxBytes) {
            req.destroy(new Error('File cập nhật quá lớn.'));
            return;
          }
          chunks.push(chunk);
        });
        res.on('end', () => resolve(Buffer.concat(chunks)));
        res.on('error', reject);
      }
    );

    req.setTimeout(timeout, () =>
      req.destroy(new Error('Hết thời gian tải cập nhật.'))
    );
    req.on('error', reject);
  });
}

function sha256(data) {
  return crypto.createHash('sha256').update(data).digest();
}

function sha256File(filePath) {
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash('sha256');
    fs.createReadStream(filePath)
      .on('data', (chunk) => hash.update(chunk))
      .on('end', () => resolve(hash.digest()))
      .on('error', reject);
  });
}

class Updater extends EventEmitter {
  constructor({ serverUrl, builtinDir, publicKeyPath }) {
    super();
    this.serverUrl = String(serverUrl || '').replace(/\/+$/, '');
    this.builtinDir = builtinDir;
    this.uiRoot = path.join(app.getPath('userData'), 'ui');
    this.publicKey = null;
    try {
      this.publicKey = crypto.createPublicKey(fs.readFileSync(publicKeyPath, 'utf8'));
    } catch {}

    this.active = null;
    this.status = {
      appVersion: app.getVersion(),
      uiVersion: '',
      uiSource: 'builtin',
      ui: { state: 'idle' },
      app: { state: app.isPackaged ? 'idle' : 'disabled' },
      checkedAt: 0,
    };
    this.autoUpdater = null;
    this.appDownloadedInfo = null;
    this.checking = null;
  }

  verify(digest, signatureBase64) {
    if (!this.publicKey) {
      throw new Error('Thiếu khóa công khai cập nhật.');
    }
    const valid = crypto.verify(
      null,
      digest,
      this.publicKey,
      Buffer.from(String(signatureBase64 || ''), 'base64')
    );
    if (!valid) {
      throw new Error('Chữ ký bản cập nhật không hợp lệ.');
    }
  }

  setStatus(patch) {
    this.status = { ...this.status, ...patch };
    this.emit('status', this.getStatus());
  }

  getStatus() {
    return JSON.parse(JSON.stringify(this.status));
  }

  builtinVersion() {
    try {
      return (
        JSON.parse(
          fs.readFileSync(path.join(this.builtinDir, 'ui-version.json'), 'utf8')
        ).version || '0.0.0'
      );
    } catch {
      return '0.0.0';
    }
  }

  readState() {
    try {
      return (
        JSON.parse(fs.readFileSync(path.join(this.uiRoot, 'state.json'), 'utf8')) || {}
      );
    } catch {
      return {};
    }
  }

  writeState(state) {
    fs.mkdirSync(this.uiRoot, { recursive: true });
    const tmpPath = path.join(this.uiRoot, 'state.json.tmp');
    const statePath = path.join(this.uiRoot, 'state.json');
    fs.writeFileSync(tmpPath, JSON.stringify(state, null, 2));
    fs.renameSync(tmpPath, statePath);
  }

  resolveActiveUi() {
    const builtin = {
      dir: this.builtinDir,
      version: this.builtinVersion(),
      source: 'builtin',
    };
    const state = this.readState();
    const currentVersion = state.current;
    const badVersions = new Set(state.bad || []);
    let chosen = builtin;

    if (
      currentVersion &&
      !badVersions.has(currentVersion) &&
      cmpVersion(currentVersion, builtin.version) > 0 &&
      cmpVersion(app.getVersion(), state.minShell?.[currentVersion] || '0.0.0') >= 0
    ) {
      const updateDir = path.join(this.uiRoot, currentVersion);
      if (fs.existsSync(path.join(updateDir, 'index.html'))) {
        chosen = {
          dir: updateDir,
          version: currentVersion,
          source: 'update',
        };
      }
    }

    this.active = chosen;
    this.status.uiVersion = chosen.version;
    this.status.uiSource = chosen.source;
    return chosen;
  }

  markActiveBad() {
    if (!this.active || this.active.source !== 'update') {
      return false;
    }
    const state = this.readState();
    state.bad = [...new Set([...(state.bad || []), this.active.version])];
    if (state.current === this.active.version) {
      delete state.current;
    }
    this.writeState(state);
    return true;
  }

  async checkUi() {
    if (!this.serverUrl) {
      return;
    }
    this.setStatus({ ui: { state: 'checking' } });

    try {
      const latest = JSON.parse(
        (await httpGet(this.serverUrl + '/api/ui/latest', { maxBytes: 65536 })).toString(
          'utf8'
        )
      );
      const state = this.readState();
      const activeVersion = this.active?.version || this.builtinVersion();
      const pendingVersion =
        state.current && cmpVersion(state.current, activeVersion) > 0
          ? state.current
          : null;

      if (!latest?.version || cmpVersion(latest.version, pendingVersion || activeVersion) <= 0) {
        this.setStatus({
          ui: pendingVersion
            ? { state: 'ready', version: pendingVersion }
            : { state: 'latest' },
        });
        return;
      }

      if ((state.bad || []).includes(latest.version)) {
        this.setStatus({
          ui: {
            state: 'latest',
            note: 'Bản ' + latest.version + ' bị lỗi trước đó, đã bỏ qua.',
          },
        });
        return;
      }

      if (cmpVersion(app.getVersion(), latest.minShell || '0.0.0') < 0) {
        this.setStatus({
          ui: {
            state: 'needs-app',
            version: latest.version,
            minShell: latest.minShell,
          },
        });
        return;
      }

      this.setStatus({ ui: { state: 'downloading', version: latest.version } });

      const gzBuffer = await httpGet(
        this.serverUrl + '/updates/ui/' + encodeURIComponent(latest.file),
        { timeout: 120000 }
      );
      const digest = sha256(gzBuffer);
      if (latest.sha256 && digest.toString('hex') !== latest.sha256) {
        throw new Error('File giao diện tải về bị lỗi (sai checksum).');
      }
      this.verify(digest, latest.signature);

      const bundle = JSON.parse(zlib.gunzipSync(gzBuffer).toString('utf8'));
      if (
        bundle.version !== latest.version ||
        !bundle.files ||
        typeof bundle.files !== 'object'
      ) {
        throw new Error('Bundle giao diện không hợp lệ.');
      }

      fs.mkdirSync(this.uiRoot, { recursive: true });
      const tmpDir = path.join(this.uiRoot, '.tmp-' + latest.version + '-' + Date.now());
      for (const [relPath, contentBase64] of Object.entries(bundle.files)) {
        const normalized = path.normalize(relPath);
        if (
          path.isAbsolute(normalized) ||
          normalized.startsWith('..') ||
          normalized.includes('..' + path.sep)
        ) {
          throw new Error('Đường dẫn trong bundle không hợp lệ.');
        }
        const destPath = path.join(tmpDir, normalized);
        fs.mkdirSync(path.dirname(destPath), { recursive: true });
        fs.writeFileSync(destPath, Buffer.from(String(contentBase64), 'base64'));
      }

      if (!fs.existsSync(path.join(tmpDir, 'index.html'))) {
        throw new Error('Bundle thiếu index.html.');
      }

      const targetDir = path.join(this.uiRoot, latest.version);
      fs.rmSync(targetDir, { recursive: true, force: true });
      fs.renameSync(tmpDir, targetDir);

      const nextState = this.readState();
      nextState.current = latest.version;
      nextState.minShell = {
        ...(nextState.minShell || {}),
        [latest.version]: latest.minShell || '0.0.0',
      };
      this.writeState(nextState);
      this.cleanupOldUi(latest.version);

      this.setStatus({
        ui: {
          state: 'ready',
          version: latest.version,
          notes: latest.notes || '',
        },
      });
    } catch (err) {
      this.setStatus({
        ui: {
          state: 'error',
          error: String(err?.message || err).split('\n')[0].slice(0, 200),
        },
      });
    }
  }

  cleanupOldUi(keepVersion) {
    try {
      for (const entry of fs.readdirSync(this.uiRoot)) {
        if (
          entry === 'state.json' ||
          entry === keepVersion ||
          entry === this.active?.version
        ) {
          continue;
        }
        fs.rmSync(path.join(this.uiRoot, entry), { recursive: true, force: true });
      }
    } catch {}
  }

  setupAppUpdater() {
    if (!app.isPackaged || this.autoUpdater) {
      return this.autoUpdater;
    }

    let autoUpdater;
    try {
      ({ autoUpdater } = require('electron-updater'));
    } catch {
      this.setStatus({
        app: {
          state: 'disabled',
          error: 'Thiếu electron-updater.',
        },
      });
      return null;
    }

    autoUpdater.autoDownload = true;
    autoUpdater.autoInstallOnAppQuit = false;
    if ('disableDifferentialDownload' in autoUpdater) {
      autoUpdater.disableDifferentialDownload = true;
    }
    autoUpdater.logger = null;
    autoUpdater.setFeedURL({
      provider: 'generic',
      url: this.serverUrl + '/updates/app/',
    });

    autoUpdater.on('checking-for-update', () =>
      this.setStatus({ app: { state: 'checking' } })
    );
    autoUpdater.on('update-not-available', () =>
      this.setStatus({ app: { state: 'latest' } })
    );
    autoUpdater.on('update-available', (info) =>
      this.setStatus({
        app: { state: 'downloading', version: info?.version, percent: 0 },
      })
    );
    autoUpdater.on('download-progress', (progress) =>
      this.setStatus({
        app: {
          ...this.status.app,
          state: 'downloading',
          percent: Math.round(progress?.percent || 0),
        },
      })
    );
    autoUpdater.on('error', (err) => {
      const msg = String(err?.message || err || '');
      if (/latest\.yml/i.test(msg) && /\b404\b/.test(msg)) {
        this.setStatus({ app: { state: 'latest' } });
        return;
      }
      this.setStatus({
        app: { state: 'error', error: msg.split('\n')[0].slice(0, 200) },
      });
    });
    autoUpdater.on('update-downloaded', (info) => {
      this.verifyDownloadedApp(info).catch((err) =>
        this.setStatus({
          app: {
            state: 'error',
            version: info?.version,
            error: err?.message || String(err),
          },
        })
      );
    });

    this.autoUpdater = autoUpdater;
    return autoUpdater;
  }

  async verifyDownloadedApp(info) {
    this.setStatus({
      app: { state: 'verifying', version: info?.version },
    });

    const downloadedFile = info?.downloadedFile;
    const remoteFile =
      (info?.files && info.files[0] && info.files[0].url) || info?.path;
    if (!downloadedFile || !remoteFile) {
      throw new Error('Không xác định được file cập nhật.');
    }

    const sig = (
      await httpGet(
        this.serverUrl +
          '/updates/app/' +
          encodeURIComponent(path.basename(remoteFile)) +
          '.sig',
        { maxBytes: 4096 }
      )
    )
      .toString('utf8')
      .trim();

    this.verify(await sha256File(downloadedFile), sig);
    this.appDownloadedInfo = info;
    this.setStatus({
      app: { state: 'ready', version: info.version },
    });
  }

  async checkApp() {
    const autoUpdater = this.setupAppUpdater();
    if (!autoUpdater) {
      return;
    }
    if (
      this.status.app.state === 'ready' ||
      this.status.app.state === 'downloading'
    ) {
      return;
    }

    try {
      await autoUpdater.checkForUpdates();
    } catch (err) {
      const msg = String(err?.message || err || '');
      if (/latest\.yml/i.test(msg) && /\b404\b/.test(msg)) {
        this.setStatus({ app: { state: 'latest' } });
      } else {
        this.setStatus({
          app: { state: 'error', error: msg.split('\n')[0].slice(0, 200) },
        });
      }
    }
  }

  async checkAll() {
    if (this.checking) {
      return this.checking;
    }
    this.checking = Promise.allSettled([this.checkUi(), this.checkApp()])
      .then(() => {
        this.setStatus({ checkedAt: Date.now() });
        return this.getStatus();
      })
      .finally(() => {
        this.checking = null;
      });
    return this.checking;
  }

  apply() {
    if (this.status.app.state === 'ready' && this.autoUpdater) {
      setImmediate(() => this.autoUpdater.quitAndInstall(false, true));
      return 'app';
    }
    if (this.status.ui.state === 'ready') {
      return 'ui';
    }
    return null;
  }
}

module.exports = { Updater, cmpVersion };
